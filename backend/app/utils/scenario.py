from app.core.exceptions import AppError
from app.models.enums import ScenarioEnum

_SCENARIO_ALIASES: dict[str, ScenarioEnum] = {
    "museu": ScenarioEnum.museu,
    "museum": ScenarioEnum.museu,
    "tensio": ScenarioEnum.tensio,
    "tension": ScenarioEnum.tensio,
    "relaxat": ScenarioEnum.relaxat,
    "relaxed": ScenarioEnum.relaxat,
    "relaxatm": ScenarioEnum.relaxat,
    "ui": ScenarioEnum.ui,
    "sense_vr": ScenarioEnum.ui,
    "no_vr": ScenarioEnum.ui,
    "non_vr": ScenarioEnum.ui,
}


def parse_scenario(value: str) -> ScenarioEnum:
    key = value.strip().lower()
    if key not in _SCENARIO_ALIASES:
        raise AppError(
            "INVALID_SCENARIO",
            f"Unknown scenario: {value}. Use museu|tensio|relaxat|ui or museum|tension|relaxed.",
            status_code=400,
        )
    return _SCENARIO_ALIASES[key]


def scenario_to_api_slug(scenario: ScenarioEnum) -> str:
    return {
        ScenarioEnum.museu: "museum",
        ScenarioEnum.tensio: "tension",
        ScenarioEnum.relaxat: "relaxed",
        ScenarioEnum.ui: "ui",
    }[scenario]


def parse_scenario_optional(value: str | None) -> ScenarioEnum | None:
    if value is None or value == "":
        return None
    return parse_scenario(value)
