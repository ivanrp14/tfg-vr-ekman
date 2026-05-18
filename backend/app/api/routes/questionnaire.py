from uuid import UUID

from fastapi import APIRouter, Query, Request

from app.api.deps import DashboardUser, DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.questionnaire import (
    ActiveQuestionnaireOut,
    QuestionnaireDefinitionCreate,
    QuestionnaireDefinitionListOut,
    QuestionnaireDefinitionOut,
    QuestionnaireDefinitionUpdate,
)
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


@router.get("/questionnaires/active", response_model=ActiveQuestionnaireOut)
@limiter.limit("120/minute")
async def get_active_questionnaire_route(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    scenario: str = Query(..., min_length=1, max_length=50),
    mode: str = Query(..., min_length=1, max_length=50),
):
    _ = request
    return await questionnaire_service.get_active_questionnaire(db, scenario=scenario, mode=mode)


@router.get("/questionnaires/aggregate")
async def questionnaires_aggregate(
    db: DbSession,
    _user: DashboardUser,
):
    return await questionnaire_service.aggregate_questionnaires(db)


@router.get("/questionnaires", response_model=QuestionnaireDefinitionListOut)
async def list_questionnaire_definitions_route(
    db: DbSession,
    _user: DashboardUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    scenario: str | None = Query(None, min_length=1, max_length=50),
    mode: str | None = Query(None, min_length=1, max_length=50),
):
    return await questionnaire_service.list_questionnaire_definitions(
        db,
        skip=skip,
        limit=limit,
        scenario=scenario,
        mode=mode,
    )


@router.post("/questionnaires", response_model=QuestionnaireDefinitionOut)
async def create_questionnaire_definition_route(
    db: DbSession,
    _user: DashboardUser,
    body: QuestionnaireDefinitionCreate,
):
    return await questionnaire_service.create_questionnaire_definition(db, body)


@router.put("/questionnaires/{definition_id}", response_model=QuestionnaireDefinitionOut)
async def update_questionnaire_definition_route(
    db: DbSession,
    _user: DashboardUser,
    definition_id: UUID,
    body: QuestionnaireDefinitionUpdate,
):
    return await questionnaire_service.update_questionnaire_definition(db, definition_id, body)


@router.post("/questionnaires/{definition_id}/activate", response_model=QuestionnaireDefinitionOut)
async def activate_questionnaire_definition_route(
    db: DbSession,
    _user: DashboardUser,
    definition_id: UUID,
):
    return await questionnaire_service.activate_questionnaire_definition(db, definition_id)
