import uuid

from pydantic import BaseModel


class ScenarioOrderHeaderOut(BaseModel):
    header: str
    order: list[str]
    mapping: dict[str, str]


class ScenarioOrderByCodeOut(BaseModel):
    participant_id: uuid.UUID
    codi: str
    header: str
    order: list[str]
    mapping: dict[str, str]
