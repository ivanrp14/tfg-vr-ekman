import uuid
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from app.models.enums import EmocioEnum


class ImageCreate(BaseModel):
    codi: str = Field(..., max_length=50)
    emocio: EmocioEnum
    tipus: str = Field(..., max_length=20)
    identitat: str | None = Field(None, max_length=50)
    activa: bool = True

    @field_validator("codi", "tipus", mode="before")
    @classmethod
    def _strip_required_text(cls, value: object) -> str:
        text = str(value).strip() if value is not None else ""
        if not text:
            raise ValueError("Field cannot be empty")
        return text

    @field_validator("identitat", mode="before")
    @classmethod
    def _normalize_identity(cls, value: object) -> str | None:
        if value is None:
            return None
        text = str(value).strip()
        return text or None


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
