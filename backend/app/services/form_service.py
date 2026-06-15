from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.models.form_definition import FormDefinition
from app.repositories import form_definition_repository
from app.schemas.form import (
    ActiveFormOut,
    FormDefinitionBase,
    FormDefinitionCreate,
    FormDefinitionListOut,
    FormDefinitionOut,
    FormDefinitionUpdate,
    active_form_from_model,
    form_definition_from_model,
)


def _normalize_name(value: str) -> str:
    return value.strip().lower()


def _field_tree_from_payload(field):
    return form_definition_repository.make_field_tree(
        field=field.field,
        label=field.label,
        field_type=field.type,
        order=field.order,
        required=field.required,
        config=field.config,
        options=[
            {
                "label": option.label,
                "value": option.value,
                "order": option.order,
            }
            for option in field.options
        ],
    )


async def _persist_fields(
    db: AsyncSession,
    definition_id: UUID,
    body: FormDefinitionBase,
) -> None:
    await form_definition_repository.delete_fields(db, definition_id)
    await db.flush()
    await form_definition_repository.add_fields(
        db,
        definition_id,
        [_field_tree_from_payload(field) for field in body.fields],
    )


def _conflict_error(exc: IntegrityError) -> AppError:
    return AppError(
        "FORM_DEFINITION_CONFLICT",
        "Form name/version or field ordering already exists",
        status_code=409,
        details={"db_error": str(exc.orig)},
    )


async def list_form_definitions(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    name: str | None = None,
) -> FormDefinitionListOut:
    total, items = await form_definition_repository.list_definitions(
        db,
        skip=skip,
        limit=limit,
        name=_normalize_name(name) if name else None,
    )
    return FormDefinitionListOut(
        total=total,
        skip=skip,
        limit=limit,
        items=[form_definition_from_model(item) for item in items],
    )


async def create_form_definition(
    db: AsyncSession,
    body: FormDefinitionCreate,
) -> FormDefinitionOut:
    if body.is_active:
        await form_definition_repository.deactivate_name(db, name=body.name, lang=body.lang)

    definition = FormDefinition(
        name=body.name,
        title=body.title,
        version=body.version,
        lang=body.lang,
        description=body.description,
        moment=body.moment,
        is_active=body.is_active,
    )
    db.add(definition)

    try:
        await db.flush()
        await form_definition_repository.add_fields(
            db,
            definition.id,
            [_field_tree_from_payload(field) for field in body.fields],
        )
    except IntegrityError as exc:
        raise _conflict_error(exc) from exc

    created = await form_definition_repository.get_definition(db, definition.id)
    if not created:
        raise AppError("FORM_DEFINITION_NOT_FOUND", "Form not found after create", status_code=500)
    return form_definition_from_model(created)


async def update_form_definition(
    db: AsyncSession,
    definition_id: UUID,
    body: FormDefinitionUpdate,
) -> FormDefinitionOut:
    definition = await form_definition_repository.get_definition(db, definition_id)
    if not definition:
        raise AppError("FORM_DEFINITION_NOT_FOUND", "Form not found", status_code=404)

    if body.is_active:
        await form_definition_repository.deactivate_name(
            db,
            name=body.name,
            lang=body.lang,
            except_id=definition_id,
        )

    definition.name = body.name
    definition.title = body.title
    definition.version = body.version
    definition.lang = body.lang
    definition.description = body.description
    definition.moment = body.moment
    definition.is_active = body.is_active

    try:
        await _persist_fields(db, definition_id, body)
        await db.flush()
    except IntegrityError as exc:
        raise _conflict_error(exc) from exc

    updated = await form_definition_repository.get_definition(db, definition_id)
    if not updated:
        raise AppError("FORM_DEFINITION_NOT_FOUND", "Form not found after update", status_code=500)
    return form_definition_from_model(updated)


async def activate_form_definition(
    db: AsyncSession,
    definition_id: UUID,
) -> FormDefinitionOut:
    definition = await form_definition_repository.get_definition(db, definition_id)
    if not definition:
        raise AppError("FORM_DEFINITION_NOT_FOUND", "Form not found", status_code=404)

    await form_definition_repository.deactivate_name(
        db,
        name=definition.name,
        lang=definition.lang,
        except_id=definition.id,
    )
    definition.is_active = True
    await db.flush()

    activated = await form_definition_repository.get_definition(db, definition_id)
    if not activated:
        raise AppError("FORM_DEFINITION_NOT_FOUND", "Form not found after activation", status_code=500)
    return form_definition_from_model(activated)


async def get_active_form_by_name(
    db: AsyncSession,
    name: str,
    lang: str | None = None,
) -> ActiveFormOut:
    clean_name = _normalize_name(name)
    if not clean_name:
        raise AppError("FORM_NAME_REQUIRED", "Form name is required", status_code=400)

    clean_lang = _normalize_name(lang) if lang else None
    form = await form_definition_repository.get_active_by_name(db, name=clean_name, lang=clean_lang)
    if not form:
        raise AppError("ACTIVE_FORM_NOT_FOUND", "No active form for this name", status_code=404)
    return active_form_from_model(form)


async def list_active_forms_by_moment(
    db: AsyncSession,
    moment: str,
    lang: str | None = None,
) -> list[ActiveFormOut]:
    clean_moment = _normalize_name(moment)
    if not clean_moment:
        raise AppError("FORM_MOMENT_REQUIRED", "Form moment is required", status_code=400)

    clean_lang = _normalize_name(lang) if lang else None
    forms = await form_definition_repository.list_active_by_moment(
        db,
        moment=clean_moment,
        lang=clean_lang,
    )
    return [active_form_from_model(form) for form in forms]
