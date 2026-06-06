from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.app_settings import AppSettings

_SINGLETON_ID = 1


async def get(db: AsyncSession) -> AppSettings:
    result = await db.execute(select(AppSettings).where(AppSettings.id == _SINGLETON_ID))
    row = result.scalar_one_or_none()
    if row is None:
        row = AppSettings(id=_SINGLETON_ID, scenario_order_mode="balanced")
        db.add(row)
        await db.flush()
    return row


async def update(
    db: AsyncSession,
    scenario_order_mode: str,
    scenario_order_fixed_header: str | None,
) -> AppSettings:
    row = await get(db)
    row.scenario_order_mode = scenario_order_mode
    row.scenario_order_fixed_header = scenario_order_fixed_header
    await db.flush()
    return row
