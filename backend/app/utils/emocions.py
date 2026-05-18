from app.models.enums import EmotionEnum, ScenarioEnum

ALLOWED_EMOTIONS = frozenset(e.value for e in EmotionEnum)
ALLOWED_SCENARIOS = frozenset(e.value for e in ScenarioEnum)

SESSION_STATUS_VALUES = frozenset({"activa", "completada", "error", "interrompuda"})


def normalize_emotion(value: str) -> str:
    return value.strip().lower()


def validate_emotion(value: str) -> EmotionEnum:
    normalized = normalize_emotion(value)
    try:
        return EmotionEnum(normalized)
    except ValueError as e:
        raise ValueError(f"emotion not allowed: {value}") from e


EMOCIONS_PERMESSAS = ALLOWED_EMOTIONS
ESCENARIS_PERMESSOS = ALLOWED_SCENARIOS
ESTATS_SESSIO = SESSION_STATUS_VALUES
normalitza_emocio = normalize_emotion
valida_emocio = validate_emotion
