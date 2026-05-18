import uuid
from datetime import datetime

from sqlalchemy import func, not_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.participant import Participant
from app.models.enums import ScenarioEnum
from app.models.resposta import Resposta
from app.models.session import Session

_respostes_per_session = (
    select(Resposta.session_id, func.count(Resposta.id).label("n_respostes"))
    .group_by(Resposta.session_id)
    .subquery()
)

_PENDING_PROFILE_VALUES = ("", "na", "web_pending", "pendent")


def _pending_text_field(column):
    return or_(column.is_(None), column.in_(_PENDING_PROFILE_VALUES))


def _pending_registration_filter():
    return or_(
        Participant.edat.is_(None),
        _pending_text_field(Participant.genere),
        _pending_text_field(Participant.pais),
        _pending_text_field(Participant.ciutat),
        _pending_text_field(Participant.ambit),
        _pending_text_field(Participant.estudis),
        _pending_text_field(Participant.exp_vr),
        _pending_text_field(Participant.ma_dominant),
        _pending_text_field(Participant.correccio_visual),
        _pending_text_field(Participant.mareig_vr),
    )


def _apply_registration_status_filter(stmt, registration_status: str | None):
    if registration_status is None:
        return stmt

    pending_filter = _pending_registration_filter()
    stmt = stmt.join(Participant, Session.participant_id == Participant.id)
    if registration_status == "pending":
        return stmt.where(pending_filter)
    if registration_status == "completed":
        return stmt.where(not_(pending_filter))
    return stmt


async def get_by_id(db: AsyncSession, session_id: uuid.UUID) -> Session | None:
    r = await db.execute(select(Session).where(Session.id == session_id))
    return r.scalar_one_or_none()


async def count_respostes(db: AsyncSession, session_id: uuid.UUID) -> int:
    r = await db.execute(select(func.count()).select_from(Resposta).where(Resposta.session_id == session_id))
    return int(r.scalar_one())


async def create(db: AsyncSession, *, data: dict) -> Session:
    s = Session(**data)
    db.add(s)
    await db.flush()
    return s


async def load_with_respostes(db: AsyncSession, session_id: uuid.UUID) -> Session | None:
    r = await db.execute(
        select(Session).where(Session.id == session_id).options(selectinload(Session.respostes))
    )
    return r.scalar_one_or_none()


async def count_filtered(
    db: AsyncSession,
    *,
    participant_id: uuid.UUID | None,
    date_from: datetime | None,
    date_to: datetime | None,
    scenario: ScenarioEnum | None,
    registration_status: str | None,
) -> int:
    q = select(func.count()).select_from(Session)
    q = _apply_registration_status_filter(q, registration_status)
    if participant_id is not None:
        q = q.where(Session.participant_id == participant_id)
    if date_from is not None:
        q = q.where(Session.inici_a >= date_from)
    if date_to is not None:
        q = q.where(Session.inici_a <= date_to)
    if scenario is not None:
        q = q.where(Session.escenari == scenario)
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
    registration_status: str | None,
) -> list[tuple[Session, int]]:
    stmt = (
        select(Session, func.coalesce(_respostes_per_session.c.n_respostes, 0).label("n_respostes"))
        .outerjoin(_respostes_per_session, Session.id == _respostes_per_session.c.session_id)
        .order_by(Session.inici_a.desc())
    )
    stmt = _apply_registration_status_filter(stmt, registration_status)
    if participant_id is not None:
        stmt = stmt.where(Session.participant_id == participant_id)
    if date_from is not None:
        stmt = stmt.where(Session.inici_a >= date_from)
    if date_to is not None:
        stmt = stmt.where(Session.inici_a <= date_to)
    if scenario is not None:
        stmt = stmt.where(Session.escenari == scenario)
    stmt = stmt.offset(skip).limit(limit)
    r = await db.execute(stmt)
    return [(row[0], int(row[1])) for row in r.all()]
