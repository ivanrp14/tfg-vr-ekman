from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import ScenarioEnum
from app.models.scenario_settings import ScenarioSettings


async def get_by_scenario(db: AsyncSession, scenario: ScenarioEnum) -> ScenarioSettings | None:
    result = await db.execute(select(ScenarioSettings).where(ScenarioSettings.scenario == scenario))
    return result.scalar_one_or_none()


async def list_all(db: AsyncSession) -> list[ScenarioSettings]:
    result = await db.execute(select(ScenarioSettings))
    return list(result.scalars().all())


async def upsert(db: AsyncSession, scenario: ScenarioEnum, max_repeated_images: int) -> ScenarioSettings:
    row = await get_by_scenario(db, scenario)
    if row is None:
        row = ScenarioSettings(scenario=scenario, max_repeated_images=max_repeated_images)
        db.add(row)
    else:
        row.max_repeated_images = max_repeated_images
    await db.flush()
    return row
