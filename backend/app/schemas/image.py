import uuid
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer

from app.models.enums import EmocioEnum


class ImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    codi: str
    emocio: str | EmocioEnum

    @field_serializer("emocio")
    def _ser_emocio(self, v: str | EmocioEnum) -> str:
        return v.value if isinstance(v, EmocioEnum) else v
    tipus: str
    identitat: str | None
    ruta_fitxer: str
    activa: bool


class ImageListResponse(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[ImageOut]


class ImageActivePatch(BaseModel):
    active: bool


class ImageStatsOut(BaseModel):
    total: int
    active: int
    inactive: int
    by_emotion: list[dict[str, Any]]
