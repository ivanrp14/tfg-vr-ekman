from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Query, Request

from app.api.deps import DashboardUser, DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.participant import (
    ParticipantCreate,
    ParticipantListResponse,
    ParticipantOut,
    ParticipantUpdate,
    ParticipantWebCreate,
    ParticipantWebCreateOut,
)
from app.schemas.session import SessionOut
from app.services import participant_service

router = APIRouter(prefix="/participants", tags=["participants"])


@router.post("", response_model=ParticipantOut)
@limiter.limit("120/minute")
async def create_participant(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    body: ParticipantCreate,
):
    _ = request
    return await participant_service.create_participant(db, body)


@router.post("/web", response_model=ParticipantWebCreateOut)
async def create_web_participant(
    db: DbSession,
    _user: DashboardUser,
    body: ParticipantWebCreate,
):
    return await participant_service.create_web_participant(db, body)


@router.get("", response_model=ParticipantListResponse)
async def list_participants(
    db: DbSession,
    _user: DashboardUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    code: str | None = Query(None, max_length=50),
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
):
    return await participant_service.list_participants(
        db, skip=skip, limit=limit, code=code, date_from=date_from, date_to=date_to
    )


@router.get("/by-code/{code}", response_model=ParticipantOut)
async def get_participant_by_code(
    db: DbSession,
    _user: DashboardUser,
    code: str,
):
    return await participant_service.get_participant_by_code(db, code)


@router.get("/{participant_id}", response_model=ParticipantOut)
async def get_participant(
    db: DbSession,
    _user: DashboardUser,
    participant_id: UUID,
):
    return await participant_service.get_participant(db, participant_id)


@router.patch("/{participant_id}", response_model=ParticipantOut)
async def update_participant(
    db: DbSession,
    _user: DashboardUser,
    participant_id: UUID,
    body: ParticipantUpdate,
):
    return await participant_service.update_participant(db, participant_id, body)


@router.get("/{participant_id}/sessions", response_model=list[SessionOut])
async def list_participant_sessions(
    db: DbSession,
    _user: DashboardUser,
    participant_id: UUID,
):
    return await participant_service.list_participant_sessions(db, participant_id)
