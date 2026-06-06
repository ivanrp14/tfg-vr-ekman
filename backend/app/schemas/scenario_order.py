from pydantic import BaseModel


class ScenarioOrderHeaderOut(BaseModel):
    header: str
    order: list[str]
    mapping: dict[str, str]
