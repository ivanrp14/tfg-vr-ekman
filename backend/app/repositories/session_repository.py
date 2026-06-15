import uuid
from datetime import datetime

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.enums import ScenarioEnum
from app.models.response import Response
from app.models.session import Session

_responses_per_session = (
    select(Response.session_id, func.count(Response.id).label("n_responses"))
    .group_by(Response.session_id)
    .subquery()
)

async def get_by_id(db: AsyncSession, session_id: uuid.UUID) -> Session | None:
    r = await db.execute(select(Session).where(Session.id == session_id))
    return r.scalar_one_or_none()


async def get_by_participant(db: AsyncSession, participant_id: uuid.UUID) -> Session | None:
    r = await db.execute(
        select(Session)
        .where(Session.participant_id == participant_id)
        .order_by(Session.started_at.desc())
        .limit(1)
    )
    return r.scalar_one_or_none()


async def count_responses(db: AsyncSession, session_id: uuid.UUID) -> int:
    r = await db.execute(select(func.count()).select_from(Response).where(Response.session_id == session_id))
    return int(r.scalar_one())


async def clear_responses(db: AsyncSession, session_id: uuid.UUID) -> None:
    await db.execute(delete(Response).where(Response.session_id == session_id))
    await db.flush()


async def clear_session_data(db: AsyncSession, session_id: uuid.UUID) -> None:
    from app.models.form_response import FormResponse

    await clear_responses(db, session_id)
    await db.execute(delete(FormResponse).where(FormResponse.session_id == session_id))
    await db.flush()


async def create(db: AsyncSession, *, data: dict) -> Session:
    s = Session(**data)
    db.add(s)
    await db.flush()
    return s


async def upsert_for_participant(db: AsyncSession, *, participant_id: uuid.UUID, data: dict) -> Session:
    existing = await get_by_participant(db, participant_id)
    if not existing:
        return await create(db, data={**data, "participant_id": participant_id})

    await clear_session_data(db, existing.id)
    for key, value in data.items():
        if key != "participant_id":
            setattr(existing, key, value)
    await db.flush()
    return existing


async def load_with_responses(db: AsyncSession, session_id: uuid.UUID) -> Session | None:
    r = await db.execute(
        select(Session).where(Session.id == session_id).options(selectinload(Session.responses))
    )
    return r.scalar_one_or_none()


async def count_filtered(
    db: AsyncSession,
    *,
    participant_id: uuid.UUID | None,
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: ScenarioEnum | None,
) -> int:
    q = select(func.count()).select_from(Session)
    if participant_id is not None:
        q = q.where(Session.participant_id == participant_id)
    if date_from is not None:
        q = q.where(Session.started_at >= date_from)
    if date_to is not None:
        q = q.where(Session.started_at <= date_to)
    if scenario is not None:
        q = q.where(Session.scenario == scenario)
    r = await db.execute(q)
    return int(r.scalar_one())


async def list_filtered(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    participant_id: uuid.UUID | None,
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: ScenarioEnum | None,
) -> list[tuple[Session, int]]:
    stmt = (
        select(Session, func.coalesce(_responses_per_session.c.n_responses, 0).label("n_responses"))
        .outerjoin(_responses_per_session, Session.id == _responses_per_session.c.session_id)
        .order_by(Session.started_at.desc())
    )
    if participant_id is not None:
        stmt = stmt.where(Session.participant_id == participant_id)
    if date_from is not None:
        stmt = stmt.where(Session.started_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(Session.started_at <= date_to)
    if scenario is not None:
        stmt = stmt.where(Session.scenario == scenario)
    stmt = stmt.offset(skip).limit(limit)
    r = await db.execute(stmt)
    return [(row[0], int(row[1])) for row in r.all()]
