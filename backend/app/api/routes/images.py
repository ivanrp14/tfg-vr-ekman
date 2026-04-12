from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, Query, Request, UploadFile
from fastapi.responses import FileResponse

from app.api.deps import DashboardUser, DbSession, FileAccess
from app.core.exceptions import AppError
from app.core.limiter import limiter
from app.models.enums import EmocioEnum
from app.schemas.image import ImageActivePatch, ImageCreate, ImageListResponse, ImageOut, ImageStatsOut
from app.services import image_service

router = APIRouter(prefix="/images", tags=["images"])


@router.post("", response_model=ImageOut)
@limiter.limit("30/minute")
async def create_image_route(
    request: Request,
    db: DbSession,
    _user: DashboardUser,
    file: Annotated[UploadFile, File(...)],
    codi: Annotated[str, Form(max_length=50)],
    emocio: Annotated[EmocioEnum, Form(...)],
    tipus: Annotated[str, Form(max_length=20)] = "real",
    identitat: Annotated[str | None, Form(max_length=50)] = None,
    activa: Annotated[bool, Form()] = True,
):
    _ = request
    codi_clean = codi.strip()
    tipus_clean = tipus.strip()
    if not codi_clean or not tipus_clean:
        raise AppError("IMAGE_METADATA_INVALID", "Code and type are required", status_code=422)
    body = ImageCreate(
        codi=codi_clean,
        emocio=emocio,
        tipus=tipus_clean,
        identitat=identitat.strip() or None if identitat else None,
        activa=activa,
    )
    return await image_service.create_image(db, body, file)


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
