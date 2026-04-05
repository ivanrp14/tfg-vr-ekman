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
        parts.append("s.inici_a >= :ex_df")
        bind["ex_df"] = date_from
    if date_to is not None:
        parts.append("s.inici_a <= :ex_dt")
        bind["ex_dt"] = date_to
    if scenario is not None:
        parts.append("s.escenari = CAST(:ex_sc AS escenari_enum)")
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
        SELECT r.id, r.session_id, s.participant_id, r.imatge_id, r.ordre,
               r.emocio_resposta::text, r.encert, r.temps_reaccio_ms, r.creat_a
        FROM respostes r
        JOIN sessions s ON s.id = r.session_id
        WHERE 1=1 {sf}
        ORDER BY r.creat_a
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(
        [
            "resposta_id",
            "session_id",
            "participant_id",
            "imatge_id",
            "ordre",
            "emocio_resposta",
            "encert",
            "temps_reaccio_ms",
            "creat_a",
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
                str(row["imatge_id"]),
                row["ordre"],
                row["emocio_resposta"],
                row["encert"],
                row["temps_reaccio_ms"],
                row["creat_a"].isoformat() if row["creat_a"] else "",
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
        SELECT s.id, s.participant_id, s.escenari::text, s.estat, s.inici_a, s.fi_a, s.notes
        FROM sessions s
        WHERE 1=1 {sf}
        ORDER BY s.inici_a DESC
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["session_id", "participant_id", "escenari", "estat", "inici_a", "fi_a", "notes"])
    yield buf.getvalue().encode("utf-8")
    buf.seek(0)
    buf.truncate(0)
    for row in r.mappings().all():
        w.writerow(
            [
                str(row["id"]),
                str(row["participant_id"]),
                row["escenari"],
                row["estat"],
                row["inici_a"].isoformat() if row["inici_a"] else "",
                row["fi_a"].isoformat() if row["fi_a"] else "",
                (row["notes"] or "").replace("\n", " "),
            ]
        )
        yield buf.getvalue().encode("utf-8")
        buf.seek(0)
        buf.truncate(0)


async def export_questionnaires_csv(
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
        SELECT q.id, q.session_id, q.creat_a, q.respostes_json::text AS json
        FROM questionari_previ q
        JOIN sessions s ON s.id = q.session_id
        WHERE 1=1 {sf}
        ORDER BY q.creat_a
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["questionnaire_id", "session_id", "creat_a", "responses_json"])
    yield buf.getvalue().encode("utf-8")
    buf.seek(0)
    buf.truncate(0)
    for row in r.mappings().all():
        w.writerow([str(row["id"]), str(row["session_id"]), row["creat_a"].isoformat(), row["json"]])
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
        SELECT r.id, r.session_id, r.imatge_id, r.ordre, r.face_tracking_json::text AS face_json
        FROM respostes r
        JOIN sessions s ON s.id = r.session_id
        WHERE r.face_tracking_json IS NOT NULL {sf}
        ORDER BY r.creat_a
        LIMIT :lim
        """
    bind = {**bind, "lim": settings.export_max_rows}
    r = await db.execute(text(sql), bind)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["resposta_id", "session_id", "imatge_id", "ordre", "face_tracking_json"])
    yield buf.getvalue().encode("utf-8")
    buf.seek(0)
    buf.truncate(0)
    for row in r.mappings().all():
        w.writerow(
            [str(row["id"]), str(row["session_id"]), str(row["imatge_id"]), row["ordre"], row["face_json"]]
        )
        yield buf.getvalue().encode("utf-8")
        buf.seek(0)
        buf.truncate(0)


async def export_full_json(db: AsyncSession) -> dict[str, Any]:
    settings = get_settings()
    lim = min(settings.export_max_rows, 5000)
    out: dict[str, Any] = {}
    for table in ("participants", "sessions", "imatges", "questionari_previ", "respostes"):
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
