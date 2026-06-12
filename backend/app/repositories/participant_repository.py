import uuid
from datetime import datetime

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.participant import Participant
from app.models.session import Session


async def get_by_id(db: AsyncSession, participant_id: uuid.UUID) -> Participant | None:
    r = await db.execute(select(Participant).where(Participant.id == participant_id))
    return r.scalar_one_or_none()


async def get_by_codi(db: AsyncSession, codi: str) -> Participant | None:
    r = await db.execute(select(Participant).where(Participant.codi == codi))
    return r.scalar_one_or_none()


async def create(db: AsyncSession, *, data: dict) -> Participant:
    p = Participant(**data)
    db.add(p)
    await db.flush()
    return p


async def update(db: AsyncSession, participant: Participant, *, data: dict) -> Participant:
    for field, value in data.items():
        setattr(participant, field, value)
    await db.flush()
    return participant


async def count_filtered(
    db: AsyncSession,
    *,
    date_from: datetime | None,
    date_to: datetime | None,
    codi: str | None = None,
) -> int:
    q = select(func.count()).select_from(Participant)
    if date_from is not None:
        q = q.where(Participant.creat_a >= date_from)
    if date_to is not None:
        q = q.where(Participant.creat_a <= date_to)
    if codi is not None:
        q = q.where(Participant.codi == codi)
    r = await db.execute(q)
    return int(r.scalar_one())


async def list_filtered(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    date_from: datetime | None,
    date_to: datetime | None,
    codi: str | None = None,
) -> list[Participant]:
    q = select(Participant).order_by(Participant.creat_a.desc())
    if date_from is not None:
        q = q.where(Participant.creat_a >= date_from)
    if date_to is not None:
        q = q.where(Participant.creat_a <= date_to)
    if codi is not None:
        q = q.where(Participant.codi == codi)
    q = q.offset(skip).limit(limit)
    r = await db.execute(q)
    return list(r.scalars().all())


async def list_sessions_for_participant(
    db: AsyncSession, participant_id: uuid.UUID
) -> list[Session]:
    r = await db.execute(
        select(Session).where(Session.participant_id == participant_id).order_by(Session.inici_a.desc())
    )
    return list(r.scalars().all())


async def list_codes_by_headers(db: AsyncSession, headers: list[str]) -> list[str]:
    if not headers:
        return []

    filters = [Participant.codi.like(f"{header}-%") for header in headers]
    result = await db.execute(select(Participant.codi).where(or_(*filters)))
    return [str(codi) for codi in result.scalars().all()]


async def count_by_code_headers(db: AsyncSession, headers: list[str]) -> dict[str, int]:
    if not headers:
        return {}

    header_expr = func.substring(Participant.codi, 1, 3).label("header")
    filters = [Participant.codi.like(f"{header}-%") for header in headers]
    result = await db.execute(
        select(header_expr, func.count(Participant.id).label("count"))
        .where(or_(*filters))
        .group_by(header_expr)
    )
    return {str(row["header"]): int(row["count"]) for row in result.mappings().all()}
