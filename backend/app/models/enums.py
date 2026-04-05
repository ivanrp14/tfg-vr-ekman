from enum import Enum


class EscenariEnum(str, Enum):
    museu = "museu"
    bosc = "bosc"
    tensio = "tensio"


class EmocioEnum(str, Enum):
    alegria = "alegria"
    tristesa = "tristesa"
    por = "por"
    enfado = "enfado"
    sorpresa = "sorpresa"
    fastig = "fastig"
    neutral = "neutral"
