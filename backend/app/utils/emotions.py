from app.models.enums import EmotionEnum, ScenarioEnum

ALLOWED_EMOTIONS = frozenset(e.value for e in EmotionEnum)
ALLOWED_SCENARIOS = frozenset(e.value for e in ScenarioEnum)

SESSION_STATUS_VALUES = frozenset({"active", "completed", "error", "interrupted"})


def normalize_emotion(value: str) -> str:
    return value.strip().lower()


def validate_emotion(value: str) -> EmotionEnum:
    normalized = normalize_emotion(value)
    try:
        return EmotionEnum(normalized)
    except ValueError as e:
        raise ValueError(f"emotion not allowed: {value}") from e
