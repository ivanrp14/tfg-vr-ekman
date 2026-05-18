from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Query, Request

from app.api.deps import DashboardUser, DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.session import (
    SessionCreate,
    SessionCreateResponse,
    SessionDetailOut,
    SessionListResponse,
    SessionStatusPatch,
)
from app.services import session_service

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.post("", response_model=SessionCreateResponse)
@limiter.limit("60/minute")
async def create_session_route(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    body: SessionCreate,
):
    _ = request
    return await session_service.create_session(db, body)


@router.get("", response_model=SessionListResponse)
async def list_sessions_route(
    db: DbSession,
    _user: DashboardUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    participant_id: UUID | None = Query(None),
    scenario: str | None = Query(None),
    registration_status: str | None = Query(
        None,
        description="pending/completed. Filters by participant registration data, not by session status.",
    ),
):
    return await session_service.list_sessions(
        db,
        skip=skip,
        limit=limit,
        date_from=date_from,
        date_to=date_to,
        participant_id=participant_id,
        scenario=scenario,
        registration_status=registration_status,
    )


@router.get("/{session_id}", response_model=SessionDetailOut)
async def get_session_route(
    db: DbSession,
    _user: DashboardUser,
    session_id: UUID,
):
    return await session_service.get_session(db, session_id)


@router.patch("/{session_id}/status")
@limiter.limit("120/minute")
async def patch_session_status_route(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    session_id: UUID,
    body: SessionStatusPatch,
):
    _ = request
    s = await session_service.patch_session_status(db, session_id, body)
    from app.utils.scenario import scenario_to_api_slug
    from app.utils.session_status import status_to_api

    return {
        "id": str(s.id),
        "status": status_to_api(s.estat),
        "scenario": scenario_to_api_slug(s.escenari),
        "fi_a": s.fi_a,
    }
