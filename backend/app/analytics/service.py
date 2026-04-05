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
        SELECT s.escenari::text AS escenari, COUNT(DISTINCT s.id)::bigint AS sessions,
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


async def scenario_vs_questionnaire(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT s.escenari::text AS escenari,
               AVG((q.respostes_json->>'nivell_ansietat')::float) AS mean_ansietat,
               COUNT(*)::bigint AS n
        FROM questionari_previ q
        JOIN sessions s ON s.id = q.session_id
        WHERE q.respostes_json ? 'nivell_ansietat'
          AND (q.respostes_json->>'nivell_ansietat') ~ '^[0-9]+(\\.[0-9]+)?$'
        """ + sw + """
        GROUP BY s.escenari ORDER BY s.escenari
        """
    r = await db.execute(text(sql), bind)
    return {
        "items": [dict(x) for x in r.mappings().all()],
        "meta": {**_meta_filters(f), "assumption": "nivell_ansietat numeric al JSON"},
    }


async def questionnaire_vs_results(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT s.id AS session_id, s.escenari::text AS escenari,
               (q.respostes_json->>'nivell_ansietat')::float AS ansietat,
               (SELECT AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END) FROM respostes r WHERE r.session_id = s.id)::float AS session_accuracy
        FROM sessions s
        JOIN questionari_previ q ON q.session_id = s.id
        WHERE q.respostes_json ? 'nivell_ansietat'
          AND (q.respostes_json->>'nivell_ansietat') ~ '^[0-9]+(\\.[0-9]+)?$'
        """ + sw + """
        ORDER BY s.id
        """
    r = await db.execute(text(sql), bind)
    return {"sessions": [dict(x) for x in r.mappings().all()], "meta": _meta_filters(f)}


async def questionnaire_distribution(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    if f and f.active():
        sw, bind = session_where_sql("s", f)
        sql = """
            SELECT width_bucket((q.respostes_json->>'nivell_ansietat')::numeric, 0, 10, 10) AS bucket,
                   COUNT(*)::bigint AS count
            FROM questionari_previ q
            JOIN sessions s ON s.id = q.session_id
            WHERE q.respostes_json ? 'nivell_ansietat'
              AND (q.respostes_json->>'nivell_ansietat') ~ '^[0-9]+(\\.[0-9]+)?$'
            """ + sw + """
            GROUP BY bucket ORDER BY bucket
            """
    else:
        sql = """
            SELECT width_bucket((respostes_json->>'nivell_ansietat')::numeric, 0, 10, 10) AS bucket,
                   COUNT(*)::bigint AS count
            FROM questionari_previ
            WHERE respostes_json ? 'nivell_ansietat'
              AND (respostes_json->>'nivell_ansietat') ~ '^[0-9]+(\\.[0-9]+)?$'
            GROUP BY bucket ORDER BY bucket
            """
        bind = {}
    r = await db.execute(text(sql), bind if f and f.active() else {})
    return {
        "histogram_ansietat_0_10": [dict(x) for x in r.mappings().all()],
        "meta": {**_meta_filters(f), "field": "nivell_ansietat", "bins": 10, "range": [0, 10]},
    }


async def face_tracking_concordance(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    if f and f.active():
        sw, bind = session_where_sql("s", f)
        sql = """
            SELECT r.encert, AVG((kv.value)::numeric)::float AS mean_au_magnitude,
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
            SELECT r.encert, AVG((kv.value)::numeric)::float AS mean_au_magnitude,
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
    return {
        "by_encert": [dict(x) for x in r.mappings().all()],
        "meta": {**_meta_filters(f), "definition": "mitjana valors numèrics JSON face tracking"},
    }


async def face_tracking_by_session(db: AsyncSession, session_id: uuid.UUID) -> dict[str, Any]:
    r = await db.execute(
        text(
            """
        SELECT r.ordre, r.imatge_id, r.encert, r.face_tracking_json, r.temps_reaccio_ms
        FROM respostes r WHERE r.session_id = :sid ORDER BY r.ordre
        """
        ),
        {"sid": str(session_id)},
    )
    return {"session_id": str(session_id), "trials": [dict(x) for x in r.mappings().all()]}
