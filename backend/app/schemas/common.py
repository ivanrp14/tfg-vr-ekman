import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class ListParams(BaseModel):
    skip: int = Field(0, ge=0)
    limit: int = Field(50, ge=1, le=500)


class DateRangeFilter(BaseModel):
    date_from: datetime | None = None
    date_to: datetime | None = None


class SessionListFilters(ListParams, DateRangeFilter):
    participant_id: uuid.UUID | None = None
    scenario: str | None = Field(None, description="museum, tension, relaxed, ui or English aliases")


class ParticipantListFilters(ListParams, DateRangeFilter):
    pass


class ImageListFilters(ListParams):
    active_only: bool | None = None


class ExportFilters(DateRangeFilter):
    participant_id: uuid.UUID | None = None
    scenario: str | None = None
