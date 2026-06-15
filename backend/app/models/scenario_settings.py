from sqlalchemy import Enum as SAEnum, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import ScenarioEnum


class ScenarioSettings(Base):
    __tablename__ = "scenario_settings"

    scenario: Mapped[ScenarioEnum] = mapped_column(
        SAEnum(ScenarioEnum, name="scenario_enum", native_enum=True, create_constraint=False),
        primary_key=True,
        nullable=False,
    )
    max_repeated_images: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
