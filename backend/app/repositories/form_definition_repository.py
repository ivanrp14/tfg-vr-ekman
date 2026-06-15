import uuid

from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.form_definition import FormDefinition, FormField, FormOption


def _with_children():
    return selectinload(FormDefinition.fields).selectinload(FormField.options)


async def list_definitions(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    name: str | None = None,
) -> tuple[int, list[FormDefinition]]:
    filters = []
    if name:
        filters.append(FormDefinition.name == name)

    total_result = await db.execute(select(func.count()).select_from(FormDefinition).where(*filters))
    total = int(total_result.scalar_one())

    result = await db.execute(
        select(FormDefinition)
        .options(_with_children())
        .where(*filters)
        .order_by(
            FormDefinition.is_active.desc(),
            FormDefinition.updated_at.desc(),
            FormDefinition.created_at.desc(),
        )
        .offset(skip)
        .limit(limit)
    )
    return total, list(result.scalars().unique().all())


async def get_definition(db: AsyncSession, definition_id: uuid.UUID) -> FormDefinition | None:
    result = await db.execute(
        select(FormDefinition)
        .options(_with_children())
        .where(FormDefinition.id == definition_id)
        .execution_options(populate_existing=True)
    )
    return result.scalars().unique().one_or_none()


async def get_by_identity(
    db: AsyncSession,
    *,
    name: str,
    version: str,
    lang: str,
) -> FormDefinition | None:
    result = await db.execute(
        select(FormDefinition)
        .options(_with_children())
        .where(
            FormDefinition.name == name,
            FormDefinition.version == version,
            FormDefinition.lang == lang,
        )
        .execution_options(populate_existing=True)
    )
    return result.scalars().unique().one_or_none()


async def get_active_by_name(
    db: AsyncSession,
    *,
    name: str,
    lang: str | None = None,
) -> FormDefinition | None:
    filters = [FormDefinition.name == name, FormDefinition.is_active.is_(True)]
    if lang:
        filters.append(FormDefinition.lang == lang)
    result = await db.execute(
        select(FormDefinition)
        .options(_with_children())
        .where(*filters)
        .order_by(FormDefinition.updated_at.desc())
        .limit(1)
        .execution_options(populate_existing=True)
    )
    return result.scalars().unique().one_or_none()


async def list_active_by_moment(
    db: AsyncSession,
    *,
    moment: str,
    lang: str | None = None,
) -> list[FormDefinition]:
    filters = [FormDefinition.moment == moment, FormDefinition.is_active.is_(True)]
    if lang:
        filters.append(FormDefinition.lang == lang)
    result = await db.execute(
        select(FormDefinition)
        .options(_with_children())
        .where(*filters)
        .order_by(FormDefinition.name.asc(), FormDefinition.version.asc(), FormDefinition.updated_at.desc())
        .execution_options(populate_existing=True)
    )
    return list(result.scalars().unique().all())


async def deactivate_name(
    db: AsyncSession,
    *,
    name: str,
    lang: str,
    except_id: uuid.UUID | None = None,
) -> None:
    stmt = (
        update(FormDefinition)
        .where(
            FormDefinition.name == name,
            FormDefinition.lang == lang,
            FormDefinition.is_active.is_(True),
        )
        .values(is_active=False, updated_at=func.now())
    )
    if except_id is not None:
        stmt = stmt.where(FormDefinition.id != except_id)
    await db.execute(stmt)


async def delete_fields(db: AsyncSession, definition_id: uuid.UUID) -> None:
    await db.execute(delete(FormField).where(FormField.form_id == definition_id))


async def add_fields(
    db: AsyncSession,
    definition_id: uuid.UUID,
    fields: list[FormField],
) -> None:
    for field in fields:
        field.form_id = definition_id
        db.add(field)
    await db.flush()


def make_field_tree(
    *,
    field: str,
    label: str,
    field_type: str,
    order: int,
    required: bool,
    options: list[dict],
    config: dict | None = None,
) -> FormField:
    return FormField(
        field=field,
        label=label,
        field_type=field_type,
        order=order,
        required=required,
        config=config,
        options=[
            FormOption(
                label=option["label"],
                value=option["value"],
                order=option["order"],
            )
            for option in options
        ],
    )
