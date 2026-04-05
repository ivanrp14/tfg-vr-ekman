from app.core.exceptions import AppError
from app.models.enums import EscenariEnum

_SCENARIO_ALIASES: dict[str, EscenariEnum] = {
    "museu": EscenariEnum.museu,
    "museum": EscenariEnum.museu,
    "bosc": EscenariEnum.bosc,
    "forest": EscenariEnum.bosc,
    "tensio": EscenariEnum.tensio,
    "tension": EscenariEnum.tensio,
}


def parse_scenario(value: str) -> EscenariEnum:
    key = value.strip().lower()
    if key not in _SCENARIO_ALIASES:
        raise AppError(
            "INVALID_SCENARIO",
            f"Unknown scenario: {value}. Use museu|bosc|tensio or museum|forest|tension.",
            status_code=400,
        )
    return _SCENARIO_ALIASES[key]


def scenario_to_api_slug(e: EscenariEnum) -> str:
    return {EscenariEnum.museu: "museum", EscenariEnum.bosc: "forest", EscenariEnum.tensio: "tension"}[e]


def parse_scenario_optional(value: str | None) -> EscenariEnum | None:
    if value is None or value == "":
        return None
    return parse_scenario(value)
