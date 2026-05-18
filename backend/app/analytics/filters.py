"""Filtres opcionals compartits per analítiques (via JOIN a `sessions`)."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime


@dataclass
class AnalyticsFilters:
    date_from: datetime | None = None
    date_to: datetime | None = None
    scenario: str | None = None  # DB enum values: museu | tensio | relaxat | ui
    participant_id: uuid.UUID | None = None

    def active(self) -> bool:
        return any(
            v is not None
            for v in (self.date_from, self.date_to, self.scenario, self.participant_id)
        )


def session_where_sql(alias: str, f: AnalyticsFilters | None) -> tuple[str, dict]:
    if not f or not f.active():
        return "", {}
    parts: list[str] = []
    bind: dict = {}
    if f.date_from is not None:
        parts.append(f"{alias}.inici_a >= :af_date_from")
        bind["af_date_from"] = f.date_from
    if f.date_to is not None:
        parts.append(f"{alias}.inici_a <= :af_date_to")
        bind["af_date_to"] = f.date_to
    if f.scenario is not None:
        parts.append(f"{alias}.escenari = CAST(:af_scenario AS escenari_enum)")
        bind["af_scenario"] = f.scenario
    if f.participant_id is not None:
        parts.append(f"{alias}.participant_id = :af_participant_id")
        bind["af_participant_id"] = f.participant_id
    return " AND " + " AND ".join(parts), bind


def respostes_from_filtered_sessions(f: AnalyticsFilters | None) -> tuple[str, dict]:
    """FROM/JOIN clause per agregar només respostes de sessions filtrades."""
    if not f or not f.active():
        return "FROM respostes r", {}
    sw, bind = session_where_sql("s", f)
    return (
        "FROM respostes r JOIN sessions s ON s.id = r.session_id WHERE 1=1" + sw,
        bind,
    )


def sessions_from_filter(f: AnalyticsFilters | None) -> tuple[str, dict]:
    if not f or not f.active():
        return "FROM sessions s WHERE 1=1", {}
    sw, bind = session_where_sql("s", f)
    return "FROM sessions s WHERE 1=1" + sw, bind
