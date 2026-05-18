from enum import Enum


class ScenarioEnum(str, Enum):
    museu = "museu"
    tensio = "tensio"
    relaxat = "relaxat"
    ui = "ui"


class EmotionEnum(str, Enum):
    alegria = "alegria"
    tristesa = "tristesa"
    por = "por"
    enfado = "enfado"
    sorpresa = "sorpresa"
    fastig = "fastig"
    neutral = "neutral"


EscenariEnum = ScenarioEnum
EmocioEnum = EmotionEnum
