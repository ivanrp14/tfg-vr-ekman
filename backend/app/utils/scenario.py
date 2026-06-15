from app.core.exceptions import AppError
from app.models.enums import ScenarioEnum

_SCENARIO_ALIASES: dict[str, ScenarioEnum] = {
    "museum": ScenarioEnum.museum,
    "tension": ScenarioEnum.tension,
    "relaxed": ScenarioEnum.relaxed,
    "ui": ScenarioEnum.ui,
    "no_vr": ScenarioEnum.ui,
    "non_vr": ScenarioEnum.ui,
}


def parse_scenario(value: str) -> ScenarioEnum:
    key = value.strip().lower()
    if key not in _SCENARIO_ALIASES:
        raise AppError(
            "INVALID_SCENARIO",
            f"Unknown scenario: {value}. Use museum|tension|relaxed|ui.",
            status_code=400,
        )
    return _SCENARIO_ALIASES[key]


def scenario_to_api_slug(scenario: ScenarioEnum) -> str:
    return {
        ScenarioEnum.museum: "museum",
        ScenarioEnum.tension: "tension",
        ScenarioEnum.relaxed: "relaxed",
        ScenarioEnum.ui: "ui",
    }[scenario]


def parse_scenario_optional(value: str | None) -> ScenarioEnum | None:
    if value is None or value == "":
        return None
    return parse_scenario(value)
