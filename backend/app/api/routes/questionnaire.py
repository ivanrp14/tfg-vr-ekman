from uuid import UUID

from fastapi import APIRouter, Request

from app.api.deps import DashboardUser, DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.session import QuestionnaireIn, QuestionnaireOut
from app.services import questionnaire_service

router = APIRouter(tags=["questionnaire"])


@router.post("/sessions/{session_id}/questionnaire", response_model=QuestionnaireOut)
@limiter.limit("30/minute")
async def post_questionnaire(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    session_id: UUID,
    body: QuestionnaireIn,
):
    _ = request
    return await questionnaire_service.save_questionnaire(db, session_id, body)


@router.get("/sessions/{session_id}/questionnaire", response_model=QuestionnaireOut)
async def get_questionnaire_route(
    db: DbSession,
    _user: DashboardUser,
    session_id: UUID,
):
    return await questionnaire_service.get_questionnaire(db, session_id)


@router.get("/questionnaires/aggregate")
async def questionnaires_aggregate(
    db: DbSession,
    _user: DashboardUser,
):
    return await questionnaire_service.aggregate_questionnaires(db)
