import csv
import io
import json
from datetime import datetime
from typing import Any, AsyncIterator
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings


def _session_filter_sql(
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: str | None,
    participant_id: UUID | None,
) -> tuple[str, dict[str, Any]]:
    parts: list[str] = []
    bind: dict[str, Any] = {}
    if date_from is not None:
        parts.append("s.started_at >= :ex_df")
        bind["ex_df"] = date_from
    if date_to is not None:
        parts.append("s.started_at <= :ex_dt")
        bind["ex_dt"] = date_to
    if scenario is not None:
        parts.append("s.scenario = CAST(:ex_sc AS scenario_enum)")
        bind["ex_sc"] = scenario
    if participant_id is not None:
        parts.append("s.participant_id = :ex_pid")
        bind["ex_pid"] = participant_id
    return (" AND " + " AND ".join(parts)) if parts else "", bind


async def export_responses_csv(
    db: AsyncSession,
    *,
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: str | None,
    participant_id: UUID | None,
) -> AsyncIterator[bytes]:
    settings = get_settings()
    sf, bind = _session_filter_sql(date_from, date_to, scenario, participant_id)
    sql = f"""
        SELECT r.id, r.session_id, s.participant_id, r.image_id, r.trial_order,
               r.response_emotion::text, r.is_correct, r.reaction_time_ms, r.created_at
        FROM responses r
        JOIN sessions s ON s.id = r.session_id
        WHERE 1=1 {sf}
        ORDER BY r.created_at
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(
        [
            "response_id",
            "session_id",
            "participant_id",
            "image_id",
            "trial_order",
            "response_emotion",
            "is_correct",
            "reaction_time_ms",
            "created_at",
        ]
    )
    yield buf.getvalue().encode("utf-8")
    buf.seek(0)
    buf.truncate(0)
    for row in r.mappings().all():
        w.writerow(
            [
                str(row["id"]),
                str(row["session_id"]),
                str(row["participant_id"]),
                str(row["image_id"]),
                row["trial_order"],
                row["response_emotion"],
                row["is_correct"],
                row["reaction_time_ms"],
                row["created_at"].isoformat() if row["created_at"] else "",
            ]
        )
        yield buf.getvalue().encode("utf-8")
        buf.seek(0)
        buf.truncate(0)


async def export_sessions_csv(
    db: AsyncSession,
    *,
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: str | None,
    participant_id: UUID | None,
) -> AsyncIterator[bytes]:
    settings = get_settings()
    sf, bind = _session_filter_sql(date_from, date_to, scenario, participant_id)
    sql = f"""
        SELECT s.id, s.participant_id, s.scenario::text, s.status, s.started_at, s.ended_at, s.notes
        FROM sessions s
        WHERE 1=1 {sf}
        ORDER BY s.started_at DESC
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["session_id", "participant_id", "scenario", "status", "started_at", "ended_at", "notes"])
    yield buf.getvalue().encode("utf-8")
    buf.seek(0)
    buf.truncate(0)
    for row in r.mappings().all():
        w.writerow(
            [
                str(row["id"]),
                str(row["participant_id"]),
                row["scenario"],
                row["status"],
                row["started_at"].isoformat() if row["started_at"] else "",
                row["ended_at"].isoformat() if row["ended_at"] else "",
                (row["notes"] or "").replace("\n", " "),
            ]
        )
        yield buf.getvalue().encode("utf-8")
        buf.seek(0)
        buf.truncate(0)


async def export_forms_csv(
    db: AsyncSession,
    *,
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: str | None,
    participant_id: UUID | None,
) -> AsyncIterator[bytes]:
    settings = get_settings()
    sf, bind = _session_filter_sql(date_from, date_to, scenario, participant_id)
    sql = f"""
        SELECT q.id, q.session_id, q.created_at, q.answers_json::text AS json
        FROM form_responses q
        JOIN sessions s ON s.id = q.session_id
        WHERE 1=1 {sf}
        ORDER BY q.created_at
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["form_response_id", "session_id", "created_at", "responses_json"])
    yield buf.getvalue().encode("utf-8")
    buf.seek(0)
    buf.truncate(0)
    for row in r.mappings().all():
        w.writerow([str(row["id"]), str(row["session_id"]), row["created_at"].isoformat(), row["json"]])
        yield buf.getvalue().encode("utf-8")
        buf.seek(0)
        buf.truncate(0)


async def export_face_tracking_csv(
    db: AsyncSession,
    *,
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: str | None,
    participant_id: UUID | None,
) -> AsyncIterator[bytes]:
    settings = get_settings()
    sf, bind = _session_filter_sql(date_from, date_to, scenario, participant_id)
    sql = f"""
        SELECT r.id, r.session_id, r.image_id, r.trial_order, r.face_tracking_json::text AS face_json
        FROM responses r
        JOIN sessions s ON s.id = r.session_id
        WHERE r.face_tracking_json IS NOT NULL {sf}
        ORDER BY r.created_at
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["response_id", "session_id", "image_id", "trial_order", "face_tracking_json"])
    yield buf.getvalue().encode("utf-8")
    buf.seek(0)
    buf.truncate(0)
    for row in r.mappings().all():
        w.writerow(
            [str(row["id"]), str(row["session_id"]), str(row["image_id"]), row["trial_order"], row["face_json"]]
        )
        yield buf.getvalue().encode("utf-8")
        buf.seek(0)
        buf.truncate(0)


async def export_full_json(db: AsyncSession) -> dict[str, Any]:
    settings = get_settings()
    lim = min(settings.export_max_rows, 5000)
    out: dict[str, Any] = {}
    for table in ("participants", "sessions", "images", "form_responses", "responses"):
        q = text(
            f"SELECT coalesce(json_agg(row_to_json(x)), '[]'::json) AS j "
            f"FROM (SELECT * FROM {table} ORDER BY 1 LIMIT :l) x"
        )
        raw = (await db.execute(q, {"l": lim})).scalar_one()
        if isinstance(raw, str):
            out[table] = json.loads(raw)
        elif raw is None:
            out[table] = []
        else:
            out[table] = raw
    out["meta"] = {"row_limit_per_table": lim}
    return out
