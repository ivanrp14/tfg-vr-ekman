from fastapi import APIRouter, Request

from app.api.deps import DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.scenario_order import ScenarioOrderByCodeOut, ScenarioOrderHeaderOut
from app.services import scenario_order_service

router = APIRouter(prefix="/scenario-orders", tags=["scenario-orders"])


@router.get("/header", response_model=ScenarioOrderHeaderOut)
@limiter.limit("120/minute")
async def get_scenario_order_header_route(
    request: Request,
    db: DbSession,
    _: UnityAuth,
):
    _ = request
    return await scenario_order_service.get_scenario_order_header(db)


@router.get("/by-code/{code}", response_model=ScenarioOrderByCodeOut)
@limiter.limit("120/minute")
async def get_order_by_code_route(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    code: str,
):
    _ = request
    return await scenario_order_service.get_order_for_code(db, code)
