from typing import Literal

from pydantic import BaseModel, field_validator

from app.services.scenario_order_service import VALID_HEADERS

ScenarioOrderMode = Literal["random", "balanced", "fixed"]


class ScenarioOrderSettingsOut(BaseModel):
    scenario_order_mode: ScenarioOrderMode
    scenario_order_fixed_header: str | None
    valid_headers: list[str]


class ScenarioOrderSettingsPatch(BaseModel):
    scenario_order_mode: ScenarioOrderMode
    scenario_order_fixed_header: str | None = None

    @field_validator("scenario_order_fixed_header")
    @classmethod
    def validate_header(cls, v: str | None) -> str | None:
        if v is not None and v not in VALID_HEADERS:
            raise ValueError(f"scenario_order_fixed_header must be one of {list(VALID_HEADERS)}")
        return v


class ScenarioSettingsItemOut(BaseModel):
    escenari: str
    max_imatges_repetides: int


class ScenarioSettingsPatch(BaseModel):
    max_imatges_repetides: int

    @field_validator("max_imatges_repetides")
    @classmethod
    def non_negative(cls, v: int) -> int:
        if v < 0:
            raise ValueError("max_imatges_repetides must be >= 0")
        return v
