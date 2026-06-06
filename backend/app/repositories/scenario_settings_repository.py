from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import ScenarioEnum
from app.models.scenario_settings import ScenarioSettings


async def get_by_scenario(db: AsyncSession, escenari: ScenarioEnum) -> ScenarioSettings | None:
    result = await db.execute(select(ScenarioSettings).where(ScenarioSettings.escenari == escenari))
    return result.scalar_one_or_none()


async def list_all(db: AsyncSession) -> list[ScenarioSettings]:
    result = await db.execute(select(ScenarioSettings))
    return list(result.scalars().all())


async def upsert(db: AsyncSession, escenari: ScenarioEnum, max_imatges_repetides: int) -> ScenarioSettings:
    row = await get_by_scenario(db, escenari)
    if row is None:
        row = ScenarioSettings(escenari=escenari, max_imatges_repetides=max_imatges_repetides)
        db.add(row)
    else:
        row.max_imatges_repetides = max_imatges_repetides
    await db.flush()
    return row
