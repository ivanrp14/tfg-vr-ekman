import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.image import Image


async def list_active(db: AsyncSession) -> list[Image]:
    r = await db.execute(select(Image).where(Image.active.is_(True)).order_by(Image.code))
    return list(r.scalars().all())


async def get_by_id(db: AsyncSession, image_id: uuid.UUID) -> Image | None:
    r = await db.execute(select(Image).where(Image.id == image_id))
    return r.scalar_one_or_none()


async def get_by_code(db: AsyncSession, code: str) -> Image | None:
    r = await db.execute(select(Image).where(Image.code == code))
    return r.scalar_one_or_none()


async def create(db: AsyncSession, *, data: dict) -> Image:
    img = Image(**data)
    db.add(img)
    await db.flush()
    return img


async def count_filtered(db: AsyncSession, *, active_only: bool | None) -> int:
    q = select(func.count()).select_from(Image)
    if active_only is True:
        q = q.where(Image.active.is_(True))
    elif active_only is False:
        q = q.where(Image.active.is_(False))
    r = await db.execute(q)
    return int(r.scalar_one())


async def list_filtered(
    db: AsyncSession, *, skip: int, limit: int, active_only: bool | None
) -> list[Image]:
    q = select(Image).order_by(Image.code)
    if active_only is True:
        q = q.where(Image.active.is_(True))
    elif active_only is False:
        q = q.where(Image.active.is_(False))
    q = q.offset(skip).limit(limit)
    r = await db.execute(q)
    return list(r.scalars().all())


async def set_active(db: AsyncSession, image_id: uuid.UUID, active: bool) -> Image | None:
    img = await get_by_id(db, image_id)
    if not img:
        return None
    img.active = active
    await db.flush()
    return img


async def stats(db: AsyncSession) -> dict:
    total = int((await db.execute(select(func.count()).select_from(Image))).scalar_one())
    active = int(
        (await db.execute(select(func.count()).select_from(Image).where(Image.active.is_(True)))).scalar_one()
    )
    r = await db.execute(
        select(Image.emotion, func.count(Image.id).label("n"))
        .group_by(Image.emotion)
        .order_by(Image.emotion)
    )
    # row.emotion is an EmotionEnum; use .value so the API returns "joy" and not
    # the Python repr "EmotionEnum.joy".
    by_emotion = [
        {
            "emotion": row.emotion.value if hasattr(row.emotion, "value") else str(row.emotion),
            "count": int(row.n),
        }
        for row in r.all()
    ]
    return {"total": total, "active": active, "inactive": total - active, "by_emotion": by_emotion}
