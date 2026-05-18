import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator, model_validator


def _strip_text(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


def _strip_lower(value: object) -> object:
    if isinstance(value, str):
        return value.strip().lower()
    return value


class QuestionnaireOptionIn(BaseModel):
    label: str = Field(..., min_length=1, max_length=100)
    value: str = Field(..., min_length=1, max_length=100)
    numeric_value: float | None = None
    ordre: int = Field(..., ge=1, le=50)

    model_config = ConfigDict(extra="forbid")

    @field_validator("label", "value", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        return _strip_text(value)


class QuestionnaireQuestionIn(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    field: str = Field(..., min_length=1, max_length=100)
    title: str = Field(..., min_length=1, max_length=500)
    ordre: int = Field(..., ge=1, le=500)
    options: list[QuestionnaireOptionIn] = Field(..., min_length=1, max_length=5)

    model_config = ConfigDict(extra="forbid")

    @field_validator("id", "field", mode="before")
    @classmethod
    def normalize_keys(cls, value: object) -> object:
        return _strip_text(value)

    @field_validator("title", mode="before")
    @classmethod
    def normalize_title(cls, value: object) -> object:
        return _strip_text(value)

    @model_validator(mode="after")
    def validate_option_order(self) -> "QuestionnaireQuestionIn":
        orders = [option.ordre for option in self.options]
        if len(orders) != len(set(orders)):
            raise ValueError("Option ordre values must be unique per question")
        return self


class QuestionnaireDefinitionBase(BaseModel):
    questionnaire_id: str = Field(..., min_length=1, max_length=100)
    title: str = Field(..., min_length=1, max_length=255)
    version: str = Field(..., min_length=1, max_length=50)
    scenario: str = Field(..., min_length=1, max_length=50)
    mode: str = Field(..., min_length=1, max_length=50)
    is_active: bool = False
    questions: list[QuestionnaireQuestionIn] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")

    @field_validator("questionnaire_id", "title", "version", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        return _strip_text(value)

    @field_validator("scenario", "mode", mode="before")
    @classmethod
    def normalize_scope(cls, value: object) -> object:
        return _strip_lower(value)

    @model_validator(mode="after")
    def validate_question_identity(self) -> "QuestionnaireDefinitionBase":
        question_ids = [question.id for question in self.questions]
        if len(question_ids) != len(set(question_ids)):
            raise ValueError("Question id values must be unique per questionnaire")

        question_orders = [question.ordre for question in self.questions]
        if len(question_orders) != len(set(question_orders)):
            raise ValueError("Question ordre values must be unique per questionnaire")

        return self


class QuestionnaireDefinitionCreate(QuestionnaireDefinitionBase):
    pass


class QuestionnaireDefinitionUpdate(QuestionnaireDefinitionBase):
    pass


class QuestionnaireOptionOut(BaseModel):
    label: str
    value: str
    numeric_value: float | None
    ordre: int

    @field_serializer("numeric_value")
    def serialize_numeric_value(self, value: float | None) -> int | float | None:
        if isinstance(value, float) and value.is_integer():
            return int(value)
        return value


class QuestionnaireQuestionOut(BaseModel):
    id: str
    field: str
    title: str
    ordre: int
    options: list[QuestionnaireOptionOut]


class QuestionnaireDefinitionOut(BaseModel):
    id: uuid.UUID
    questionnaire_id: str
    title: str
    version: str
    scenario: str
    mode: str
    is_active: bool
    questions: list[QuestionnaireQuestionOut]
    created_at: datetime
    updated_at: datetime


class QuestionnaireDefinitionListOut(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[QuestionnaireDefinitionOut]


class ActiveQuestionnaireOptionOut(BaseModel):
    label: str
    value: str
    numeric_value: float | None = None

    @field_serializer("numeric_value")
    def serialize_numeric_value(self, value: float | None) -> int | float | None:
        if isinstance(value, float) and value.is_integer():
            return int(value)
        return value


class ActiveQuestionnaireQuestionOut(BaseModel):
    id: str
    field: str
    title: str
    options: list[ActiveQuestionnaireOptionOut]


class ActiveQuestionnaireOut(BaseModel):
    questionnaire_id: str
    title: str
    version: str
    questions: list[ActiveQuestionnaireQuestionOut]


def questionnaire_definition_from_model(model: Any) -> QuestionnaireDefinitionOut:
    return QuestionnaireDefinitionOut(
        id=model.id,
        questionnaire_id=model.questionnaire_id,
        title=model.title,
        version=model.version,
        scenario=model.scenario,
        mode=model.mode,
        is_active=model.is_active,
        created_at=model.created_at,
        updated_at=model.updated_at,
        questions=[
            QuestionnaireQuestionOut(
                id=question.question_id,
                field=question.field,
                title=question.title,
                ordre=question.ordre,
                options=[
                    QuestionnaireOptionOut(
                        label=option.label,
                        value=option.value,
                        numeric_value=option.numeric_value,
                        ordre=option.ordre,
                    )
                    for option in sorted(question.options, key=lambda item: item.ordre)
                ],
            )
            for question in sorted(model.questions, key=lambda item: item.ordre)
        ],
    )


def active_questionnaire_from_model(model: Any) -> ActiveQuestionnaireOut:
    return ActiveQuestionnaireOut(
        questionnaire_id=model.questionnaire_id,
        title=model.title,
        version=model.version,
        questions=[
            ActiveQuestionnaireQuestionOut(
                id=question.question_id,
                field=question.field,
                title=question.title,
                options=[
                    ActiveQuestionnaireOptionOut(
                        label=option.label,
                        value=option.value,
                        numeric_value=option.numeric_value,
                    )
                    for option in sorted(question.options, key=lambda item: item.ordre)
                ],
            )
            for question in sorted(model.questions, key=lambda item: item.ordre)
        ],
    )
