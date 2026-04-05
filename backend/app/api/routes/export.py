from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse, StreamingResponse

from app.api.deps import DashboardUser, DbSession
from app.services import export_service
from app.utils.scenario import parse_scenario_optional

router = APIRouter(prefix="/export", tags=["export"])


def _scenario_db(scenario: str | None) -> str | None:
    if not scenario:
        return None
    e = parse_scenario_optional(scenario)
    return e.value if e else None


@router.get("/responses.csv")
async def export_responses(
    db: DbSession,
    _user: DashboardUser,
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    scenario: str | None = Query(None),
    participant_id: UUID | None = Query(None),
):
    sc = _scenario_db(scenario)
    gen = export_service.export_responses_csv(
        db, date_from=date_from, date_to=date_to, scenario=sc, participant_id=participant_id
    )
    return StreamingResponse(
        gen,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="responses.csv"'},
    )


@router.get("/sessions.csv")
async def export_sessions(
    db: DbSession,
    _user: DashboardUser,
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    scenario: str | None = Query(None),
    participant_id: UUID | None = Query(None),
):
    sc = _scenario_db(scenario)
    gen = export_service.export_sessions_csv(
        db, date_from=date_from, date_to=date_to, scenario=sc, participant_id=participant_id
    )
    return StreamingResponse(
        gen,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="sessions.csv"'},
    )


@router.get("/questionnaires.csv")
async def export_questionnaires(
    db: DbSession,
    _user: DashboardUser,
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    scenario: str | None = Query(None),
    participant_id: UUID | None = Query(None),
):
    sc = _scenario_db(scenario)
    gen = export_service.export_questionnaires_csv(
        db, date_from=date_from, date_to=date_to, scenario=sc, participant_id=participant_id
    )
    return StreamingResponse(
        gen,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="questionnaires.csv"'},
    )


@router.get("/face-tracking.csv")
async def export_face_tracking(
    db: DbSession,
    _user: DashboardUser,
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    scenario: str | None = Query(None),
    participant_id: UUID | None = Query(None),
):
    sc = _scenario_db(scenario)
    gen = export_service.export_face_tracking_csv(
        db, date_from=date_from, date_to=date_to, scenario=sc, participant_id=participant_id
    )
    return StreamingResponse(
        gen,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="face-tracking.csv"'},
    )


@router.get("/full.json")
async def export_full_json_route(
    db: DbSession,
    _user: DashboardUser,
):
    data = await export_service.export_full_json(db)
    return JSONResponse(content=data)
