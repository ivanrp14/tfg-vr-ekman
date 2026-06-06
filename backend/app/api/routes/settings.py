from fastapi import APIRouter, Request

from app.api.deps import DashboardUser, DbSession
from app.core.limiter import limiter
from app.schemas.settings import (
    ScenarioOrderSettingsOut,
    ScenarioOrderSettingsPatch,
    ScenarioSettingsItemOut,
    ScenarioSettingsPatch,
)
from app.services import settings_service

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/scenario-order", response_model=ScenarioOrderSettingsOut)
@limiter.limit("60/minute")
async def get_scenario_order_settings(request: Request, db: DbSession, _: DashboardUser):
    _ = request
    return await settings_service.get_scenario_order_settings(db)


@router.put("/scenario-order", response_model=ScenarioOrderSettingsOut)
@limiter.limit("60/minute")
async def put_scenario_order_settings(
    request: Request,
    db: DbSession,
    _: DashboardUser,
    body: ScenarioOrderSettingsPatch,
):
    _ = request
    return await settings_service.update_scenario_order_settings(
        db, body.scenario_order_mode, body.scenario_order_fixed_header
    )


@router.get("/scenario-settings", response_model=list[ScenarioSettingsItemOut])
@limiter.limit("60/minute")
async def list_scenario_settings(request: Request, db: DbSession, _: DashboardUser):
    _ = request
    return await settings_service.list_scenario_settings(db)


@router.put("/scenario-settings/{escenari}", response_model=ScenarioSettingsItemOut)
@limiter.limit("60/minute")
async def put_scenario_setting(
    request: Request,
    db: DbSession,
    _: DashboardUser,
    escenari: str,
    body: ScenarioSettingsPatch,
):
    _ = request
    return await settings_service.update_scenario_setting(db, escenari, body.max_imatges_repetides)
