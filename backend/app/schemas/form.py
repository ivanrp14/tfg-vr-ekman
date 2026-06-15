import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

FormFieldType = Literal[
    # New canonical types
    "text",
    "textarea",
    "number",
    "select",
    "boolean",
    "likert_1_7",
    "hidden",
    # Legacy/extra types kept for backward compatibility
    "number_pair",
    "word_list",
    "numeric_scale",
]

# Types that must NOT define options
_NO_OPTION_TYPES = {"text", "textarea", "number", "boolean", "likert_1_7", "hidden"}
# Types that require at least one option
_NEEDS_OPTIONS_TYPES = {"select", "word_list"}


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
    order: int = Field(..., ge=1, le=50)

    model_config = ConfigDict(extra="forbid")

    @field_validator("label", "value", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        return _strip_text(value)


class FormFieldIn(BaseModel):
    field: str = Field(..., min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_-]+$")
    label: str = Field(..., min_length=1, max_length=500)
    type: FormFieldType
    order: int = Field(..., ge=1, le=500)
    required: bool = True
    options: list[FormOptionIn] = Field(default_factory=list, max_length=50)
    config: dict[str, Any] | None = None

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
        orders = [option.order for option in self.options]
        if len(orders) != len(set(orders)):
            raise ValueError("Option order values must be unique per field")

        values = [option.value for option in self.options]
        if len(values) != len(set(values)):
            raise ValueError("Option value values must be unique per field")

        if self.type in _NO_OPTION_TYPES and self.options:
            raise ValueError(f"{self.type} fields cannot define options")
        if self.type in _NEEDS_OPTIONS_TYPES and not self.options:
            raise ValueError(f"{self.type} fields require at least one option")
        if self.type == "number_pair" and len(self.options) != 2:
            raise ValueError("number_pair fields require exactly two options")
        if self.type == "numeric_scale" and len(self.options) != 2:
            raise ValueError("numeric_scale fields require exactly two options (min and max endpoints)")
        return self


class FormDefinitionBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_-]+$")
    title: str = Field(..., min_length=1, max_length=255)
    version: str = Field(..., min_length=1, max_length=50)
    lang: str = Field("ca", min_length=2, max_length=5)
    description: str | None = Field(None, max_length=2000)
    moment: str | None = Field(None, max_length=40)
    is_active: bool = False
    fields: list[FormFieldIn] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")

    @field_validator("name", "lang", mode="before")
    @classmethod
    def normalize_name(cls, value: object) -> object:
        return _strip_lower(value)

    @field_validator("title", "version", "description", "moment", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        return _strip_text(value)

    @model_validator(mode="after")
    def validate_field_identity(self) -> "FormDefinitionBase":
        fields = [field.field for field in self.fields]
        if len(fields) != len(set(fields)):
            raise ValueError("Field values must be unique per form")

        orders = [field.order for field in self.fields]
        if len(orders) != len(set(orders)):
            raise ValueError("Field order values must be unique per form")
        return self


class FormDefinitionCreate(FormDefinitionBase):
    pass


class FormDefinitionUpdate(FormDefinitionBase):
    pass


class FormDefinitionTranslateIn(BaseModel):
    source: FormDefinitionCreate
    target_langs: list[str] | None = Field(default=None, min_length=1, max_length=3)
    overwrite_existing: bool = True

    model_config = ConfigDict(extra="forbid")

    @field_validator("target_langs", mode="before")
    @classmethod
    def normalize_target_langs(cls, value: object) -> object:
        if value is None:
            return None
        if isinstance(value, list):
            return [_strip_lower(item) for item in value]
        return value

    @model_validator(mode="after")
    def validate_target_lang_identity(self) -> "FormDefinitionTranslateIn":
        if not self.target_langs:
            return self
        if len(self.target_langs) != len(set(self.target_langs)):
            raise ValueError("Target languages must be unique")
        return self


class FormOptionOut(BaseModel):
    label: str
    value: str
    order: int


class FormFieldOut(BaseModel):
    field: str
    label: str
    type: str
    order: int
    required: bool
    options: list[FormOptionOut]
    config: dict[str, Any] | None = None


class FormDefinitionOut(BaseModel):
    id: uuid.UUID
    name: str
    title: str
    version: str
    lang: str
    description: str | None = None
    moment: str | None = None
    is_active: bool
    fields: list[FormFieldOut]
    created_at: datetime
    updated_at: datetime


class FormDefinitionListOut(BaseModel):
    total: int
    skip: int
    limit: int
    items: list[FormDefinitionOut]


class FormDefinitionTranslateOut(BaseModel):
    source_lang: str
    target_langs: list[str]
    model: str
    items: list[FormDefinitionOut]


class ActiveFormOut(BaseModel):
    definition_id: uuid.UUID
    name: str
    title: str
    version: str
    lang: str
    description: str | None = None
    moment: str | None = None
    fields: list[FormFieldOut]


def form_definition_from_model(model: Any) -> FormDefinitionOut:
    fields = [
        FormFieldOut(
            field=field.field,
            label=field.label,
            type=field.field_type,
            order=field.order,
            required=field.required,
            config=field.config,
            options=[
                FormOptionOut(
                    label=option.label,
                    value=option.value,
                    order=option.order,
                )
                for option in sorted(field.options, key=lambda item: item.order)
            ],
        )
        for field in sorted(model.fields, key=lambda item: item.order)
    ]
    return FormDefinitionOut(
        id=model.id,
        name=model.name,
        title=model.title,
        version=model.version,
        lang=model.lang,
        description=model.description,
        moment=model.moment,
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
        lang=definition.lang,
        description=definition.description,
        moment=definition.moment,
        fields=definition.fields,
    )
