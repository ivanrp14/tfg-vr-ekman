from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.models.enums import ScenarioEnum
from app.repositories import app_settings_repository, scenario_settings_repository
from app.schemas.settings import (
    ScenarioOrderSettingsOut,
    ScenarioSettingsItemOut,
)
from app.services.scenario_order_service import VALID_HEADERS

_VR_SCENARIOS = (ScenarioEnum.museum, ScenarioEnum.tension, ScenarioEnum.relaxed)


async def get_scenario_order_settings(db: AsyncSession) -> ScenarioOrderSettingsOut:
    row = await app_settings_repository.get(db)
    return ScenarioOrderSettingsOut(
        scenario_order_mode=row.scenario_order_mode,  # type: ignore[arg-type]
        scenario_order_fixed_header=row.scenario_order_fixed_header,
        valid_headers=list(VALID_HEADERS),
    )


async def update_scenario_order_settings(
    db: AsyncSession,
    mode: str,
    fixed_header: str | None,
) -> ScenarioOrderSettingsOut:
    row = await app_settings_repository.update(db, mode, fixed_header)
    return ScenarioOrderSettingsOut(
        scenario_order_mode=row.scenario_order_mode,  # type: ignore[arg-type]
        scenario_order_fixed_header=row.scenario_order_fixed_header,
        valid_headers=list(VALID_HEADERS),
    )


async def list_scenario_settings(db: AsyncSession) -> list[ScenarioSettingsItemOut]:
    rows = await scenario_settings_repository.list_all(db)
    return [ScenarioSettingsItemOut(scenario=r.scenario.value, max_repeated_images=r.max_repeated_images) for r in rows]


async def update_scenario_setting(
    db: AsyncSession,
    scenario_slug: str,
    max_repeated_images: int,
) -> ScenarioSettingsItemOut:
    try:
        scenario_enum = ScenarioEnum(scenario_slug)
    except ValueError:
        raise AppError("INVALID_SCENARIO", f"Unknown scenario: {scenario_slug}", status_code=400)

    if scenario_enum == ScenarioEnum.ui:
        raise AppError("UI_SCENARIO_READONLY", "The ui scenario cannot have repeated images", status_code=400)

    if scenario_enum not in _VR_SCENARIOS:
        raise AppError("INVALID_SCENARIO", f"Scenario {scenario_slug} is not configurable", status_code=400)

    row = await scenario_settings_repository.upsert(db, scenario_enum, max_repeated_images)
    return ScenarioSettingsItemOut(scenario=row.scenario.value, max_repeated_images=row.max_repeated_images)
