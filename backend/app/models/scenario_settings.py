from sqlalchemy import Enum as SAEnum, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import ScenarioEnum


class ScenarioSettings(Base):
    __tablename__ = "scenario_settings"

    escenari: Mapped[ScenarioEnum] = mapped_column(
        SAEnum(ScenarioEnum, name="escenari_enum", native_enum=True, create_constraint=False),
        primary_key=True,
        nullable=False,
    )
    max_imatges_repetides: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
