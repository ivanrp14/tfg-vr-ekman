import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.form_response import FormResponse


async def get_by_session(db: AsyncSession, session_id: uuid.UUID) -> FormResponse | None:
    """Return the most recent form response for a session (a session may have several)."""
    r = await db.execute(
        select(FormResponse)
        .where(FormResponse.session_id == session_id)
        .order_by(FormResponse.creat_a.desc())
        .limit(1)
    )
    return r.scalars().first()


async def list_by_session(db: AsyncSession, session_id: uuid.UUID) -> list[FormResponse]:
    r = await db.execute(
        select(FormResponse)
        .where(FormResponse.session_id == session_id)
        .order_by(FormResponse.creat_a.asc())
    )
    return list(r.scalars().all())


async def get_latest_for_participant(
    db: AsyncSession,
    participant_id: uuid.UUID,
    *,
    exclude_session_id: uuid.UUID | None = None,
) -> FormResponse | None:
    from app.models.session import Session

    stmt = (
        select(FormResponse)
        .join(Session, Session.id == FormResponse.session_id)
        .where(Session.participant_id == participant_id)
        .order_by(FormResponse.creat_a.desc())
    )
    if exclude_session_id is not None:
        stmt = stmt.where(FormResponse.session_id != exclude_session_id)
    r = await db.execute(stmt.limit(1))
    return r.scalar_one_or_none()


async def create(db: AsyncSession, *, session_id: uuid.UUID, respostes_json: dict) -> FormResponse:
    q = FormResponse(session_id=session_id, respostes_json=respostes_json)
    db.add(q)
    await db.flush()
    return q


async def count_all(db: AsyncSession) -> int:
    r = await db.execute(select(func.count()).select_from(FormResponse))
    return int(r.scalar_one())


async def list_all(db: AsyncSession, *, skip: int, limit: int) -> list[FormResponse]:
    r = await db.execute(
        select(FormResponse).order_by(FormResponse.creat_a.desc()).offset(skip).limit(limit)
    )
    return list(r.scalars().all())
