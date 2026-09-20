import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

PARTICIPANT_CODE_MAX_LENGTH = 50

PENDING_PROFILE_VALUES = frozenset({"na", "web_pending", "pending"})
GENDER_VALUES = frozenset({"man", "woman", "non_binary", "other", "prefer_not_to_say"})
COUNTRY_VALUES = frozenset(
    {"spain", "france", "italy", "germany", "portugal", "united_kingdom", "netherlands", "other"}
)
CITY_VALUES = frozenset(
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
        "other",
    }
)
AREA_VALUES = frozenset(
    {
        "bachelor_student",
        "master_student",
        "phd_student",
        "faculty",
        "research",
        "technical_professional",
        "non_technical_professional",
        "other",
    }
)
EDUCATION_VALUES = frozenset({"secondary", "fp", "degree", "master", "doctorate", "other"})
EXP_VR_VALUES = frozenset({"none", "some", "comfortable", "lots", "expert"})
DOMINANT_HAND_VALUES = frozenset({"right", "left", "ambidextrous"})
VISUAL_CORRECTION_VALUES = frozenset({"none", "glasses", "contact_lenses", "surgery", "other"})
VR_SICKNESS_VALUES = frozenset({"never", "sometimes", "often", "very_often"})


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
    code: str = Field(..., max_length=PARTICIPANT_CODE_MAX_LENGTH)
    age: int | None = Field(None, ge=0, le=120)
    gender: str | None = Field(None, max_length=20)
    origin: str | None = Field(None, max_length=100)
    country: str | None = Field(None, max_length=50)
    city: str | None = Field(None, max_length=80)
    area: str | None = Field(None, max_length=50)
    education: str | None = Field(None, max_length=50)
    exp_vr: str | None = Field(None, max_length=20)
    vr_hours: int | None = Field(None, ge=0)
    dominant_hand: str | None = Field(None, max_length=20)
    visual_correction: str | None = Field(None, max_length=30)
    vr_sickness: str | None = Field(None, max_length=30)

    @field_validator("code", mode="before")
    @classmethod
    def validate_code(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            raise ValueError("code cannot be empty")
        return value

    @field_validator("gender", mode="before")
    @classmethod
    def validate_gender(cls, value: object) -> object:
        return _validate_choice(value, GENDER_VALUES | PENDING_PROFILE_VALUES, "gender")

    @field_validator("country", mode="before")
    @classmethod
    def validate_country(cls, value: object) -> object:
        return _validate_choice(value, COUNTRY_VALUES, "country")

    @field_validator("city", mode="before")
    @classmethod
    def validate_city(cls, value: object) -> object:
        return _validate_choice(value, CITY_VALUES, "city")

    @field_validator("area", mode="before")
    @classmethod
    def validate_area(cls, value: object) -> object:
        return _validate_choice(value, AREA_VALUES, "area")

    @field_validator("education", mode="before")
    @classmethod
    def validate_education(cls, value: object) -> object:
        return _validate_choice(value, EDUCATION_VALUES, "education")

    @field_validator("exp_vr", mode="before")
    @classmethod
    def validate_exp_vr(cls, value: object) -> object:
        return _validate_choice(value, EXP_VR_VALUES | PENDING_PROFILE_VALUES, "exp_vr")

    @field_validator("dominant_hand", mode="before")
    @classmethod
    def validate_dominant_hand(cls, value: object) -> object:
        return _validate_choice(value, DOMINANT_HAND_VALUES, "dominant_hand")

    @field_validator("visual_correction", mode="before")
    @classmethod
    def validate_visual_correction(cls, value: object) -> object:
        return _validate_choice(value, VISUAL_CORRECTION_VALUES, "visual_correction")

    @field_validator("vr_sickness", mode="before")
    @classmethod
    def validate_vr_sickness(cls, value: object) -> object:
        return _validate_choice(value, VR_SICKNESS_VALUES, "vr_sickness")


class ParticipantUpdate(BaseModel):
    code: str | None = Field(None, max_length=PARTICIPANT_CODE_MAX_LENGTH)
    age: int | None = Field(None, ge=0, le=120)
    gender: str | None = Field(None, max_length=20)
    origin: str | None = Field(None, max_length=100)
    country: str | None = Field(None, max_length=50)
    city: str | None = Field(None, max_length=80)
    area: str | None = Field(None, max_length=50)
    education: str | None = Field(None, max_length=50)
    exp_vr: str | None = Field(None, max_length=20)
    vr_hours: int | None = Field(None, ge=0)
    dominant_hand: str | None = Field(None, max_length=20)
    visual_correction: str | None = Field(None, max_length=30)
    vr_sickness: str | None = Field(None, max_length=30)

    @field_validator("code", mode="before")
    @classmethod
    def validate_code(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            raise ValueError("code cannot be empty")
        return value

    @field_validator("gender", mode="before")
    @classmethod
    def validate_gender(cls, value: object) -> object:
        return _validate_choice(value, GENDER_VALUES | PENDING_PROFILE_VALUES, "gender")

    @field_validator("country", mode="before")
    @classmethod
    def validate_country(cls, value: object) -> object:
        return _validate_choice(value, COUNTRY_VALUES, "country")

    @field_validator("city", mode="before")
    @classmethod
    def validate_city(cls, value: object) -> object:
        return _validate_choice(value, CITY_VALUES, "city")

    @field_validator("area", mode="before")
    @classmethod
    def validate_area(cls, value: object) -> object:
        return _validate_choice(value, AREA_VALUES, "area")

    @field_validator("education", mode="before")
    @classmethod
    def validate_education(cls, value: object) -> object:
        return _validate_choice(value, EDUCATION_VALUES, "education")

    @field_validator("exp_vr", mode="before")
    @classmethod
    def validate_exp_vr(cls, value: object) -> object:
        return _validate_choice(value, EXP_VR_VALUES | PENDING_PROFILE_VALUES, "exp_vr")

    @field_validator("dominant_hand", mode="before")
    @classmethod
    def validate_dominant_hand(cls, value: object) -> object:
        return _validate_choice(value, DOMINANT_HAND_VALUES, "dominant_hand")

    @field_validator("visual_correction", mode="before")
    @classmethod
    def validate_visual_correction(cls, value: object) -> object:
        return _validate_choice(value, VISUAL_CORRECTION_VALUES, "visual_correction")

    @field_validator("vr_sickness", mode="before")
    @classmethod
    def validate_vr_sickness(cls, value: object) -> object:
        return _validate_choice(value, VR_SICKNESS_VALUES, "vr_sickness")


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
    code: str
    age: int | None
    gender: str | None
    origin: str | None
    country: str | None
    city: str | None
    area: str | None
    education: str | None
    exp_vr: str | None
    vr_hours: int | None
    dominant_hand: str | None
    visual_correction: str | None
    vr_sickness: str | None
    created_at: datetime


class ParticipantListResponse(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[ParticipantOut]


class ParticipantWebCreateOut(BaseModel):
    participant: ParticipantOut
    participant_id: uuid.UUID
    code: str
    header: str
    order: list[str]
    mapping: dict[str, str]
