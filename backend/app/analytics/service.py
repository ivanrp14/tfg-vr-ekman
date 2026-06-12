"""
Analítiques agregades (SQL). Filtres opcionals via JOIN a `sessions`.
"""

from __future__ import annotations

import uuid
import math
from typing import Any

from sqlalchemy import select, text, tuple_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.analytics.filters import AnalyticsFilters, respostes_from_filtered_sessions, session_where_sql
from app.models.form_definition import FormDefinition, FormField

EMOTIONS = ["alegria", "tristesa", "por", "enfado", "sorpresa", "fastig", "neutral"]

VALENCE_MAP: dict[str, str] = {
    "alegria": "positive",
    "sorpresa": "positive",
    "neutral": "neutral",
    "tristesa": "negative",
    "por": "negative",
    "fastig": "negative",
    "enfado": "negative",
}
VALENCE_BUCKETS: tuple[str, ...] = ("positive", "neutral", "negative")
FORM_LANGS: tuple[str, ...] = ("ca", "es", "en")
BOOLEAN_VALUE_LABELS: dict[str, dict[str, str]] = {
    "ca": {"true": "Si", "false": "No"},
    "es": {"true": "Si", "false": "No"},
    "en": {"true": "Yes", "false": "No"},
}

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
    if f and f.active():
        participants_q = "SELECT COUNT(DISTINCT s.participant_id)::bigint FROM sessions s WHERE 1=1" + sw
        participants = (await db.execute(text(participants_q), sb)).scalar_one()
    else:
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
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT i.emocio::text AS ground_truth, COUNT(*)::bigint AS trials,
               AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS accuracy,
               AVG(r.temps_reaccio_ms)::float AS mean_rt_ms
        FROM respostes r
        JOIN sessions s ON s.id = r.session_id
        JOIN imatges i ON i.id = r.imatge_id
        WHERE 1=1
        """ + sw + """
        GROUP BY i.emocio ORDER BY i.emocio
        """
    r = await db.execute(text(sql), bind)
    return {"items": [dict(x) for x in r.mappings().all()], "meta": _meta_filters(f)}


async def confusion_matrix(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT i.emocio::text AS real_emotion, r.emocio_resposta::text AS predicted_emotion,
               COUNT(*)::bigint AS count
        FROM respostes r
        JOIN sessions s ON s.id = r.session_id
        JOIN imatges i ON i.id = r.imatge_id
        WHERE 1=1
        """ + sw + """
        GROUP BY i.emocio, r.emocio_resposta ORDER BY i.emocio, r.emocio_resposta
        """
    r = await db.execute(text(sql), bind)
    counts: dict[tuple[str, str], int] = {}
    for row in r.mappings().all():
        real = str(row["real_emotion"])
        predicted = str(row["predicted_emotion"])
        if real in EMOTIONS and predicted in EMOTIONS:
            counts[(real, predicted)] = int(row["count"] or 0)

    matrix = [[counts.get((real, predicted), 0) for predicted in EMOTIONS] for real in EMOTIONS]
    per_emotion_accuracy: dict[str, float] = {}
    total_trials = 0
    for idx, emotion in enumerate(EMOTIONS):
        row_total = sum(matrix[idx])
        total_trials += row_total
        per_emotion_accuracy[emotion] = (matrix[idx][idx] / row_total) if row_total else 0.0

    cells = [
        {"ground_truth": real, "predicted": predicted, "count": matrix[row_idx][col_idx]}
        for row_idx, real in enumerate(EMOTIONS)
        for col_idx, predicted in enumerate(EMOTIONS)
        if matrix[row_idx][col_idx] > 0
    ]
    return {
        "emotions": EMOTIONS,
        "matrix": matrix,
        "per_emotion_accuracy": per_emotion_accuracy,
        "total_trials": total_trials,
        "cells": cells,
        "meta": _meta_filters(f),
    }


def _empty_valence_counts() -> dict[str, int]:
    return {bucket: 0 for bucket in VALENCE_BUCKETS}


def _valence_stats(counts: dict[str, int]) -> dict[str, dict[str, float]]:
    total = sum(counts.values())
    out: dict[str, dict[str, float]] = {}
    for bucket in VALENCE_BUCKETS:
        c = int(counts.get(bucket, 0))
        proportion = (c / total) if total else 0.0
        out[bucket] = {"count": c, "proportion": float(proportion)}
    return out


def _valence_bias(
    response: dict[str, dict[str, float]],
    ground_truth: dict[str, dict[str, float]],
) -> dict[str, float]:
    return {
        bucket: float(response[bucket]["proportion"] - ground_truth[bucket]["proportion"])
        for bucket in VALENCE_BUCKETS
    }


def _build_valence_block(
    response_counts: dict[str, int],
    ground_truth_counts: dict[str, int],
) -> dict[str, Any]:
    response = _valence_stats(response_counts)
    ground_truth = _valence_stats(ground_truth_counts)
    return {
        "total_responses": int(sum(response_counts.values())),
        "total_ground_truth": int(sum(ground_truth_counts.values())),
        "response": response,
        "ground_truth": ground_truth,
        "bias": _valence_bias(response, ground_truth),
    }


async def valence_distribution(
    db: AsyncSession, f: AnalyticsFilters | None = None
) -> dict[str, Any]:
    """
    Distribució per valència de les respostes del participant vs. els estímuls
    presentats. Reporta proporció per cubell i biaix (resposta − ground truth).
    """
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT
          s.escenari::text AS scenario,
          i.emocio::text AS ground_truth,
          r.emocio_resposta::text AS predicted,
          COUNT(*)::bigint AS count
        FROM respostes r
        JOIN sessions s ON s.id = r.session_id
        JOIN imatges i ON i.id = r.imatge_id
        WHERE 1=1
        """ + sw + """
        GROUP BY s.escenari, i.emocio, r.emocio_resposta
    """

    rows = (await db.execute(text(sql), bind)).mappings().all()

    global_response = _empty_valence_counts()
    global_ground_truth = _empty_valence_counts()
    per_scenario: dict[str, dict[str, dict[str, int]]] = {}

    for row in rows:
        scenario = str(row["scenario"])
        ground_truth = str(row["ground_truth"])
        predicted = str(row["predicted"])
        count = int(row["count"] or 0)
        if count <= 0:
            continue

        gt_bucket = VALENCE_MAP.get(ground_truth)
        pred_bucket = VALENCE_MAP.get(predicted)

        scenario_block = per_scenario.setdefault(
            scenario,
            {"response": _empty_valence_counts(), "ground_truth": _empty_valence_counts()},
        )

        if gt_bucket is not None:
            global_ground_truth[gt_bucket] += count
            scenario_block["ground_truth"][gt_bucket] += count
        if pred_bucket is not None:
            global_response[pred_bucket] += count
            scenario_block["response"][pred_bucket] += count

    by_scenario = [
        {
            "scenario": scenario,
            **_build_valence_block(blocks["response"], blocks["ground_truth"]),
        }
        for scenario, blocks in sorted(per_scenario.items())
    ]

    return {
        "global": _build_valence_block(global_response, global_ground_truth),
        "by_scenario": by_scenario,
        "meta": {
            **_meta_filters(f),
            "mapping": dict(VALENCE_MAP),
            "buckets": list(VALENCE_BUCKETS),
            "definition": (
                "Proporció de respostes per cubell de valència (positiva/neutra/negativa) "
                "comparada amb la valència real dels estímuls presentats. "
                "Biaix = proporció resposta − proporció ground truth."
            ),
        },
    }


async def reaction_times(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT i.emocio::text AS ground_truth, COUNT(*)::bigint AS n,
               percentile_cont(0.5) WITHIN GROUP (ORDER BY r.temps_reaccio_ms)::float AS p50_ms,
               percentile_cont(0.9) WITHIN GROUP (ORDER BY r.temps_reaccio_ms)::float AS p90_ms
        FROM respostes r
        JOIN sessions s ON s.id = r.session_id
        JOIN imatges i ON i.id = r.imatge_id
        WHERE 1=1
        """ + sw + """
        GROUP BY i.emocio ORDER BY i.emocio
        """
    r = await db.execute(text(sql), bind)
    return {"by_ground_truth_emotion": [dict(x) for x in r.mappings().all()], "meta": _meta_filters(f)}


async def hesitation(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    base_cte = """
        WITH fr AS (
          SELECT
            r.temps_reaccio_ms,
            r.encert,
            i.emocio::text AS emotion
          FROM respostes r
          JOIN sessions s ON s.id = r.session_id
          JOIN imatges i ON i.id = r.imatge_id
          WHERE 1=1
          """ + sw + """
        ),
        threshold AS (
          SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY temps_reaccio_ms) AS p75 FROM fr
        ),
        marked AS (
          SELECT
            fr.*,
            CASE
              WHEN threshold.p75 IS NULL THEN false
              ELSE fr.temps_reaccio_ms > GREATEST(2000, threshold.p75)
            END AS hesitant
          FROM fr CROSS JOIN threshold
        )
    """
    summary_sql = base_cte + """
        SELECT
          COUNT(*) FILTER (WHERE hesitant)::bigint AS hesitant_trials,
          COUNT(*)::bigint AS total_trials
        FROM marked
    """
    row = (await db.execute(text(summary_sql), bind)).mappings().first()
    d = dict(row or {"hesitant_trials": 0, "total_trials": 0})
    total = int(d.get("total_trials") or 0)
    hes = int(d.get("hesitant_trials") or 0)
    d["hesitation_rate"] = (hes / total) if total else 0.0
    by_emotion_sql = base_cte + """
        SELECT
          emotion,
          COUNT(*) FILTER (WHERE hesitant)::float / NULLIF(COUNT(*), 0) AS hesitation_rate,
          AVG(temps_reaccio_ms) FILTER (WHERE hesitant)::float AS avg_rt_hesitant_ms,
          AVG(temps_reaccio_ms) FILTER (WHERE NOT hesitant)::float AS avg_rt_confident_ms,
          AVG(CASE WHEN encert THEN 1.0 ELSE 0.0 END) FILTER (WHERE hesitant)::float AS accuracy_hesitant,
          AVG(CASE WHEN encert THEN 1.0 ELSE 0.0 END) FILTER (WHERE NOT hesitant)::float AS accuracy_confident,
          COUNT(*)::bigint AS n
        FROM marked
        GROUP BY emotion
        ORDER BY emotion
    """
    d["by_emotion"] = [
        {
            "emotion": row["emotion"],
            "hesitation_rate": float(row["hesitation_rate"] or 0),
            "avg_rt_hesitant_ms": (
                float(row["avg_rt_hesitant_ms"]) if row["avg_rt_hesitant_ms"] is not None else None
            ),
            "avg_rt_confident_ms": (
                float(row["avg_rt_confident_ms"]) if row["avg_rt_confident_ms"] is not None else None
            ),
            "accuracy_hesitant": (
                float(row["accuracy_hesitant"]) if row["accuracy_hesitant"] is not None else None
            ),
            "accuracy_confident": (
                float(row["accuracy_confident"]) if row["accuracy_confident"] is not None else None
            ),
            "n": int(row["n"] or 0),
        }
        for row in (await db.execute(text(by_emotion_sql), bind)).mappings().all()
    ]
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


async def learning_curve(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    sql = """
        SELECT
          r.ordre::int AS position,
          AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS avg_accuracy,
          STDDEV_SAMP(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS std_accuracy,
          AVG(r.temps_reaccio_ms)::float AS avg_rt_ms,
          STDDEV_SAMP(r.temps_reaccio_ms)::float AS std_rt_ms,
          COUNT(*)::bigint AS n,
          COUNT(DISTINCT s.id)::bigint AS n_sessions
        FROM respostes r
        JOIN sessions s ON s.id = r.session_id
        WHERE 1=1
        """ + sw + """
        GROUP BY r.ordre
        ORDER BY r.ordre
    """
    rows = []
    for row in (await db.execute(text(sql), bind)).mappings().all():
        rows.append(
            {
                "position": int(row["position"]),
                "avg_accuracy": float(row["avg_accuracy"] or 0),
                "std_accuracy": float(row["std_accuracy"] or 0),
                "avg_rt_ms": float(row["avg_rt_ms"] or 0),
                "std_rt_ms": float(row["std_rt_ms"] or 0),
                "n": int(row["n"] or 0),
                "n_sessions": int(row["n_sessions"] or 0),
            }
        )
    return {"by_trial_position": rows, "meta": _meta_filters(f)}


def _anova(groups: list[list[float]]) -> dict[str, Any] | None:
    valid_groups = [[v for v in group if v is not None] for group in groups]
    if len(valid_groups) < 2 or any(len(group) < 3 for group in valid_groups):
        return None
    try:
        from scipy.stats import f_oneway
    except ImportError:
        return None

    result = f_oneway(*valid_groups)
    if not math.isfinite(float(result.statistic)) or not math.isfinite(float(result.pvalue)):
        return None
    p_value = float(result.pvalue)
    return {
        "f_statistic": float(result.statistic),
        "p_value": p_value,
        "significant": p_value < 0.05,
    }


async def scenario_comparison(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    per_session_sql = """
        SELECT
          s.id::text AS session_id,
          s.escenari::text AS scenario,
          AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS session_accuracy,
          AVG(r.temps_reaccio_ms)::float AS session_rt_ms,
          COUNT(r.id)::bigint AS n_trials
        FROM sessions s
        JOIN respostes r ON r.session_id = s.id
        WHERE 1=1
        """ + sw + """
        GROUP BY s.id, s.escenari
    """
    session_rows = [dict(row) for row in (await db.execute(text(per_session_sql), bind)).mappings().all()]

    grouped: dict[str, dict[str, Any]] = {}
    accuracy_groups: dict[str, list[float]] = {}
    rt_groups: dict[str, list[float]] = {}
    for row in session_rows:
        scenario = str(row["scenario"])
        grouped.setdefault(
            scenario,
            {
                "scenario": scenario,
                "n_sessions": 0,
                "n_trials": 0,
                "accuracies": [],
                "rts": [],
                "per_emotion": {emotion: 0.0 for emotion in EMOTIONS},
            },
        )
        g = grouped[scenario]
        g["n_sessions"] += 1
        g["n_trials"] += int(row["n_trials"] or 0)
        if row["session_accuracy"] is not None:
            value = float(row["session_accuracy"])
            g["accuracies"].append(value)
            accuracy_groups.setdefault(scenario, []).append(value)
        if row["session_rt_ms"] is not None:
            value = float(row["session_rt_ms"])
            g["rts"].append(value)
            rt_groups.setdefault(scenario, []).append(value)

    per_emotion_sql = """
        SELECT
          s.escenari::text AS scenario,
          i.emocio::text AS emotion,
          AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS accuracy
        FROM sessions s
        JOIN respostes r ON r.session_id = s.id
        JOIN imatges i ON i.id = r.imatge_id
        WHERE 1=1
        """ + sw + """
        GROUP BY s.escenari, i.emocio
    """
    for row in (await db.execute(text(per_emotion_sql), bind)).mappings().all():
        scenario = str(row["scenario"])
        emotion = str(row["emotion"])
        if scenario in grouped and emotion in EMOTIONS:
            grouped[scenario]["per_emotion"][emotion] = float(row["accuracy"] or 0)

    def mean(values: list[float]) -> float | None:
        return (sum(values) / len(values)) if values else None

    def std(values: list[float]) -> float | None:
        if len(values) < 2:
            return None
        avg = sum(values) / len(values)
        return (sum((value - avg) ** 2 for value in values) / (len(values) - 1)) ** 0.5

    scenarios = []
    for scenario in sorted(grouped):
        g = grouped[scenario]
        scenarios.append(
            {
                "scenario": scenario,
                "n_sessions": int(g["n_sessions"]),
                "n_trials": int(g["n_trials"]),
                "avg_accuracy": mean(g["accuracies"]),
                "std_accuracy": std(g["accuracies"]),
                "avg_rt_ms": mean(g["rts"]),
                "std_rt_ms": std(g["rts"]),
                "per_emotion": g["per_emotion"],
            }
        )

    return {
        "scenarios": scenarios,
        "statistical_tests": {
            "anova_accuracy": _anova(list(accuracy_groups.values())),
            "anova_rt": _anova(list(rt_groups.values())),
        },
        "meta": _meta_filters(f),
    }


async def participant_segments(db: AsyncSession, f: AnalyticsFilters | None = None) -> dict[str, Any]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    vr_sql = """
        SELECT
          CASE
            WHEN p.exp_vr IN ('una_mica', 'em_defenso', 'molta', 'expert') THEN true
            ELSE false
          END AS exp_vr,
          CASE
            WHEN p.exp_vr IN ('una_mica', 'em_defenso', 'molta', 'expert') THEN 'Amb experiència'
            ELSE 'Sense experiència'
          END AS group_label,
          COUNT(DISTINCT p.id)::bigint AS n,
          AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS avg_accuracy,
          AVG(r.temps_reaccio_ms)::float AS avg_rt_ms
        FROM sessions s
        JOIN participants p ON p.id = s.participant_id
        JOIN respostes r ON r.session_id = s.id
        WHERE 1=1
        """ + sw + """
        GROUP BY exp_vr, group_label
        ORDER BY exp_vr
    """
    by_vr_experience = [
        {
            "group": row["group_label"],
            "exp_vr": bool(row["exp_vr"]),
            "avg_accuracy": float(row["avg_accuracy"] or 0),
            "avg_rt_ms": float(row["avg_rt_ms"] or 0),
            "n": int(row["n"] or 0),
        }
        for row in (await db.execute(text(vr_sql), bind)).mappings().all()
    ]

    age_sql = """
        SELECT
          CASE
            WHEN p.edat IS NULL THEN 'Sense valor'
            WHEN p.edat < 26 THEN '18-25'
            WHEN p.edat BETWEEN 26 AND 35 THEN '26-35'
            ELSE '36+'
          END AS group_label,
          CASE
            WHEN p.edat IS NULL THEN 4
            WHEN p.edat < 26 THEN 1
            WHEN p.edat BETWEEN 26 AND 35 THEN 2
            ELSE 3
          END AS order_key,
          COUNT(DISTINCT p.id)::bigint AS n,
          AVG(CASE WHEN r.encert THEN 1.0 ELSE 0.0 END)::float AS avg_accuracy,
          AVG(r.temps_reaccio_ms)::float AS avg_rt_ms
        FROM sessions s
        JOIN participants p ON p.id = s.participant_id
        JOIN respostes r ON r.session_id = s.id
        WHERE 1=1
        """ + sw + """
        GROUP BY group_label, order_key
        ORDER BY order_key
    """
    by_age_group = [
        {
            "group": row["group_label"],
            "avg_accuracy": float(row["avg_accuracy"] or 0),
            "avg_rt_ms": float(row["avg_rt_ms"] or 0),
            "n": int(row["n"] or 0),
        }
        for row in (await db.execute(text(age_sql), bind)).mappings().all()
    ]
    return {
        "by_vr_experience": by_vr_experience,
        "by_age_group": by_age_group,
        "meta": _meta_filters(f),
    }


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


async def cross_scenario_repeats(
    db: AsyncSession, f: AnalyticsFilters | None = None
) -> dict[str, Any]:
    """
    Detecta imatges que un mateix participant ha vist en ≥2 escenaris diferents
    i compara la resposta entre escenaris (control intra-subjecte).

    - Per cada parell (participant, imatge) amb repetició:
        · llista de trials per escenari (encert, emoció resposta, RT, ordre)
        · `same_response_emotion`: ha respost la mateixa emoció a totes les
          aparicions?
        · `same_correctness`: ha encertat (o fallat) a totes per igual?
    - Agregats globals + per emoció + per parell d'escenaris.

    Si el filtre actiu ja restringeix a un sol escenari, la consulta no pot
    creuar entorns; es retorna estructura buida amb una nota informativa.
    """
    note: str | None = None
    if f is not None and f.scenario is not None:
        note = (
            "El filtre d'escenari està actiu: aquesta vista necessita ≥2 escenaris "
            "per al mateix participant. Esborra el filtre d'escenari per veure repeticions."
        )

    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})

    sql = f"""
        WITH per_trial AS (
          SELECT
            s.participant_id,
            r.imatge_id,
            s.id AS session_id,
            s.escenari::text AS scenario,
            s.inici_a,
            r.ordre,
            r.encert,
            r.emocio_resposta::text AS emocio_resposta,
            r.temps_reaccio_ms,
            i.emocio::text AS ground_truth,
            i.codi AS image_codi,
            p.codi AS participant_codi
          FROM respostes r
          JOIN sessions s ON s.id = r.session_id
          JOIN imatges i ON i.id = r.imatge_id
          JOIN participants p ON p.id = s.participant_id
          WHERE 1=1
          {sw}
        ),
        repeats AS (
          SELECT participant_id, imatge_id
          FROM per_trial
          GROUP BY participant_id, imatge_id
          HAVING COUNT(DISTINCT scenario) >= 2
        )
        SELECT pt.*
        FROM per_trial pt
        JOIN repeats rp
          ON rp.participant_id = pt.participant_id
         AND rp.imatge_id = pt.imatge_id
        ORDER BY pt.participant_id, pt.imatge_id, pt.inici_a, pt.ordre
    """

    rows = (await db.execute(text(sql), bind)).mappings().all() if note is None else []

    # Agrupació: { (participant_id, imatge_id) -> {info, trials: []} }
    pair_index: dict[tuple[str, str], dict[str, Any]] = {}
    for row in rows:
        key = (str(row["participant_id"]), str(row["imatge_id"]))
        pair = pair_index.get(key)
        if pair is None:
            pair = {
                "participant_id": str(row["participant_id"]),
                "participant_codi": row["participant_codi"],
                "image_id": str(row["imatge_id"]),
                "image_codi": row["image_codi"],
                "ground_truth": row["ground_truth"],
                "trials": [],
            }
            pair_index[key] = pair
        pair["trials"].append(
            {
                "session_id": str(row["session_id"]),
                "scenario": row["scenario"],
                "inici_a": row["inici_a"].isoformat() if row["inici_a"] else None,
                "ordre": int(row["ordre"]) if row["ordre"] is not None else None,
                "encert": bool(row["encert"]),
                "emocio_resposta": row["emocio_resposta"],
                "temps_reaccio_ms": (
                    int(row["temps_reaccio_ms"])
                    if row["temps_reaccio_ms"] is not None
                    else None
                ),
            }
        )

    pairs: list[dict[str, Any]] = []
    consistent_response = 0
    consistent_correctness = 0
    accuracy_flip = 0  # encerta en un escenari i falla en un altre
    per_emotion_counts: dict[str, dict[str, int]] = {}
    per_scenario_pair: dict[tuple[str, str], dict[str, int]] = {}

    for pair in pair_index.values():
        trials = pair["trials"]
        responses = {trial["emocio_resposta"] for trial in trials}
        corrects = {trial["encert"] for trial in trials}
        pair["same_response_emotion"] = len(responses) == 1
        pair["same_correctness"] = len(corrects) == 1
        pair["n_scenarios"] = len({trial["scenario"] for trial in trials})
        pair["n_appearances"] = len(trials)

        if pair["same_response_emotion"]:
            consistent_response += 1
        if pair["same_correctness"]:
            consistent_correctness += 1
        else:
            accuracy_flip += 1

        gt = pair["ground_truth"]
        bucket = per_emotion_counts.setdefault(
            gt,
            {"pairs": 0, "consistent_response": 0, "accuracy_flip": 0},
        )
        bucket["pairs"] += 1
        if pair["same_response_emotion"]:
            bucket["consistent_response"] += 1
        if not pair["same_correctness"]:
            bucket["accuracy_flip"] += 1

        scenarios_sorted = sorted({trial["scenario"] for trial in trials})
        for i in range(len(scenarios_sorted)):
            for j in range(i + 1, len(scenarios_sorted)):
                pair_key = (scenarios_sorted[i], scenarios_sorted[j])
                sb = per_scenario_pair.setdefault(
                    pair_key,
                    {"pairs": 0, "consistent_response": 0, "accuracy_flip": 0},
                )
                sb["pairs"] += 1
                trials_a = [t for t in trials if t["scenario"] == scenarios_sorted[i]]
                trials_b = [t for t in trials if t["scenario"] == scenarios_sorted[j]]
                resp_a = {t["emocio_resposta"] for t in trials_a}
                resp_b = {t["emocio_resposta"] for t in trials_b}
                if resp_a == resp_b and len(resp_a) == 1:
                    sb["consistent_response"] += 1
                corr_a = {t["encert"] for t in trials_a}
                corr_b = {t["encert"] for t in trials_b}
                if corr_a != corr_b:
                    sb["accuracy_flip"] += 1

        pairs.append(pair)

    total_pairs = len(pairs)
    consistency_rate = consistent_response / total_pairs if total_pairs else 0.0
    flip_rate = accuracy_flip / total_pairs if total_pairs else 0.0

    emotion_breakdown = [
        {
            "emotion": emotion,
            "pairs": stats["pairs"],
            "consistency_rate": (
                stats["consistent_response"] / stats["pairs"] if stats["pairs"] else 0.0
            ),
            "accuracy_flip_rate": (
                stats["accuracy_flip"] / stats["pairs"] if stats["pairs"] else 0.0
            ),
        }
        for emotion, stats in sorted(per_emotion_counts.items())
    ]

    scenario_pair_breakdown = [
        {
            "scenario_a": pair_key[0],
            "scenario_b": pair_key[1],
            "pairs": stats["pairs"],
            "consistency_rate": (
                stats["consistent_response"] / stats["pairs"] if stats["pairs"] else 0.0
            ),
            "accuracy_flip_rate": (
                stats["accuracy_flip"] / stats["pairs"] if stats["pairs"] else 0.0
            ),
        }
        for pair_key, stats in sorted(per_scenario_pair.items())
    ]

    n_participants = len({pair["participant_id"] for pair in pairs})
    n_images = len({pair["image_id"] for pair in pairs})

    meta = {
        **_meta_filters(f),
        "definition": (
            "Imatges que un mateix participant ha vist en ≥2 escenaris. Comparem "
            "si la resposta i l'encert es mantenen estables entre entorns."
        ),
    }
    if note:
        meta["note"] = note

    return {
        "summary": {
            "pairs": total_pairs,
            "participants": n_participants,
            "images": n_images,
            "consistency_rate": float(consistency_rate),
            "accuracy_flip_rate": float(flip_rate),
        },
        "by_emotion": emotion_breakdown,
        "by_scenario_pair": scenario_pair_breakdown,
        "pairs": pairs,
        "meta": meta,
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




FORM_RESPONSE_GROUP_SQL = """
    WITH filtered_sessions AS (
      SELECT s.id, s.participant_id, s.escenari
      FROM sessions s
      WHERE 1=1
      {session_where}
    ),
    form_submissions AS (
      SELECT
        fr.id,
        fr.session_id,
        fr.respostes_json,
        fs.participant_id,
        COALESCE(
          NULLIF(fr.respostes_json #>> '{{_form,name}}', ''),
          NULLIF(fr.respostes_json ->> 'definition_id', '')
        ) AS form_name,
        COALESCE(
          NULLIF(fr.respostes_json #>> '{{_form,version}}', ''),
          NULLIF(fr.respostes_json ->> 'version', '')
        ) AS version,
        COALESCE(
          NULLIF(fr.respostes_json #>> '{{_form,moment}}', ''),
          NULLIF(fr.respostes_json ->> 'moment', '')
        ) AS moment,
        COALESCE(
          NULLIF(fr.respostes_json ->> 'scenario', ''),
          fs.escenari::text
        ) AS scenario,
        COALESCE(
          NULLIF(fr.respostes_json #>> '{{_form,title}}', ''),
          NULLIF(fr.respostes_json ->> 'title', '')
        ) AS title
      FROM form_responses fr
      JOIN filtered_sessions fs ON fs.id = fr.session_id
    ),
    keyed AS (
      SELECT
        fs.*,
        CASE
          WHEN fs.form_name IS NOT NULL AND fs.version IS NOT NULL THEN
            CONCAT_WS('|', fs.form_name, fs.version, fs.scenario, fs.moment)
          ELSE
            CONCAT_WS(
              '|',
              'schema:' || COALESCE(
                (
                  SELECT md5(string_agg(keys.key_name, ',' ORDER BY keys.key_name))
                  FROM (
                    SELECT COALESCE(elem ->> 'field', elem ->> 'key') AS key_name
                    FROM jsonb_array_elements(
                      CASE
                        WHEN jsonb_typeof(fs.respostes_json -> 'answers') = 'array'
                        THEN fs.respostes_json -> 'answers'
                        ELSE '[]'::jsonb
                      END
                    ) AS elem
                    UNION
                    SELECT flat.key AS key_name
                    FROM jsonb_each(fs.respostes_json) AS flat(key, value)
                    WHERE jsonb_typeof(fs.respostes_json -> 'answers') IS DISTINCT FROM 'array'
                      AND flat.key NOT IN (
                        'answers',
                        '_form',
                        'definition_id',
                        'name',
                        'version',
                        'scenario',
                        'moment',
                        'title',
                        'lang'
                      )
                  ) AS keys
                  WHERE keys.key_name IS NOT NULL
                ),
                'empty'
              ),
              fs.scenario,
              fs.moment
            )
        END AS form_key
      FROM form_submissions fs
    ),
    array_answers AS (
      SELECT
        k.form_key,
        k.session_id,
        k.participant_id,
        COALESCE(answer ->> 'field', answer ->> 'key') AS question_key,
        COALESCE(answer ->> 'title', answer ->> 'label', answer ->> 'field', answer ->> 'key') AS question_label,
        COALESCE(answer ->> 'value', answer ->> 'numeric_value') AS value_text,
        CASE
          WHEN jsonb_typeof(answer -> 'numeric_value') = 'number' THEN (answer ->> 'numeric_value')::float
          WHEN (answer ->> 'numeric_value') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'numeric_value')::float
          WHEN (answer ->> 'value') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'value')::float
          ELSE NULL
        END AS numeric_value,
        CASE
          WHEN jsonb_typeof(answer -> 'response_time_ms') = 'number' THEN (answer ->> 'response_time_ms')::float
          WHEN (answer ->> 'response_time_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'response_time_ms')::float
          WHEN jsonb_typeof(answer -> 'temps_reaccio_ms') = 'number' THEN (answer ->> 'temps_reaccio_ms')::float
          WHEN (answer ->> 'temps_reaccio_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'temps_reaccio_ms')::float
          WHEN jsonb_typeof(answer -> 'rt_ms') = 'number' THEN (answer ->> 'rt_ms')::float
          WHEN (answer ->> 'rt_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'rt_ms')::float
          WHEN jsonb_typeof(answer -> 'duration_ms') = 'number' THEN (answer ->> 'duration_ms')::float
          WHEN (answer ->> 'duration_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'duration_ms')::float
          WHEN jsonb_typeof(answer -> 'time_ms') = 'number' THEN (answer ->> 'time_ms')::float
          WHEN (answer ->> 'time_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (answer ->> 'time_ms')::float
          ELSE NULL
        END AS response_time_ms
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
        k.form_key,
        k.session_id,
        k.participant_id,
        flat.key AS question_key,
        flat.key AS question_label,
        CASE
          WHEN jsonb_typeof(flat.value) = 'string' THEN flat.value #>> '{{}}'
          WHEN jsonb_typeof(flat.value) = 'object' THEN
            COALESCE(flat.value ->> 'value', flat.value ->> 'numeric_value', flat.value ->> 'label')
          ELSE flat.value::text
        END AS value_text,
        CASE
          WHEN jsonb_typeof(flat.value) = 'number' THEN (flat.value #>> '{{}}')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND jsonb_typeof(flat.value -> 'numeric_value') = 'number'
            THEN (flat.value ->> 'numeric_value')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND (flat.value ->> 'numeric_value') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN (flat.value ->> 'numeric_value')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND (flat.value ->> 'value') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN (flat.value ->> 'value')::float
          WHEN (flat.value #>> '{{}}') ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (flat.value #>> '{{}}')::float
          ELSE NULL
        END AS numeric_value,
        CASE
          WHEN jsonb_typeof(flat.value) = 'object'
            AND jsonb_typeof(flat.value -> 'response_time_ms') = 'number'
            THEN (flat.value ->> 'response_time_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND (flat.value ->> 'response_time_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN (flat.value ->> 'response_time_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND jsonb_typeof(flat.value -> 'temps_reaccio_ms') = 'number'
            THEN (flat.value ->> 'temps_reaccio_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND (flat.value ->> 'temps_reaccio_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN (flat.value ->> 'temps_reaccio_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND jsonb_typeof(flat.value -> 'rt_ms') = 'number'
            THEN (flat.value ->> 'rt_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND (flat.value ->> 'rt_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN (flat.value ->> 'rt_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND jsonb_typeof(flat.value -> 'duration_ms') = 'number'
            THEN (flat.value ->> 'duration_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND (flat.value ->> 'duration_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN (flat.value ->> 'duration_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND jsonb_typeof(flat.value -> 'time_ms') = 'number'
            THEN (flat.value ->> 'time_ms')::float
          WHEN jsonb_typeof(flat.value) = 'object'
            AND (flat.value ->> 'time_ms') ~ '^-?[0-9]+(\\.[0-9]+)?$'
            THEN (flat.value ->> 'time_ms')::float
          ELSE NULL
        END AS response_time_ms
      FROM keyed k
      CROSS JOIN LATERAL jsonb_each(k.respostes_json) AS flat(key, value)
      WHERE jsonb_typeof(k.respostes_json -> 'answers') IS DISTINCT FROM 'array'
        AND flat.key NOT IN (
          'answers',
          '_form',
          'definition_id',
          'name',
          'version',
          'scenario',
          'moment',
          'title',
          'lang'
        )
        AND jsonb_typeof(flat.value) IN ('string', 'number', 'boolean', 'object')
    ),
    answer_rows AS (
      SELECT * FROM array_answers
      UNION ALL
      SELECT * FROM flat_answers
    ),
    group_rows AS (
      SELECT
        form_key,
        MAX(form_name) AS form_name,
        MAX(version) AS version,
        MAX(scenario) AS scenario,
        MAX(moment) AS moment,
        MAX(title) AS title,
        COUNT(DISTINCT session_id)::bigint AS sessions,
        COUNT(DISTINCT participant_id)::bigint AS participants
      FROM keyed
      GROUP BY form_key
    ),
    value_rows AS (
      SELECT
        ar.form_key,
        ar.question_key,
        MAX(ar.question_label) AS question_label,
        COALESCE(NULLIF(ar.value_text, ''), 'Sense valor') AS value,
        COUNT(DISTINCT ar.session_id)::bigint AS sessions,
        COUNT(DISTINCT ar.participant_id)::bigint AS participants,
        COUNT(*)::bigint AS responses,
        COUNT(ar.response_time_ms)::bigint AS timed_responses,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ar.response_time_ms)::float AS mean_response_time_ms,
        AVG(ar.numeric_value)::float AS mean_numeric
      FROM answer_rows ar
      WHERE ar.question_key IS NOT NULL
      GROUP BY ar.form_key, ar.question_key, value
    )
    SELECT
      'group' AS row_type,
      g.form_key,
      g.form_name,
      g.version,
      g.scenario,
      g.moment,
      g.title,
      NULL::text AS question_key,
      NULL::text AS question_label,
      NULL::text AS value,
      g.sessions,
      g.participants,
      NULL::bigint AS responses,
      NULL::bigint AS timed_responses,
      NULL::float AS mean_response_time_ms,
      NULL::float AS mean_numeric
    FROM group_rows g
    UNION ALL
    SELECT
      'value' AS row_type,
      v.form_key,
      NULL::text AS form_name,
      NULL::text AS version,
      NULL::text AS scenario,
      NULL::text AS moment,
      NULL::text AS title,
      v.question_key,
      v.question_label,
      v.value,
      v.sessions,
      v.participants,
      v.responses,
      v.timed_responses,
      v.mean_response_time_ms,
      v.mean_numeric
    FROM value_rows v
    ORDER BY form_key, row_type, question_key, value
"""


def _normalize_form_lang(lang: str | None) -> str:
    clean = (lang or "ca").strip().lower().split("-")[0]
    return clean if clean in FORM_LANGS else "ca"


def _form_lang_candidates(lang: str | None) -> list[str]:
    preferred = _normalize_form_lang(lang)
    out: list[str] = []
    for candidate in (preferred, "ca", "es", "en"):
        if candidate not in out:
            out.append(candidate)
    return out


async def _form_definition_translations(
    db: AsyncSession,
    groups: list[dict[str, Any]],
    lang: str | None,
) -> dict[tuple[str, str], dict[str, Any]]:
    identities = sorted({
        (str(group["form_name"]), str(group["version"]))
        for group in groups
        if group.get("form_name") and group.get("version")
    })
    if not identities:
        return {}

    langs = _form_lang_candidates(lang)
    result = await db.execute(
        select(FormDefinition)
        .options(selectinload(FormDefinition.fields).selectinload(FormField.options))
        .where(
            tuple_(FormDefinition.name, FormDefinition.version).in_(identities),
            FormDefinition.lang.in_(langs),
        )
    )

    definitions = sorted(
        result.scalars().unique().all(),
        key=lambda definition: langs.index(definition.lang)
        if definition.lang in langs
        else len(langs),
    )

    translations: dict[tuple[str, str], dict[str, Any]] = {}
    for definition in definitions:
        identity = (definition.name, definition.version)
        if identity in translations:
            continue

        translations[identity] = {
            "title": definition.title,
            "lang": definition.lang,
            "fields": {
                field.field: {
                    "label": field.label,
                    "type": field.field_type,
                    "options": {option.value: option.label for option in field.options},
                }
                for field in definition.fields
            },
        }
    return translations


def _translated_form_value(
    raw_value: Any,
    field_meta: dict[str, Any] | None,
    lang: str,
) -> str:
    value = "" if raw_value is None else str(raw_value)
    if value == "Sense valor":
        return "Sense dada" if lang == "ca" else "Sin dato" if lang == "es" else "No value"

    if field_meta:
        option_label = field_meta.get("options", {}).get(value)
        if option_label:
            return str(option_label)

    boolean_label = BOOLEAN_VALUE_LABELS.get(lang, BOOLEAN_VALUE_LABELS["ca"]).get(value.lower())
    return boolean_label or value


def _apply_form_translations(
    groups: list[dict[str, Any]],
    translations: dict[tuple[str, str], dict[str, Any]],
    lang: str | None,
) -> list[dict[str, Any]]:
    display_lang = _normalize_form_lang(lang)
    for group in groups:
        identity = (
            str(group.get("form_name")),
            str(group.get("version")),
        )
        form_meta = translations.get(identity)
        if form_meta:
            group["title"] = form_meta["title"] or group.get("title")

        fields = form_meta.get("fields", {}) if form_meta else {}
        for question in group["questions"]:
            field_meta = fields.get(question["key"])
            if field_meta and field_meta.get("label"):
                question["label"] = field_meta["label"]

            for value in question["values"]:
                value["label"] = _translated_form_value(
                    value.get("value"),
                    field_meta,
                    display_lang,
                )
    return groups


async def _form_response_comparison(
    db: AsyncSession,
    f: AnalyticsFilters | None,
    lang: str | None = None,
) -> list[dict[str, Any]]:
    sw, bind = session_where_sql("s", f) if f and f.active() else ("", {})
    rows = [
        dict(row)
        for row in (
            await db.execute(text(FORM_RESPONSE_GROUP_SQL.format(session_where=sw)), bind)
        )
        .mappings()
        .all()
    ]

    groups_by_key: dict[str, dict[str, Any]] = {}
    question_index: dict[tuple[str, str], dict[str, Any]] = {}

    for row in rows:
        key = str(row["form_key"])
        group = groups_by_key.setdefault(
            key,
            {
                "key": key,
                "form_name": None,
                "version": None,
                "scenario": None,
                "moment": None,
                "title": None,
                "sessions": 0,
                "participants": 0,
                "questions": [],
            },
        )

        if row["row_type"] == "group":
            group.update(
                {
                    "form_name": row["form_name"],
                    "version": row["version"],
                    "scenario": row["scenario"],
                    "moment": row["moment"],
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
                "responses": int(row["responses"] or 0),
                "timed_responses": int(row["timed_responses"] or 0),
                "mean_response_time_ms": (
                    float(row["mean_response_time_ms"])
                    if row["mean_response_time_ms"] is not None
                    else None
                ),
                "mean_numeric": (
                    float(row["mean_numeric"]) if row["mean_numeric"] is not None else None
                ),
            }
        )

    groups = list(groups_by_key.values())
    translations = await _form_definition_translations(db, groups, lang)
    return _apply_form_translations(groups, translations, lang)


async def form_responses_analytics(
    db: AsyncSession,
    f: AnalyticsFilters | None = None,
    lang: str | None = None,
) -> dict[str, Any]:
    return {
        "form_groups": await _form_response_comparison(db, f, lang),
        "meta": {
            **_meta_filters(f),
            "lang": _normalize_form_lang(lang),
            "form_grouping": (
                "S'agrupa per nom de formulari + versio + escenari + moment quan hi ha "
                "metadades; si falten, es crea un grup separat per la forma dels camps."
            ),
            "timing": (
                "Mediana del temps que el participant dedica a cada pregunta del formulari "
                "(response_time_ms o camps equivalents). No es el temps de reaccio VR."
            ),
        },
    }


# ---------------------------------------------------------------------------
# Within-scenario repeats (test-retest reliability)
# ---------------------------------------------------------------------------

_WITHIN_REPEATS_GLOBAL_SQL = """
WITH repeat_pairs AS (
    SELECT
        s.escenari::text AS scenario,
        r_orig.imatge_id,
        r_orig.emocio_resposta::text AS emocio_1,
        r_rep.emocio_resposta::text  AS emocio_2,
        r_orig.encert                AS encert_1,
        r_rep.encert                 AS encert_2,
        r_orig.temps_reaccio_ms      AS rt_1,
        r_rep.temps_reaccio_ms       AS rt_2,
        im.emocio::text              AS emocio_real
    FROM respostes r_rep
    JOIN sessions s       ON s.id = r_rep.session_id
    JOIN respostes r_orig ON r_orig.session_id = r_rep.session_id
                         AND r_orig.imatge_id   = r_rep.imatge_id
                         AND r_orig.es_repeticio = false
    JOIN imatges im       ON im.id = r_rep.imatge_id
    WHERE r_rep.es_repeticio = true
    {extra_where}
)
SELECT
    scenario,
    COUNT(*)                                             AS n_pairs,
    ROUND(AVG(CASE WHEN emocio_1 = emocio_2 THEN 1.0 ELSE 0.0 END)::numeric, 4) AS consistency_rate,
    ROUND(AVG(encert_1::int)::numeric, 4)               AS accuracy_1st,
    ROUND(AVG(encert_2::int)::numeric, 4)               AS accuracy_2nd,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY rt_1)::numeric, 1) AS median_rt_1st_ms,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY rt_2)::numeric, 1) AS median_rt_2nd_ms
FROM repeat_pairs
GROUP BY scenario
ORDER BY scenario
"""

_WITHIN_REPEATS_BY_EMOTION_SQL = """
WITH repeat_pairs AS (
    SELECT
        r_rep.emocio_resposta::text AS emocio_resposta_1,
        r_orig.emocio_resposta::text AS emocio_resposta_2,
        im.emocio::text              AS emocio_real,
        r_orig.encert                AS encert_1,
        r_rep.encert                 AS encert_2,
        r_orig.temps_reaccio_ms      AS rt_1,
        r_rep.temps_reaccio_ms       AS rt_2
    FROM respostes r_rep
    JOIN sessions s       ON s.id = r_rep.session_id
    JOIN respostes r_orig ON r_orig.session_id = r_rep.session_id
                         AND r_orig.imatge_id   = r_rep.imatge_id
                         AND r_orig.es_repeticio = false
    JOIN imatges im       ON im.id = r_rep.imatge_id
    WHERE r_rep.es_repeticio = true
    {extra_where}
)
SELECT
    emocio_real,
    COUNT(*)                                             AS n_pairs,
    ROUND(AVG(CASE WHEN emocio_resposta_1 = emocio_resposta_2 THEN 1.0 ELSE 0.0 END)::numeric, 4) AS consistency_rate,
    ROUND(AVG(encert_1::int)::numeric, 4)               AS accuracy_1st,
    ROUND(AVG(encert_2::int)::numeric, 4)               AS accuracy_2nd,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY rt_1)::numeric, 1) AS median_rt_1st_ms,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY rt_2)::numeric, 1) AS median_rt_2nd_ms
FROM repeat_pairs
GROUP BY emocio_real
ORDER BY emocio_real
"""


async def within_scenario_repeats(
    db: AsyncSession,
    f: AnalyticsFilters | None = None,
) -> dict[str, Any]:
    sw, sb = session_where_sql("s", f) if f and f.active() else ("", {})
    extra_where = f"AND {sw}" if sw else ""

    by_scenario = [
        dict(row)
        for row in (
            await db.execute(
                text(_WITHIN_REPEATS_GLOBAL_SQL.format(extra_where=extra_where)),
                sb,
            )
        )
        .mappings()
        .all()
    ]

    by_emotion = [
        dict(row)
        for row in (
            await db.execute(
                text(_WITHIN_REPEATS_BY_EMOTION_SQL.format(extra_where=extra_where)),
                sb,
            )
        )
        .mappings()
        .all()
    ]

    total_pairs = sum(int(r["n_pairs"]) for r in by_scenario)
    overall_consistency = (
        round(
            sum(float(r["consistency_rate"]) * int(r["n_pairs"]) for r in by_scenario) / total_pairs,
            4,
        )
        if total_pairs > 0
        else None
    )

    return {
        "total_repeat_pairs": total_pairs,
        "overall_consistency_rate": overall_consistency,
        "by_scenario": [
            {
                **r,
                "n_pairs": int(r["n_pairs"]),
                "consistency_rate": float(r["consistency_rate"]),
                "accuracy_1st": float(r["accuracy_1st"]),
                "accuracy_2nd": float(r["accuracy_2nd"]),
                "median_rt_1st_ms": float(r["median_rt_1st_ms"]),
                "median_rt_2nd_ms": float(r["median_rt_2nd_ms"]),
            }
            for r in by_scenario
        ],
        "by_emotion": [
            {
                **r,
                "n_pairs": int(r["n_pairs"]),
                "consistency_rate": float(r["consistency_rate"]),
                "accuracy_1st": float(r["accuracy_1st"]),
                "accuracy_2nd": float(r["accuracy_2nd"]),
                "median_rt_1st_ms": float(r["median_rt_1st_ms"]),
                "median_rt_2nd_ms": float(r["median_rt_2nd_ms"]),
            }
            for r in by_emotion
        ],
        "meta": {
            **_meta_filters(f),
            "description": (
                "Fiabilitat test-retest dins d'un mateix escenari: "
                "per a cada parell (1a presentació, repetició) es calcula si la resposta emocional "
                "coincideix (consistency_rate), l'encert en cada presentació i el temps de reacció medià."
            ),
        },
    }
