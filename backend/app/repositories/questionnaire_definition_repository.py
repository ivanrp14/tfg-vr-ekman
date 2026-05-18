import uuid

from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.questionnaire_definition import (
    QuestionnaireDefinition,
    QuestionnaireOption,
    QuestionnaireQuestion,
)


def _with_children():
    return selectinload(QuestionnaireDefinition.questions).selectinload(QuestionnaireQuestion.options)


async def list_definitions(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    scenario: str | None = None,
    mode: str | None = None,
) -> tuple[int, list[QuestionnaireDefinition]]:
    filters = []
    if scenario:
        filters.append(QuestionnaireDefinition.scenario == scenario)
    if mode:
        filters.append(QuestionnaireDefinition.mode == mode)

    total_result = await db.execute(
        select(func.count()).select_from(QuestionnaireDefinition).where(*filters)
    )
    total = int(total_result.scalar_one())

    result = await db.execute(
        select(QuestionnaireDefinition)
        .options(_with_children())
        .where(*filters)
        .order_by(
            QuestionnaireDefinition.is_active.desc(),
            QuestionnaireDefinition.updated_at.desc(),
            QuestionnaireDefinition.created_at.desc(),
        )
        .offset(skip)
        .limit(limit)
    )
    return total, list(result.scalars().unique().all())


async def get_definition(db: AsyncSession, definition_id: uuid.UUID) -> QuestionnaireDefinition | None:
    result = await db.execute(
        select(QuestionnaireDefinition)
        .options(_with_children())
        .where(QuestionnaireDefinition.id == definition_id)
        .execution_options(populate_existing=True)
    )
    return result.scalars().unique().one_or_none()


async def get_active(
    db: AsyncSession,
    *,
    scenario: str,
    mode: str,
) -> QuestionnaireDefinition | None:
    result = await db.execute(
        select(QuestionnaireDefinition)
        .options(_with_children())
        .where(
            QuestionnaireDefinition.scenario == scenario,
            QuestionnaireDefinition.mode == mode,
            QuestionnaireDefinition.is_active.is_(True),
        )
        .execution_options(populate_existing=True)
    )
    return result.scalars().unique().one_or_none()


async def deactivate_scope(
    db: AsyncSession,
    *,
    scenario: str,
    mode: str,
    except_id: uuid.UUID | None = None,
) -> None:
    stmt = (
        update(QuestionnaireDefinition)
        .where(
            QuestionnaireDefinition.scenario == scenario,
            QuestionnaireDefinition.mode == mode,
            QuestionnaireDefinition.is_active.is_(True),
        )
        .values(is_active=False, updated_at=func.now())
    )
    if except_id is not None:
        stmt = stmt.where(QuestionnaireDefinition.id != except_id)
    await db.execute(stmt)


async def delete_questions(db: AsyncSession, definition_id: uuid.UUID) -> None:
    await db.execute(
        delete(QuestionnaireQuestion).where(
            QuestionnaireQuestion.questionnaire_id == definition_id
        )
    )


async def add_questions(
    db: AsyncSession,
    definition_id: uuid.UUID,
    questions: list[QuestionnaireQuestion],
) -> None:
    for question in questions:
        question.questionnaire_id = definition_id
        db.add(question)
    await db.flush()


def make_question_tree(
    *,
    question_id: str,
    field: str,
    title: str,
    ordre: int,
    options: list[dict],
) -> QuestionnaireQuestion:
    return QuestionnaireQuestion(
        question_id=question_id,
        field=field,
        title=title,
        ordre=ordre,
        options=[
            QuestionnaireOption(
                label=option["label"],
                value=option["value"],
                numeric_value=option["numeric_value"],
                ordre=option["ordre"],
            )
            for option in options
        ],
    )
