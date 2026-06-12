from uuid import UUID

from fastapi import APIRouter, Request

from app.api.deps import DashboardUser, DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.session import FormResponseIn, FormResponseOut
from app.services import form_response_service

router = APIRouter(tags=["form-responses"])


@router.post("/sessions/{session_id}/form-response", response_model=FormResponseOut)
@limiter.limit("30/minute")
async def post_form_response(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    session_id: UUID,
    body: FormResponseIn,
):
    _ = request
    return await form_response_service.save_form_response(db, session_id, body)


@router.get("/sessions/{session_id}/form-response", response_model=FormResponseOut)
async def get_form_response_route(
    db: DbSession,
    _user: DashboardUser,
    session_id: UUID,
):
    return await form_response_service.get_form_response(db, session_id)


@router.get("/forms/aggregate")
async def forms_aggregate(
    db: DbSession,
    _user: DashboardUser,
):
    return await form_response_service.aggregate_form_responses(db)
