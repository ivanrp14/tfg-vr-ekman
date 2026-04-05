import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ParticipantCreate(BaseModel):
    codi: str = Field(..., max_length=20)
    edat: int | None = Field(None, ge=0, le=120)
    genere: str | None = Field(None, max_length=20)
    origen: str | None = Field(None, max_length=100)
    exp_vr: str | None = Field(None, max_length=20)
    exp_vr_hores: int | None = Field(None, ge=0)


class ParticipantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    codi: str
    edat: int | None
    genere: str | None
    origen: str | None
    exp_vr: str | None
    exp_vr_hores: int | None
    creat_a: datetime


class ParticipantListResponse(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[ParticipantOut]
