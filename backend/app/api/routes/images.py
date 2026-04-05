from uuid import UUID

from fastapi import APIRouter, Query, Request
from fastapi.responses import FileResponse

from app.api.deps import DashboardUser, DbSession, FileAccess
from app.core.limiter import limiter
from app.schemas.image import ImageActivePatch, ImageListResponse, ImageOut, ImageStatsOut
from app.services import image_service

router = APIRouter(prefix="/images", tags=["images"])


@router.get("", response_model=ImageListResponse)
async def list_images_route(
    db: DbSession,
    _user: DashboardUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    active_only: bool | None = Query(None),
):
    return await image_service.list_images(db, skip=skip, limit=limit, active_only=active_only)


@router.get("/stats", response_model=ImageStatsOut)
async def image_stats_route(
    db: DbSession,
    _user: DashboardUser,
):
    return await image_service.image_stats(db)


@router.get("/{image_id}", response_model=ImageOut)
async def get_image_route(
    db: DbSession,
    _user: DashboardUser,
    image_id: UUID,
):
    return await image_service.get_image(db, image_id)


@router.get("/{image_id}/file")
@limiter.limit("300/minute")
async def image_file_route(
    request: Request,
    db: DbSession,
    _auth: FileAccess,
    image_id: UUID,
):
    _ = request, _auth
    return await image_service.image_file_response(db, image_id)


@router.patch("/{image_id}/active", response_model=ImageOut)
async def patch_image_active_route(
    db: DbSession,
    _user: DashboardUser,
    image_id: UUID,
    body: ImageActivePatch,
):
    return await image_service.patch_image_active(db, image_id, body.active)
