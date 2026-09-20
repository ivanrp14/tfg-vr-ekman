import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer

from app.models.enums import EmotionEnum


class SessionCreate(BaseModel):
    participant_id: uuid.UUID
    scenario: str = Field(
        default="museum",
        description="museum|tension|relaxed|ui or museum|tension|relaxed",
    )
    notes: str | None = None


class TrialImageOut(BaseModel):
    image_id: uuid.UUID
    emotion: str
    url: str
    is_repeat: bool = False


class SessionCreateResponse(BaseModel):
    session_id: uuid.UUID
    images: list[TrialImageOut]


class FormResponseIn(BaseModel):
    responses: dict[str, Any]

    model_config = ConfigDict(extra="forbid")


class FormResponseOut(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    responses: dict
    created_at: datetime
    inherited_from_session_id: uuid.UUID | None = None

    model_config = ConfigDict(from_attributes=True)

    @classmethod
    def from_orm(
        cls,
        q,
        *,
        inherited_from_session_id: uuid.UUID | None = None,
    ) -> "FormResponseOut":
        return cls(
            id=q.id,
            session_id=q.session_id,
            responses=q.answers_json,
            created_at=q.created_at,
            inherited_from_session_id=inherited_from_session_id,
        )


class SessionStatusPatch(BaseModel):
    status: str = Field(..., description="completed | error | interrupted")
    notes: str | None = None


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    participant_id: uuid.UUID
    scenario: str
    status: str
    started_at: datetime
    ended_at: datetime | None
    notes: str | None
    n_responses: int = 0


class SessionDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    participant_id: uuid.UUID
    scenario: str
    status: str
    started_at: datetime
    ended_at: datetime | None
    notes: str | None
    image_order: list[uuid.UUID]


class SessionListResponse(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[SessionOut]


class ResultTrialIn(BaseModel):
    image_id: uuid.UUID
    trial_order: int = Field(..., ge=1)
    response_emotion: str = Field(..., max_length=20)
    reaction_time_ms: int = Field(..., ge=0)
    hand_trajectory: list[dict] | None = None
    face_tracking: dict | None = None


class ResultsBulkIn(BaseModel):
    responses: list[ResultTrialIn]


class ResponseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    image_id: uuid.UUID
    trial_order: int
    response_emotion: str | EmotionEnum
    is_correct: bool
    is_repeat: bool = False
    reaction_time_ms: int
    hand_trajectory_json: list[dict] | None = None
    face_tracking_json: dict | None = None
    created_at: datetime

    @field_serializer("response_emotion")
    def _ser_emotion(self, v: str | EmotionEnum) -> str:
        return v.value if isinstance(v, EmotionEnum) else v


class ResultsSummaryOut(BaseModel):
    session_id: uuid.UUID
    n_trials: int
    mean_accuracy: float
    mean_reaction_time_ms: float
    n_correct: int
    n_incorrect: int


class BulkInsertOut(BaseModel):
    """Response returned after a successful bulk result upload."""

    inserted: int
