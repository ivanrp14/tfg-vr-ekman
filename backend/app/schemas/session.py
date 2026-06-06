import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer

from app.models.enums import EmocioEnum


class SessionCreate(BaseModel):
    participant_id: uuid.UUID
    scenario: str = Field(
        default="museu",
        description="museu|tensio|relaxat|ui or museum|tension|relaxed",
    )
    notes: str | None = None


class TrialImageOut(BaseModel):
    imatge_id: uuid.UUID
    emocio: str
    url: str
    es_repeticio: bool = False


class SessionCreateResponse(BaseModel):
    session_id: uuid.UUID
    imatges: list[TrialImageOut]


class QuestionnaireIn(BaseModel):
    responses: dict[str, Any]

    model_config = ConfigDict(extra="forbid")


class QuestionnaireOut(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    responses: dict
    creat_a: datetime
    inherited_from_session_id: uuid.UUID | None = None

    model_config = ConfigDict(from_attributes=True)

    @classmethod
    def from_orm(
        cls,
        q,
        *,
        inherited_from_session_id: uuid.UUID | None = None,
    ) -> "QuestionnaireOut":
        return cls(
            id=q.id,
            session_id=q.session_id,
            responses=q.respostes_json,
            creat_a=q.creat_a,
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
    inici_a: datetime
    fi_a: datetime | None
    notes: str | None
    n_respostes: int = 0


class SessionDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    participant_id: uuid.UUID
    scenario: str
    status: str
    inici_a: datetime
    fi_a: datetime | None
    notes: str | None
    ordre_imatges: list[uuid.UUID]


class SessionListResponse(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[SessionOut]


class ResultTrialIn(BaseModel):
    imatge_id: uuid.UUID
    ordre: int = Field(..., ge=1)
    emocio_resposta: str = Field(..., max_length=20)
    temps_reaccio_ms: int = Field(..., ge=0)
    trajectoria_ma: list[dict] | None = None
    face_tracking: dict | None = None


class ResultsBulkIn(BaseModel):
    respostes: list[ResultTrialIn]


class RespostaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    imatge_id: uuid.UUID
    ordre: int
    emocio_resposta: str | EmocioEnum
    encert: bool
    es_repeticio: bool = False
    temps_reaccio_ms: int
    trajectoria_ma_json: list[dict] | None = None
    face_tracking_json: dict | None = None
    creat_a: datetime

    @field_serializer("emocio_resposta")
    def _ser_emocio(self, v: str | EmocioEnum) -> str:
        return v.value if isinstance(v, EmocioEnum) else v


class ResultsSummaryOut(BaseModel):
    session_id: uuid.UUID
    n_trials: int
    mean_accuracy: float
    mean_reaction_time_ms: float
    n_correct: int
    n_incorrect: int
