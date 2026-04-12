import os
import re
from pathlib import Path
from uuid import UUID, uuid4

from fastapi import UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.repositories import imatge_repository
from app.schemas.image import ImageCreate, ImageListResponse, ImageOut, ImageStatsOut

_SAFE_STEM_RE = re.compile(r"[^a-z0-9_-]+")
_CONTENT_TYPE_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/bmp": ".bmp",
    "image/gif": ".gif",
    "image/tiff": ".tiff",
}
_ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif", ".tif", ".tiff"}


def _safe_storage_name(code: str, ext: str) -> str:
    stem = _SAFE_STEM_RE.sub("-", code.strip().lower()).strip("-") or "image"
    return f"{stem}-{uuid4().hex[:8]}{ext}"


def _resolve_extension(upload: UploadFile) -> str:
    ext = Path(upload.filename or "").suffix.lower()
    if ext in _ALLOWED_EXTENSIONS:
        return ".jpg" if ext == ".jpeg" else ".tiff" if ext == ".tif" else ext

    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    if content_type in _CONTENT_TYPE_EXTENSIONS:
        return _CONTENT_TYPE_EXTENSIONS[content_type]
    if content_type.startswith("image/"):
        subtype = content_type.split("/", 1)[1]
        safe_subtype = _SAFE_STEM_RE.sub("", subtype)
        if safe_subtype:
            return f".{safe_subtype}"

    raise AppError("IMAGE_FILE_INVALID", "Uploaded file must be a supported image", status_code=422)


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


async def create_image(db: AsyncSession, body: ImageCreate, upload: UploadFile) -> ImageOut:
    try:
        if not upload.filename:
            raise AppError("IMAGE_FILE_REQUIRED", "Image file is required", status_code=422)

        existing = await imatge_repository.get_by_codi(db, body.codi)
        if existing:
            raise AppError("IMAGE_CODE_EXISTS", "Image code already exists", status_code=409)

        ext = _resolve_extension(upload)
        data = await upload.read()
        if not data:
            raise AppError("IMAGE_FILE_EMPTY", "Uploaded image is empty", status_code=422)

        settings = get_settings()
        assets_dir = Path(settings.assets_imatges_dir)
        try:
            assets_dir.mkdir(parents=True, exist_ok=True)
        except OSError as exc:
            raise AppError(
                "IMAGE_STORAGE_UNAVAILABLE",
                "Image storage directory is not writable",
                status_code=500,
                details={"path": str(assets_dir)},
            ) from exc

        storage_name = _safe_storage_name(body.codi, ext)
        target = assets_dir / storage_name
        while target.exists():
            storage_name = _safe_storage_name(body.codi, ext)
            target = assets_dir / storage_name

        try:
            target.write_bytes(data)
        except OSError as exc:
            raise AppError(
                "IMAGE_FILE_STORE_FAILED",
                "Could not store uploaded image",
                status_code=500,
                details={"path": str(target)},
            ) from exc

        try:
            img = await imatge_repository.create(
                db,
                data={
                    "codi": body.codi,
                    "emocio": body.emocio,
                    "tipus": body.tipus,
                    "identitat": body.identitat,
                    "ruta_fitxer": storage_name,
                    "activa": body.activa,
                },
            )
        except Exception:
            if target.exists():
                target.unlink()
            raise
        return ImageOut.model_validate(img)
    finally:
        await upload.close()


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
