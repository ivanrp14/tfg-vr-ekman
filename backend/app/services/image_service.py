import os
from uuid import UUID

from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.repositories import imatge_repository
from app.schemas.image import ImageListResponse, ImageOut, ImageStatsOut


async def list_images(
    db: AsyncSession, *, skip: int, limit: int, active_only: bool | None
) -> ImageListResponse:
    total = await imatge_repository.count_filtered(db, active_only=active_only)
    rows = await imatge_repository.list_filtered(db, skip=skip, limit=limit, active_only=active_only)
    return ImageListResponse(
        total=total,
        skip=skip,
        limit=limit,
        items=[ImageOut.model_validate(i) for i in rows],
    )


async def get_image(db: AsyncSession, image_id: UUID) -> ImageOut:
    img = await imatge_repository.get_by_id(db, image_id)
    if not img:
        raise AppError("IMAGE_NOT_FOUND", "Image not found", status_code=404)
    return ImageOut.model_validate(img)


async def image_file_response(db: AsyncSession, image_id: UUID) -> FileResponse:
    settings = get_settings()
    img = await imatge_repository.get_by_id(db, image_id)
    if not img:
        raise AppError("IMAGE_NOT_FOUND", "Image not found", status_code=404)
    safe_name = os.path.basename(img.ruta_fitxer.replace("\\", "/"))
    path = os.path.join(settings.assets_imatges_dir, safe_name)
    if not os.path.isfile(path):
        raise AppError("IMAGE_FILE_MISSING", f"File not on server: {safe_name}", status_code=404)
    return FileResponse(path)


async def patch_image_active(db: AsyncSession, image_id: UUID, active: bool) -> ImageOut:
    img = await imatge_repository.set_active(db, image_id, active)
    if not img:
        raise AppError("IMAGE_NOT_FOUND", "Image not found", status_code=404)
    return ImageOut.model_validate(img)


async def image_stats(db: AsyncSession) -> ImageStatsOut:
    d = await imatge_repository.stats(db)
    return ImageStatsOut(
        total=d["total"],
        active=d["active"],
        inactive=d["inactive"],
        by_emotion=d["by_emotion"],
    )
