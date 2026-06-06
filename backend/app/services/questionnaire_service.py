from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.models.questionnaire_definition import QuestionnaireDefinition
from app.repositories import questionari_repository, questionnaire_definition_repository, session_repository
from app.schemas.questionnaire import (
    ActiveQuestionnaireOut,
    QuestionnaireDefinitionCreate,
    QuestionnaireDefinitionBase,
    QuestionnaireDefinitionListOut,
    QuestionnaireDefinitionOut,
    QuestionnaireDefinitionUpdate,
    active_questionnaire_from_model,
    questionnaire_definition_from_model,
)
from app.schemas.session import QuestionnaireIn, QuestionnaireOut


def _mode_for_session_scenario(scenario: str) -> str:
    return "ui" if scenario == "ui" else "vr"


async def save_questionnaire(db: AsyncSession, session_id: UUID, body: QuestionnaireIn) -> QuestionnaireOut:
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    existing = await questionari_repository.get_by_session(db, session_id)
    if existing:
        raise AppError(
            "QUESTIONNAIRE_EXISTS",
            "Questionnaire already submitted for this session",
            status_code=409,
        )

    responses = dict(body.responses)
    if "_questionnaire" not in responses and "_form" not in responses:
        definition = await questionnaire_definition_repository.get_active(
            db,
            scenario=sess.escenari.value,
            mode=_mode_for_session_scenario(sess.escenari.value),
        )
        if definition:
            responses["_questionnaire"] = {
                "definition_id": str(definition.id),
                "questionnaire_id": definition.questionnaire_id,
                "title": definition.title,
                "version": definition.version,
                "scenario": definition.scenario,
                "mode": definition.mode,
            }

    q = await questionari_repository.create(db, session_id=session_id, respostes_json=responses)
    return QuestionnaireOut.from_orm(q)


def _normalize_scope(value: str) -> str:
    return value.strip().lower()


def _question_tree_from_payload(question):
    return questionnaire_definition_repository.make_question_tree(
        question_id=question.id,
        field=question.field,
        title=question.title,
        ordre=question.ordre,
        options=[
            {
                "label": option.label,
                "value": option.value,
                "numeric_value": option.numeric_value,
                "ordre": option.ordre,
            }
            for option in question.options
        ],
    )


async def _persist_questions(
    db: AsyncSession,
    definition_id: UUID,
    body: QuestionnaireDefinitionBase,
) -> None:
    await questionnaire_definition_repository.delete_questions(db, definition_id)
    await db.flush()
    await questionnaire_definition_repository.add_questions(
        db,
        definition_id,
        [_question_tree_from_payload(question) for question in body.questions],
    )


def _conflict_error(exc: IntegrityError) -> AppError:
    return AppError(
        "QUESTIONNAIRE_DEFINITION_CONFLICT",
        "Questionnaire id/version/scope or question ordering already exists",
        status_code=409,
        details={"db_error": str(exc.orig)},
    )


async def list_questionnaire_definitions(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    scenario: str | None = None,
    mode: str | None = None,
) -> QuestionnaireDefinitionListOut:
    total, items = await questionnaire_definition_repository.list_definitions(
        db,
        skip=skip,
        limit=limit,
        scenario=_normalize_scope(scenario) if scenario else None,
        mode=_normalize_scope(mode) if mode else None,
    )
    return QuestionnaireDefinitionListOut(
        total=total,
        skip=skip,
        limit=limit,
        items=[questionnaire_definition_from_model(item) for item in items],
    )


async def create_questionnaire_definition(
    db: AsyncSession,
    body: QuestionnaireDefinitionCreate,
) -> QuestionnaireDefinitionOut:
    if body.is_active:
        await questionnaire_definition_repository.deactivate_scope(
            db,
            scenario=body.scenario,
            mode=body.mode,
        )

    definition = QuestionnaireDefinition(
        questionnaire_id=body.questionnaire_id,
        title=body.title,
        version=body.version,
        scenario=body.scenario,
        mode=body.mode,
        is_active=body.is_active,
    )
    db.add(definition)

    try:
        await db.flush()
        await questionnaire_definition_repository.add_questions(
            db,
            definition.id,
            [_question_tree_from_payload(question) for question in body.questions],
        )
    except IntegrityError as exc:
        raise _conflict_error(exc) from exc

    created = await questionnaire_definition_repository.get_definition(db, definition.id)
    if not created:
        raise AppError(
            "QUESTIONNAIRE_DEFINITION_NOT_FOUND",
            "Questionnaire not found after create",
            status_code=500,
        )
    return questionnaire_definition_from_model(created)


async def update_questionnaire_definition(
    db: AsyncSession,
    definition_id: UUID,
    body: QuestionnaireDefinitionUpdate,
) -> QuestionnaireDefinitionOut:
    definition = await questionnaire_definition_repository.get_definition(db, definition_id)
    if not definition:
        raise AppError("QUESTIONNAIRE_DEFINITION_NOT_FOUND", "Questionnaire not found", status_code=404)

    if body.is_active:
        await questionnaire_definition_repository.deactivate_scope(
            db,
            scenario=body.scenario,
            mode=body.mode,
            except_id=definition_id,
        )

    definition.questionnaire_id = body.questionnaire_id
    definition.title = body.title
    definition.version = body.version
    definition.scenario = body.scenario
    definition.mode = body.mode
    definition.is_active = body.is_active

    try:
        await _persist_questions(db, definition_id, body)
        await db.flush()
    except IntegrityError as exc:
        raise _conflict_error(exc) from exc

    updated = await questionnaire_definition_repository.get_definition(db, definition_id)
    if not updated:
        raise AppError(
            "QUESTIONNAIRE_DEFINITION_NOT_FOUND",
            "Questionnaire not found after update",
            status_code=500,
        )
    return questionnaire_definition_from_model(updated)


async def activate_questionnaire_definition(
    db: AsyncSession,
    definition_id: UUID,
) -> QuestionnaireDefinitionOut:
    definition = await questionnaire_definition_repository.get_definition(db, definition_id)
    if not definition:
        raise AppError("QUESTIONNAIRE_DEFINITION_NOT_FOUND", "Questionnaire not found", status_code=404)

    await questionnaire_definition_repository.deactivate_scope(
        db,
        scenario=definition.scenario,
        mode=definition.mode,
        except_id=definition.id,
    )
    definition.is_active = True
    await db.flush()

    activated = await questionnaire_definition_repository.get_definition(db, definition_id)
    if not activated:
        raise AppError(
            "QUESTIONNAIRE_DEFINITION_NOT_FOUND",
            "Questionnaire not found after activation",
            status_code=500,
        )
    return questionnaire_definition_from_model(activated)


async def get_active_questionnaire(
    db: AsyncSession,
    *,
    scenario: str,
    mode: str,
) -> ActiveQuestionnaireOut:
    questionnaire = await questionnaire_definition_repository.get_active(
        db,
        scenario=_normalize_scope(scenario),
        mode=_normalize_scope(mode),
    )
    if not questionnaire:
        raise AppError(
            "ACTIVE_QUESTIONNAIRE_NOT_FOUND",
            "No active questionnaire for this scenario and mode",
            status_code=404,
        )
    return active_questionnaire_from_model(questionnaire)


async def get_questionnaire(db: AsyncSession, session_id: UUID) -> QuestionnaireOut:
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    q = await questionari_repository.get_by_session(db, session_id)
    if q:
        return QuestionnaireOut.from_orm(q)

    inherited = await questionari_repository.get_latest_for_participant(
        db,
        sess.participant_id,
        exclude_session_id=session_id,
    )
    if inherited:
        return QuestionnaireOut.from_orm(
            inherited,
            inherited_from_session_id=inherited.session_id,
        )

    raise AppError("QUESTIONNAIRE_NOT_FOUND", "No questionnaire for this session", status_code=404)


async def aggregate_questionnaires(db: AsyncSession) -> dict:
    n = await questionari_repository.count_all(db)
    return {
        "total_questionnaires": n,
        "meta": {
            "note": "Estadístiques extensibles; afegir més camps JSON al TFG segons disseny.",
        },
    }
