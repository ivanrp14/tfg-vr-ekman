from app.models.enums import EmocioEnum, EscenariEnum

EMOCIONS_PERMESSAS = frozenset(e.value for e in EmocioEnum)
ESCENARIS_PERMESSOS = frozenset(e.value for e in EscenariEnum)

ESTATS_SESSIO = frozenset({"activa", "completada", "error", "interrompuda"})


def normalitza_emocio(value: str) -> str:
    return value.strip().lower()


def valida_emocio(value: str) -> EmocioEnum:
    n = normalitza_emocio(value)
    try:
        return EmocioEnum(n)
    except ValueError as e:
        raise ValueError(f"emocio no permesa: {value}") from e
