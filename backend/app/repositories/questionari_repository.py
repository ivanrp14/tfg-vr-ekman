import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.questionari_previ import QuestionariPrevi


async def get_by_session(db: AsyncSession, session_id: uuid.UUID) -> QuestionariPrevi | None:
    r = await db.execute(select(QuestionariPrevi).where(QuestionariPrevi.session_id == session_id))
    return r.scalar_one_or_none()


async def get_latest_for_participant(
    db: AsyncSession,
    participant_id: uuid.UUID,
    *,
    exclude_session_id: uuid.UUID | None = None,
) -> QuestionariPrevi | None:
    from app.models.session import Session

    stmt = (
        select(QuestionariPrevi)
        .join(Session, Session.id == QuestionariPrevi.session_id)
        .where(Session.participant_id == participant_id)
        .order_by(QuestionariPrevi.creat_a.desc())
    )
    if exclude_session_id is not None:
        stmt = stmt.where(QuestionariPrevi.session_id != exclude_session_id)
    r = await db.execute(stmt.limit(1))
    return r.scalar_one_or_none()


async def create(db: AsyncSession, *, session_id: uuid.UUID, respostes_json: dict) -> QuestionariPrevi:
    q = QuestionariPrevi(session_id=session_id, respostes_json=respostes_json)
    db.add(q)
    await db.flush()
    return q


async def count_all(db: AsyncSession) -> int:
    r = await db.execute(select(func.count()).select_from(QuestionariPrevi))
    return int(r.scalar_one())


async def list_all(db: AsyncSession, *, skip: int, limit: int) -> list[QuestionariPrevi]:
    r = await db.execute(
        select(QuestionariPrevi).order_by(QuestionariPrevi.creat_a.desc()).offset(skip).limit(limit)
    )
    return list(r.scalars().all())
