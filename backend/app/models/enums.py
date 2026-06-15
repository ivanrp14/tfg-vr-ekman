from enum import Enum


class ScenarioEnum(str, Enum):
    museum = "museum"
    tension = "tension"
    relaxed = "relaxed"
    ui = "ui"


class EmotionEnum(str, Enum):
    joy = "joy"
    sadness = "sadness"
    fear = "fear"
    anger = "anger"
    surprise = "surprise"
    disgust = "disgust"
    neutral = "neutral"
