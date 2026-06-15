import uuid
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from app.models.enums import EmotionEnum


class ImageCreate(BaseModel):
    code: str = Field(..., max_length=50)
    emotion: EmotionEnum
    kind: str = Field(..., max_length=20)
    identity: str | None = Field(None, max_length=50)
    active: bool = True

    @field_validator("code", "kind", mode="before")
    @classmethod
    def _strip_required_text(cls, value: object) -> str:
        text = str(value).strip() if value is not None else ""
        if not text:
            raise ValueError("Field cannot be empty")
        return text

    @field_validator("identity", mode="before")
    @classmethod
    def _normalize_identity(cls, value: object) -> str | None:
        if value is None:
            return None
        text = str(value).strip()
        return text or None


class ImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    code: str
    emotion: str | EmotionEnum

    @field_serializer("emotion")
    def _ser_emotion(self, v: str | EmotionEnum) -> str:
        return v.value if isinstance(v, EmotionEnum) else v
    kind: str
    identity: str | None
    file_path: str
    active: bool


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
