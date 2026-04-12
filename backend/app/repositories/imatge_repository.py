import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.imatge import Imatge


async def list_actives(db: AsyncSession) -> list[Imatge]:
    r = await db.execute(select(Imatge).where(Imatge.activa.is_(True)).order_by(Imatge.codi))
    return list(r.scalars().all())


async def get_by_id(db: AsyncSession, imatge_id: uuid.UUID) -> Imatge | None:
    r = await db.execute(select(Imatge).where(Imatge.id == imatge_id))
    return r.scalar_one_or_none()


async def get_by_codi(db: AsyncSession, codi: str) -> Imatge | None:
    r = await db.execute(select(Imatge).where(Imatge.codi == codi))
    return r.scalar_one_or_none()


async def create(db: AsyncSession, *, data: dict) -> Imatge:
    img = Imatge(**data)
    db.add(img)
    await db.flush()
    return img


async def count_filtered(db: AsyncSession, *, active_only: bool | None) -> int:
    q = select(func.count()).select_from(Imatge)
    if active_only is True:
        q = q.where(Imatge.activa.is_(True))
    elif active_only is False:
        q = q.where(Imatge.activa.is_(False))
    r = await db.execute(q)
    return int(r.scalar_one())


async def list_filtered(
    db: AsyncSession, *, skip: int, limit: int, active_only: bool | None
) -> list[Imatge]:
    q = select(Imatge).order_by(Imatge.codi)
    if active_only is True:
        q = q.where(Imatge.activa.is_(True))
    elif active_only is False:
        q = q.where(Imatge.activa.is_(False))
    q = q.offset(skip).limit(limit)
    r = await db.execute(q)
    return list(r.scalars().all())


async def set_active(db: AsyncSession, imatge_id: uuid.UUID, active: bool) -> Imatge | None:
    img = await get_by_id(db, imatge_id)
    if not img:
        return None
    img.activa = active
    await db.flush()
    return img


async def stats(db: AsyncSession) -> dict:
    total = int((await db.execute(select(func.count()).select_from(Imatge))).scalar_one())
    active = int(
        (await db.execute(select(func.count()).select_from(Imatge).where(Imatge.activa.is_(True)))).scalar_one()
    )
    r = await db.execute(
        select(Imatge.emocio, func.count(Imatge.id).label("n"))
        .group_by(Imatge.emocio)
        .order_by(Imatge.emocio)
    )
    by_emotion = [{"emotion": str(row.emocio), "count": int(row.n)} for row in r.all()]
    return {"total": total, "active": active, "inactive": total - active, "by_emotion": by_emotion}
