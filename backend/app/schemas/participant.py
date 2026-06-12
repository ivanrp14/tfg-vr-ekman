import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

PARTICIPANT_CODE_MAX_LENGTH = 50

PENDING_PROFILE_VALUES = frozenset({"na", "web_pending", "pendent"})
GENERE_VALUES = frozenset({"home", "dona", "no_binari", "altre", "prefereixo_no_dir"})
PAIS_VALUES = frozenset(
    {"espanya", "franca", "italia", "alemanya", "portugal", "regne_unit", "paisos_baixos", "altres"}
)
CIUTAT_VALUES = frozenset(
    {
        "barcelona",
        "lhospitalet",
        "badalona",
        "terrassa",
        "sabadell",
        "sant_cugat",
        "girona",
        "lleida",
        "tarragona",
        "madrid",
        "valencia",
        "altres",
    }
)
AMBIT_VALUES = frozenset(
    {
        "estudiant_grau",
        "estudiant_master",
        "estudiant_doctorat",
        "professorat",
        "recerca",
        "professional_tecnic",
        "professional_no_tecnic",
        "altres",
    }
)
ESTUDIS_VALUES = frozenset({"secundaria", "fp", "grau", "master", "doctorat", "altres"})
EXP_VR_VALUES = frozenset({"cap", "una_mica", "em_defenso", "molta", "expert"})
MA_DOMINANT_VALUES = frozenset({"dreta", "esquerra", "ambidextre"})
CORRECCIO_VISUAL_VALUES = frozenset({"cap", "ulleres", "lents_contacte", "cirurgia", "altres"})
MAREIG_VR_VALUES = frozenset({"mai", "alguna_vegada", "sovint", "molt_sovint"})


def _clean_optional_choice(value: object) -> object:
    if isinstance(value, str):
        clean = value.strip().lower()
        return clean or None
    return value


def _validate_choice(value: object, allowed: frozenset[str], field_name: str) -> object:
    clean = _clean_optional_choice(value)
    if clean is None:
        return None
    if not isinstance(clean, str) or clean not in allowed:
        raise ValueError(f"{field_name} must be one of: {', '.join(sorted(allowed))}")
    return clean


class ParticipantCreate(BaseModel):
    codi: str = Field(..., max_length=PARTICIPANT_CODE_MAX_LENGTH)
    edat: int | None = Field(None, ge=0, le=120)
    genere: str | None = Field(None, max_length=20)
    origen: str | None = Field(None, max_length=100)
    pais: str | None = Field(None, max_length=50)
    ciutat: str | None = Field(None, max_length=80)
    ambit: str | None = Field(None, max_length=50)
    estudis: str | None = Field(None, max_length=50)
    exp_vr: str | None = Field(None, max_length=20)
    exp_vr_hores: int | None = Field(None, ge=0)
    ma_dominant: str | None = Field(None, max_length=20)
    correccio_visual: str | None = Field(None, max_length=30)
    mareig_vr: str | None = Field(None, max_length=30)

    @field_validator("codi", mode="before")
    @classmethod
    def validate_codi(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            raise ValueError("codi cannot be empty")
        return value

    @field_validator("genere", mode="before")
    @classmethod
    def validate_genere(cls, value: object) -> object:
        return _validate_choice(value, GENERE_VALUES | PENDING_PROFILE_VALUES, "genere")

    @field_validator("pais", mode="before")
    @classmethod
    def validate_pais(cls, value: object) -> object:
        return _validate_choice(value, PAIS_VALUES, "pais")

    @field_validator("ciutat", mode="before")
    @classmethod
    def validate_ciutat(cls, value: object) -> object:
        return _validate_choice(value, CIUTAT_VALUES, "ciutat")

    @field_validator("ambit", mode="before")
    @classmethod
    def validate_ambit(cls, value: object) -> object:
        return _validate_choice(value, AMBIT_VALUES, "ambit")

    @field_validator("estudis", mode="before")
    @classmethod
    def validate_estudis(cls, value: object) -> object:
        return _validate_choice(value, ESTUDIS_VALUES, "estudis")

    @field_validator("exp_vr", mode="before")
    @classmethod
    def validate_exp_vr(cls, value: object) -> object:
        return _validate_choice(value, EXP_VR_VALUES | PENDING_PROFILE_VALUES, "exp_vr")

    @field_validator("ma_dominant", mode="before")
    @classmethod
    def validate_ma_dominant(cls, value: object) -> object:
        return _validate_choice(value, MA_DOMINANT_VALUES, "ma_dominant")

    @field_validator("correccio_visual", mode="before")
    @classmethod
    def validate_correccio_visual(cls, value: object) -> object:
        return _validate_choice(value, CORRECCIO_VISUAL_VALUES, "correccio_visual")

    @field_validator("mareig_vr", mode="before")
    @classmethod
    def validate_mareig_vr(cls, value: object) -> object:
        return _validate_choice(value, MAREIG_VR_VALUES, "mareig_vr")


class ParticipantUpdate(BaseModel):
    codi: str | None = Field(None, max_length=PARTICIPANT_CODE_MAX_LENGTH)
    edat: int | None = Field(None, ge=0, le=120)
    genere: str | None = Field(None, max_length=20)
    origen: str | None = Field(None, max_length=100)
    pais: str | None = Field(None, max_length=50)
    ciutat: str | None = Field(None, max_length=80)
    ambit: str | None = Field(None, max_length=50)
    estudis: str | None = Field(None, max_length=50)
    exp_vr: str | None = Field(None, max_length=20)
    exp_vr_hores: int | None = Field(None, ge=0)
    ma_dominant: str | None = Field(None, max_length=20)
    correccio_visual: str | None = Field(None, max_length=30)
    mareig_vr: str | None = Field(None, max_length=30)

    @field_validator("codi", mode="before")
    @classmethod
    def validate_codi(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            raise ValueError("codi cannot be empty")
        return value

    @field_validator("genere", mode="before")
    @classmethod
    def validate_genere(cls, value: object) -> object:
        return _validate_choice(value, GENERE_VALUES | PENDING_PROFILE_VALUES, "genere")

    @field_validator("pais", mode="before")
    @classmethod
    def validate_pais(cls, value: object) -> object:
        return _validate_choice(value, PAIS_VALUES, "pais")

    @field_validator("ciutat", mode="before")
    @classmethod
    def validate_ciutat(cls, value: object) -> object:
        return _validate_choice(value, CIUTAT_VALUES, "ciutat")

    @field_validator("ambit", mode="before")
    @classmethod
    def validate_ambit(cls, value: object) -> object:
        return _validate_choice(value, AMBIT_VALUES, "ambit")

    @field_validator("estudis", mode="before")
    @classmethod
    def validate_estudis(cls, value: object) -> object:
        return _validate_choice(value, ESTUDIS_VALUES, "estudis")

    @field_validator("exp_vr", mode="before")
    @classmethod
    def validate_exp_vr(cls, value: object) -> object:
        return _validate_choice(value, EXP_VR_VALUES | PENDING_PROFILE_VALUES, "exp_vr")

    @field_validator("ma_dominant", mode="before")
    @classmethod
    def validate_ma_dominant(cls, value: object) -> object:
        return _validate_choice(value, MA_DOMINANT_VALUES, "ma_dominant")

    @field_validator("correccio_visual", mode="before")
    @classmethod
    def validate_correccio_visual(cls, value: object) -> object:
        return _validate_choice(value, CORRECCIO_VISUAL_VALUES, "correccio_visual")

    @field_validator("mareig_vr", mode="before")
    @classmethod
    def validate_mareig_vr(cls, value: object) -> object:
        return _validate_choice(value, MAREIG_VR_VALUES, "mareig_vr")


class ParticipantWebCreate(BaseModel):
    header: str | None = Field(
        None,
        min_length=3,
        max_length=3,
        description="Optional scenario-order header. If omitted, backend settings choose it.",
    )

    @field_validator("header", mode="before")
    @classmethod
    def validate_header(cls, value: object) -> object:
        if value is None:
            return None
        if isinstance(value, str):
            clean = value.strip()
            return clean or None
        return value


class ParticipantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    codi: str
    edat: int | None
    genere: str | None
    origen: str | None
    pais: str | None
    ciutat: str | None
    ambit: str | None
    estudis: str | None
    exp_vr: str | None
    exp_vr_hores: int | None
    ma_dominant: str | None
    correccio_visual: str | None
    mareig_vr: str | None
    creat_a: datetime


class ParticipantListResponse(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[ParticipantOut]


class ParticipantWebCreateOut(BaseModel):
    participant: ParticipantOut
    participant_id: uuid.UUID
    codi: str
    header: str
    order: list[str]
    mapping: dict[str, str]
