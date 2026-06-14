from uuid import UUID

from fastapi import APIRouter, Query, Request

from app.api.deps import DashboardUser, DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.form import (
    ActiveFormOut,
    FormDefinitionCreate,
    FormDefinitionListOut,
    FormDefinitionOut,
    FormDefinitionTranslateIn,
    FormDefinitionTranslateOut,
    FormDefinitionUpdate,
)
from app.services import form_service, form_translation_service

router = APIRouter(prefix="/forms", tags=["forms"])


@router.get("/by-name/{name}", response_model=ActiveFormOut)
@limiter.limit("120/minute")
async def get_active_form_by_name_route(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    name: str,
    lang: str | None = Query(None, min_length=2, max_length=5),
):
    _ = request
    return await form_service.get_active_form_by_name(db, name, lang=lang)


@router.get("/by-moment/{moment}", response_model=list[ActiveFormOut])
@limiter.limit("120/minute")
async def list_active_forms_by_moment_route(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    moment: str,
    lang: str | None = Query(None, min_length=2, max_length=5),
):
    _ = request
    return await form_service.list_active_forms_by_moment(db, moment, lang=lang)


@router.get("", response_model=FormDefinitionListOut)
async def list_form_definitions_route(
    db: DbSession,
    _user: DashboardUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    name: str | None = Query(None, min_length=1, max_length=100),
):
    return await form_service.list_form_definitions(
        db,
        skip=skip,
        limit=limit,
        name=name,
    )


@router.post("", response_model=FormDefinitionOut)
async def create_form_definition_route(
    db: DbSession,
    _user: DashboardUser,
    body: FormDefinitionCreate,
):
    return await form_service.create_form_definition(db, body)


@router.post("/translate", response_model=FormDefinitionTranslateOut)
async def translate_form_definition_route(
    db: DbSession,
    _user: DashboardUser,
    body: FormDefinitionTranslateIn,
):
    return await form_translation_service.translate_and_save_form_definition(db, body)


@router.put("/{definition_id}", response_model=FormDefinitionOut)
async def update_form_definition_route(
    db: DbSession,
    _user: DashboardUser,
    definition_id: UUID,
    body: FormDefinitionUpdate,
):
    return await form_service.update_form_definition(db, definition_id, body)


@router.post("/{definition_id}/activate", response_model=FormDefinitionOut)
async def activate_form_definition_route(
    db: DbSession,
    _user: DashboardUser,
    definition_id: UUID,
):
    return await form_service.activate_form_definition(db, definition_id)
