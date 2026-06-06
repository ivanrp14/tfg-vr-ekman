import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

FormFieldType = Literal["number_pair", "text", "word_list"]


def _strip_text(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


def _strip_lower(value: object) -> object:
    if isinstance(value, str):
        return value.strip().lower()
    return value


class FormOptionIn(BaseModel):
    label: str = Field(..., min_length=1, max_length=100)
    value: str = Field(..., min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_-]+$")
    ordre: int = Field(..., ge=1, le=50)

    model_config = ConfigDict(extra="forbid")

    @field_validator("label", "value", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        return _strip_text(value)


class FormFieldIn(BaseModel):
    field: str = Field(..., min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_-]+$")
    label: str = Field(..., min_length=1, max_length=500)
    type: FormFieldType
    ordre: int = Field(..., ge=1, le=500)
    required: bool = True
    options: list[FormOptionIn] = Field(default_factory=list, max_length=50)

    model_config = ConfigDict(extra="forbid")

    @field_validator("field", mode="before")
    @classmethod
    def normalize_field(cls, value: object) -> object:
        return _strip_lower(value)

    @field_validator("label", mode="before")
    @classmethod
    def normalize_label(cls, value: object) -> object:
        return _strip_text(value)

    @model_validator(mode="after")
    def validate_options(self) -> "FormFieldIn":
        orders = [option.ordre for option in self.options]
        if len(orders) != len(set(orders)):
            raise ValueError("Option ordre values must be unique per field")

        values = [option.value for option in self.options]
        if len(values) != len(set(values)):
            raise ValueError("Option value values must be unique per field")

        if self.type == "text" and self.options:
            raise ValueError("Text fields cannot define options")
        if self.type == "word_list" and not self.options:
            raise ValueError("word_list fields require at least one option")
        if self.type == "number_pair" and len(self.options) != 2:
            raise ValueError("number_pair fields require exactly two options")
        return self


class FormDefinitionBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_-]+$")
    title: str = Field(..., min_length=1, max_length=255)
    version: str = Field(..., min_length=1, max_length=50)
    is_active: bool = False
    fields: list[FormFieldIn] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")

    @field_validator("name", mode="before")
    @classmethod
    def normalize_name(cls, value: object) -> object:
        return _strip_lower(value)

    @field_validator("title", "version", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        return _strip_text(value)

    @model_validator(mode="after")
    def validate_field_identity(self) -> "FormDefinitionBase":
        fields = [field.field for field in self.fields]
        if len(fields) != len(set(fields)):
            raise ValueError("Field values must be unique per form")

        orders = [field.ordre for field in self.fields]
        if len(orders) != len(set(orders)):
            raise ValueError("Field ordre values must be unique per form")
        return self


class FormDefinitionCreate(FormDefinitionBase):
    pass


class FormDefinitionUpdate(FormDefinitionBase):
    pass


class FormOptionOut(BaseModel):
    label: str
    value: str
    ordre: int


class FormFieldOut(BaseModel):
    field: str
    label: str
    type: str
    ordre: int
    required: bool
    options: list[FormOptionOut]


class FormDefinitionOut(BaseModel):
    id: uuid.UUID
    name: str
    title: str
    version: str
    is_active: bool
    fields: list[FormFieldOut]
    created_at: datetime
    updated_at: datetime


class FormDefinitionListOut(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[FormDefinitionOut]


class ActiveFormOut(BaseModel):
    definition_id: uuid.UUID
    name: str
    title: str
    version: str
    fields: list[FormFieldOut]


def form_definition_from_model(model: Any) -> FormDefinitionOut:
    fields = [
        FormFieldOut(
            field=field.field,
            label=field.label,
            type=field.field_type,
            ordre=field.ordre,
            required=field.required,
            options=[
                FormOptionOut(
                    label=option.label,
                    value=option.value,
                    ordre=option.ordre,
                )
                for option in sorted(field.options, key=lambda item: item.ordre)
            ],
        )
        for field in sorted(model.fields, key=lambda item: item.ordre)
    ]
    return FormDefinitionOut(
        id=model.id,
        name=model.name,
        title=model.title,
        version=model.version,
        is_active=model.is_active,
        fields=fields,
        created_at=model.created_at,
        updated_at=model.updated_at,
    )


def active_form_from_model(model: Any) -> ActiveFormOut:
    definition = form_definition_from_model(model)
    return ActiveFormOut(
        definition_id=definition.id,
        name=definition.name,
        title=definition.title,
        version=definition.version,
        fields=definition.fields,
    )
