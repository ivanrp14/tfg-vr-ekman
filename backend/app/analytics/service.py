"""
Analítiques agregades (SQL). Filtres opcionals via JOIN a `sessions`.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.filters import AnalyticsFilters, respostes_from_filtered_sessions, session_where_sql

LITERATURE_SNAPSHOT: dict[str, Any] = {
    "ekman_friesen_1971": {
        "task": "recognition_basic_emotions",
        "reported_accuracy_range": [0.86, 0.98],
        "notes": "Varia segons cultura i canal (foto vs vídeo). Valor orientatiu.",
    },
    "calvo_nummenmaa_2016_meta": {
        "task": "facial_expression_recognition",
        "notes": "Meta-anàlisi; comparació directa amb VR requereix harmonització d’estimuli.",
    },
}


def _meta_filters(f: AnalyticsFilters | None) -> dict[str, Any]:
    if not f or not f.active():
        return {"filters": None}
    return {
        "filters": {
            "date_from": f.date_from.isoformat() if f.date_from else None,
            "date_to": f.date_to.isoformat() if f.date_to else None,
            "scenario": f.scenario,
            "participant_id": str(f.participant_id) if f.participant_id else None,
        }
    }


async def overview(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    rf, rb = respostes_from_filtered_sessions(f)
    sw, sb = session_where_sql("s", f) if f and f.active() else ("", {})

    trials = (await db.execute(text(f"SELECT COUNT(*)::bigint {rf}"), rb)).scalar_one()
    mean_acc = (
        await db.execute(
            text(f"SELECT COALESCE(AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END), 0)::float {rf}"),
            rb,
        )
    ).scalar_one()
    mean_rt = (
        await db.execute(text(f"SELECT COALESCE(AVG(r.temps_reaccio_ms), 0)::float {rf}"), rb)
    ).scalar_one()

    sess_q = "SELECT COUNT(*)::bigint FROM sessions s WHERE 1=1" + sw
    sessions = (await db.execute(text(sess_q), sb)).scalar_one()
    participants = (await db.execute(text("SELECT COUNT(*)::bigint FROM participants"))).scalar_one()

    return {
        "participants": int(participants),
        "sessions": int(sessions),
        "trials": int(trials),
        "mean_accuracy": float(mean_acc or 0),
        "mean_rt_ms": float(mean_rt or 0),
        "meta": _meta_filters(f),
    }


async def by_emotion(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    rf, bind = respostes_from_filtered_sessions(f)
    sql = f"""
        SELECT i.emocio::text AS ground_truth, COUNT(*)::bigint AS trials,
               AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS accuracy,
               AVG(r.temps_reaccio_ms)::float AS mean_rt_ms
        {rf}
        JOIN imatges i ON i.id = r.imatge_id
        GROUP BY i.emocio ORDER BY i.emocio
        """
    r = await db.execute(text(sql), bind)
    return {"items": [dict(x) for x in r.mappings().all()], "meta": _meta_filters(f)}


async def confusion_matrix(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    rf, bind = respostes_from_filtered_sessions(f)
    sql = f"""
        SELECT i.emocio::text AS ground_truth, r.emocio_resposta::text AS predicted,
               COUNT(*)::bigint AS count
        {rf}
        JOIN imatges i ON i.id = r.imatge_id
        GROUP BY i.emocio, r.emocio_resposta ORDER BY i.emocio, r.emocio_resposta
        """
    r = await db.execute(text(sql), bind)
    return {"cells": [dict(x) for x in r.mappings().all()], "meta": _meta_filters(f)}


async def reaction_times(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    rf, bind = respostes_from_filtered_sessions(f)
    sql = f"""
        SELECT i.emocio::text AS ground_truth, COUNT(*)::bigint AS n,
               percentile_cont(0.5) WITHIN GROUP (ORDER BY r.temps_reaccio_ms)::float AS p50_ms,
               percentile_cont(0.9) WITHIN GROUP (ORDER BY r.temps_reaccio_ms)::float AS p90_ms
        {rf}
        JOIN imatges i ON i.id = r.imatge_id
        GROUP BY i.emocio ORDER BY i.emocio
        """
    r = await db.execute(text(sql), bind)
    return {"by_ground_truth_emotion": [dict(x) for x in r.mappings().all()], "meta": _meta_filters(f)}


async def hesitation(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    if f and f.active():
        sw, bind = session_where_sql("s", f)
        sql = """
            WITH fr AS (
              SELECT r.temps_reaccio_ms FROM respostes r
              JOIN sessions s ON s.id = r.session_id WHERE 1=1
              """ + sw + """
            ),
            g AS (SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY temps_reaccio_ms) AS p75 FROM fr)
            SELECT
              COUNT(*) FILTER (WHERE fr.temps_reaccio_ms > GREATEST(2000, g.p75))::bigint AS hesitant_trials,
              COUNT(*)::bigint AS total_trials
            FROM fr CROSS JOIN g
            """
    else:
        sql = """
            WITH g AS (
              SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY temps_reaccio_ms) AS p75 FROM respostes
            )
            SELECT
              COUNT(*) FILTER (WHERE r.temps_reaccio_ms > GREATEST(2000, (SELECT p75 FROM g)))::bigint AS hesitant_trials,
              COUNT(*)::bigint AS total_trials
            FROM respostes r, g
            """
        bind = {}
    row = (await db.execute(text(sql), bind if f and f.active() else {})).mappings().first()
    d = dict(row or {"hesitant_trials": 0, "total_trials": 0})
    total = int(d.get("total_trials") or 0)
    hes = int(d.get("hesitant_trials") or 0)
    d["hesitation_rate"] = (hes / total) if total else 0.0
    d["meta"] = {**_meta_filters(f), "definition": "RT > max(2000ms, p75 cohort)"}
    return d


async def vs_literature(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    ov = await overview(db, f)
    return {
        "study_mean_accuracy": float(ov.get("mean_accuracy") or 0.0),
        "literature": LITERATURE_SNAPSHOT,
        "meta": {**_meta_filters(f), "warning": "Comparació qualitativa; VR != fotos estàndard."},
    }


async def by_scenario(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT s.escenari::text AS scenario, s.escenari::text AS escenari,
               COUNT(DISTINCT s.id)::bigint AS sessions,
               COUNT(r.id)::bigint AS trials,
               AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS accuracy
        FROM sessions s
        LEFT JOIN respostes r ON r.session_id = s.id
        WHERE 1=1
        """ + sw + """
        GROUP BY s.escenari ORDER BY s.escenari
        """
    r = await db.execute(text(sql), bind)
    return {"items": [dict(x) for x in r.mappings().all()], "meta": _meta_filters(f)}


async def face_tracking_concordance(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    if f and f.active():
        sw, bind = session_where_sql("s", f)
        sql = """
            SELECT r.encert AS is_correct, AVG((kv.value)::numeric)::float AS mean_au_magnitude,
                   COUNT(*)::bigint AS n_values
            FROM respostes r
            JOIN sessions s ON s.id = r.session_id
            CROSS JOIN LATERAL jsonb_each(r.face_tracking_json) AS kv
            WHERE r.face_tracking_json IS NOT NULL
              AND jsonb_typeof(r.face_tracking_json) = 'object'
              AND jsonb_typeof(kv.value) = 'number'
            """ + sw + """
            GROUP BY r.encert
            """
    else:
        sql = """
            SELECT r.encert AS is_correct, AVG((kv.value)::numeric)::float AS mean_au_magnitude,
                   COUNT(*)::bigint AS n_values
            FROM respostes r
            CROSS JOIN LATERAL jsonb_each(r.face_tracking_json) AS kv
            WHERE r.face_tracking_json IS NOT NULL
              AND jsonb_typeof(r.face_tracking_json) = 'object'
              AND jsonb_typeof(kv.value) = 'number'
            GROUP BY r.encert
            """
        bind = {}
    r = await db.execute(text(sql), bind if f and f.active() else {})
    rows = [dict(x) for x in r.mappings().all()]
    return {
        "by_correctness": rows,
        "by_encert": rows,
        "meta": {**_meta_filters(f), "definition": "mitjana valors numèrics JSON face tracking"},
    }


async def face_tracking_by_session(db: AsyncSession, session_id: uuid.UUID) -> dict[str, Any]:
    r = await db.execute(
        text(
            """
        SELECT r.ordre AS trial_order,
               r.ordre,
               r.imatge_id AS image_id,
               r.imatge_id,
               r.encert AS is_correct,
               r.encert,
               r.face_tracking_json,
               r.temps_reaccio_ms AS reaction_time_ms,
               r.temps_reaccio_ms
        FROM respostes r WHERE r.session_id = :sid ORDER BY r.ordre
        """
        ),
        {"sid": str(session_id)},
    )
    return {"session_id": str(session_id), "trials": [dict(x) for x in r.mappings().all()]}


REGISTRATION_GROUPS: tuple[tuple[str, str, str], ...] = (
    (
        "edat",
        "Edat",
        """
        CASE
          WHEN p.edat IS NULL THEN 'Sense valor'
          WHEN p.edat < 18 THEN '<18'
          WHEN p.edat BETWEEN 18 AND 24 THEN '18-24'
          WHEN p.edat BETWEEN 25 AND 34 THEN '25-34'
          WHEN p.edat BETWEEN 35 AND 44 THEN '35-44'
          ELSE '45+'
        END
        """,
    ),
    ("genere", "Gènere", "COALESCE(NULLIF(TRIM(p.genere), ''), 'Sense valor')"),
    ("pais", "País", "COALESCE(NULLIF(TRIM(p.pais), ''), 'Sense valor')"),
    ("ciutat", "Ciutat", "COALESCE(NULLIF(TRIM(p.ciutat), ''), 'Sense valor')"),
    ("ambit", "Àmbit", "COALESCE(NULLIF(TRIM(p.ambit), ''), 'Sense valor')"),
    ("estudis", "Estudis", "COALESCE(NULLIF(TRIM(p.estudis), ''), 'Sense valor')"),
    ("exp_vr", "Experiència VR", "COALESCE(NULLIF(TRIM(p.exp_vr), ''), 'Sense valor')"),
    ("ma_dominant", "Mà dominant", "COALESCE(NULLIF(TRIM(p.ma_dominant), ''), 'Sense valor')"),
    (
        "correccio_visual",
        "Correcció visual",
        "COALESCE(NULLIF(TRIM(p.correccio_visual), ''), 'Sense valor')",
    ),
    ("mareig_vr", "Mareig en VR", "COALESCE(NULLIF(TRIM(p.mareig_vr), ''), 'Sense valor')"),
)


async def _registration_comparison(
    db: AsyncSession,
    f: AnalyticsFilters | None,
) -> list[dict[str, Any]]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    groups: list[dict[str, Any]] = []
    for field, label, expression in REGISTRATION_GROUPS:
        sql = f"""
            SELECT
              {expression} AS value,
              COUNT(DISTINCT p.id)::bigint AS participants,
              COUNT(DISTINCT s.id)::bigint AS sessions,
              COUNT(r.id)::bigint AS trials,
              AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS accuracy,
              AVG(r.temps_reaccio_ms)::float AS mean_rt_ms
            FROM sessions s
            JOIN participants p ON p.id = s.participant_id
            LEFT JOIN respostes r ON r.session_id = s.id
            WHERE 1=1
            {sw}
            GROUP BY value
            ORDER BY value
        """
        rows = [dict(row) for row in (await db.execute(text(sql), bind)).mappings().all()]
        groups.append({"field": field, "label": label, "values": rows})
    return groups


QUESTIONNAIRE_GROUP_SQL = """
    WITH filtered_sessions AS (
      SELECT s.id, s.participant_id, s.escenari
      FROM sessions s
      WHERE 1=1
      {session_where}
    ),
    questionnaires AS (
      SELECT
        q.id,
        q.session_id,
        q.respostes_json,
        fs.participant_id,
        COALESCE(
          NULLIF(q.respostes_json #>> '{{_questionnaire,questionnaire_id}}', ''),
          NULLIF(q.respostes_json ->> 'questionnaire_id', '')
        ) AS questionnaire_id,
        COALESCE(
          NULLIF(q.respostes_json #>> '{{_questionnaire,version}}', ''),
          NULLIF(q.respostes_json ->> 'version', '')
        ) AS version,
        COALESCE(
          NULLIF(q.respostes_json #>> '{{_questionnaire,scenario}}', ''),
          NULLIF(q.respostes_json ->> 'scenario', ''),
          fs.escenari::text
        ) AS scenario,
        COALESCE(
          NULLIF(q.respostes_json #>> '{{_questionnaire,mode}}', ''),
          NULLIF(q.respostes_json ->> 'mode', ''),
          'vr'
        ) AS mode,
        NULLIF(q.respostes_json #>> '{{_questionnaire,title}}', '') AS title
      FROM questionari_previ q
      JOIN filtered_sessions fs ON fs.id = q.session_id
    ),
    keyed AS (
      SELECT
        q.*,
        CASE
          WHEN q.questionnaire_id IS NOT NULL AND q.version IS NOT NULL THEN
            CONCAT_WS('|', q.questionnaire_id, q.version, q.scenario, q.mode)
          ELSE
            CONCAT_WS(
              '|',
              'schema:' || COALESCE(
                (
                  SELECT md5(string_agg(keys.key_name, ',' ORDER BY keys.key_name))
                  FROM (
                    SELECT COALESCE(elem ->> 'question_id', elem ->> 'field', elem ->> 'key') AS key_name
                    FROM jsonb_array_elements(
                      CASE
                        WHEN jsonb_typeof(q.respostes_json -> 'answers') = 'array'
                        THEN q.respostes_json -> 'answers'
                        ELSE '[]'::jsonb
                      END
                    ) AS elem
                    UNION
                    SELECT flat.key AS key_name
                    FROM jsonb_each(q.respostes_json) AS flat(key, value)
                    WHERE jsonb_typeof(q.respostes_json -> 'answers') IS DISTINCT FROM 'array'
                      AND flat.key NOT IN (
                        'answers',
                        '_questionnaire',
                        'questionnaire_id',
                        'version',
                        'scenario',
                        'mode'
                      )
                  ) AS keys
                  WHERE keys.key_name IS NOT NULL
                ),
                'empty'
              ),
              q.scenario,
              q.mode
            )
        END AS questionnaire_key
      FROM questionnaires q
    ),
    array_answers AS (
      SELECT
        k.questionnaire_key,
        k.session_id,
        k.participant_id,
        COALESCE(answer ->> 'question_id', answer ->> 'field', answer ->> 'key') AS question_key,
        COALESCE(answer ->> 'title', answer ->> 'label', answer ->> 'field', answer ->> 'key') AS question_label,
        COALESCE(answer ->> 'value', answer ->> 'numeric_value') AS value_text,
        CASE
          WHEN jsonb_typeof(answer -> 'numeric_value') = 'number' THEN (answer ->> 'numeric_value')::float
          WHEN (answer ->> 'numeric_value') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'numeric_value')::float
          WHEN (answer ->> 'value') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'value')::float
          ELSE NULL
        END AS numeric_value
      FROM keyed k
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(k.respostes_json -> 'answers') = 'array'
          THEN k.respostes_json -> 'answers'
          ELSE '[]'::jsonb
        END
      ) AS answer
      WHERE jsonb_typeof(k.respostes_json -> 'answers') = 'array'
    ),
    flat_answers AS (
      SELECT
        k.questionnaire_key,
        k.session_id,
        k.participant_id,
        flat.key AS question_key,
        flat.key AS question_label,
        CASE
          WHEN jsonb_typeof(flat.value) = 'string' THEN flat.value #>> '{{}}'
          ELSE flat.value::text
        END AS value_text,
        CASE
          WHEN jsonb_typeof(flat.value) = 'number' THEN (flat.value #>> '{{}}')::float
          WHEN (flat.value #>> '{{}}') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (flat.value #>> '{{}}')::float
          ELSE NULL
        END AS numeric_value
      FROM keyed k
      CROSS JOIN LATERAL jsonb_each(k.respostes_json) AS flat(key, value)
      WHERE jsonb_typeof(k.respostes_json -> 'answers') IS DISTINCT FROM 'array'
        AND flat.key NOT IN (
          'answers',
          '_questionnaire',
          'questionnaire_id',
          'version',
          'scenario',
          'mode'
        )
        AND jsonb_typeof(flat.value) IN ('string', 'number', 'boolean')
    ),
    answer_rows AS (
      SELECT * FROM array_answers
      UNION ALL
      SELECT * FROM flat_answers
    ),
    group_rows AS (
      SELECT
        questionnaire_key,
        MAX(questionnaire_id) AS questionnaire_id,
        MAX(version) AS version,
        MAX(scenario) AS scenario,
        MAX(mode) AS mode,
        MAX(title) AS title,
        COUNT(DISTINCT session_id)::bigint AS sessions,
        COUNT(DISTINCT participant_id)::bigint AS participants
      FROM keyed
      GROUP BY questionnaire_key
    ),
    value_rows AS (
      SELECT
        ar.questionnaire_key,
        ar.question_key,
        ar.question_label,
        COALESCE(NULLIF(ar.value_text, ''), 'Sense valor') AS value,
        COUNT(DISTINCT ar.session_id)::bigint AS sessions,
        COUNT(DISTINCT ar.participant_id)::bigint AS participants,
        COUNT(r.id)::bigint AS trials,
        AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS accuracy,
        AVG(r.temps_reaccio_ms)::float AS mean_rt_ms,
        AVG(ar.numeric_value)::float AS mean_numeric
      FROM answer_rows ar
      LEFT JOIN respostes r ON r.session_id = ar.session_id
      WHERE ar.question_key IS NOT NULL
      GROUP BY ar.questionnaire_key, ar.question_key, ar.question_label, value
    )
    SELECT
      'group' AS row_type,
      g.questionnaire_key,
      g.questionnaire_id,
      g.version,
      g.scenario,
      g.mode,
      g.title,
      NULL::text AS question_key,
      NULL::text AS question_label,
      NULL::text AS value,
      g.sessions,
      g.participants,
      NULL::bigint AS trials,
      NULL::float AS accuracy,
      NULL::float AS mean_rt_ms,
      NULL::float AS mean_numeric
    FROM group_rows g
    UNION ALL
    SELECT
      'value' AS row_type,
      v.questionnaire_key,
      NULL::text AS questionnaire_id,
      NULL::text AS version,
      NULL::text AS scenario,
      NULL::text AS mode,
      NULL::text AS title,
      v.question_key,
      v.question_label,
      v.value,
      v.sessions,
      v.participants,
      v.trials,
      v.accuracy,
      v.mean_rt_ms,
      v.mean_numeric
    FROM value_rows v
    ORDER BY questionnaire_key, row_type, question_key, value
"""


async def _questionnaire_comparison(
    db: AsyncSession,
    f: AnalyticsFilters | None,
) -> list[dict[str, Any]]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    rows = [
        dict(row)
        for row in (
            await db.execute(text(QUESTIONNAIRE_GROUP_SQL.format(session_where=sw)), bind)
        )
        .mappings()
        .all()
    ]

    groups_by_key: dict[str, dict[str, Any]] = {}
    question_index: dict[tuple[str, str], dict[str, Any]] = {}

    for row in rows:
        key = str(row["questionnaire_key"])
        group = groups_by_key.setdefault(
            key,
            {
                "key": key,
                "questionnaire_id": None,
                "version": None,
                "scenario": None,
                "mode": None,
                "title": None,
                "sessions": 0,
                "participants": 0,
                "questions": [],
            },
        )

        if row["row_type"] == "group":
            group.update(
                {
                    "questionnaire_id": row["questionnaire_id"],
                    "version": row["version"],
                    "scenario": row["scenario"],
                    "mode": row["mode"],
                    "title": row["title"],
                    "sessions": int(row["sessions"] or 0),
                    "participants": int(row["participants"] or 0),
                }
            )
            continue

        question_key = str(row["question_key"])
        q_index_key = (key, question_key)
        question = question_index.get(q_index_key)
        if question is None:
            question = {
                "key": question_key,
                "label": row["question_label"] or question_key,
                "values": [],
            }
            question_index[q_index_key] = question
            group["questions"].append(question)

        question["values"].append(
            {
                "value": row["value"],
                "sessions": int(row["sessions"] or 0),
                "participants": int(row["participants"] or 0),
                "trials": int(row["trials"] or 0),
                "accuracy": float(row["accuracy"]) if row["accuracy"] is not None else None,
                "mean_rt_ms": float(row["mean_rt_ms"]) if row["mean_rt_ms"] is not None else None,
                "mean_numeric": (
                    float(row["mean_numeric"]) if row["mean_numeric"] is not None else None
                ),
            }
        )

    return list(groups_by_key.values())


async def questionnaire_and_registration(
    db: AsyncSession,
    f: AnalyticsFilters | None = None,
) -> dict[str, Any]:
    return {
        "questionnaire_groups": await _questionnaire_comparison(db, f),
        "registration_groups": await _registration_comparison(db, f),
        "meta": {
            **_meta_filters(f),
            "questionnaire_grouping": (
                "S'agrupa per questionnaire_id + version + escenari + mode quan hi ha "
                "metadades; si falten, es crea un grup separat per la forma de les preguntes."
            ),
            "registration_grouping": (
                "Les dades de registre s'agrupen per franges o valors de participant i es "
                "comparen amb les sessions/resultats filtrats."
            ),
        },
    }
