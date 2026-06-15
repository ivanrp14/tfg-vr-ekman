import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Enum as SAEnum, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import EmotionEnum

if TYPE_CHECKING:
    from app.models.response import Response


class Image(Base):
    __tablename__ = "images"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    emotion: Mapped[EmotionEnum] = mapped_column(
        SAEnum(EmotionEnum, name="emotion_enum", native_enum=True, create_constraint=False),
        nullable=False,
    )
    kind: Mapped[str] = mapped_column(String(20), nullable=False, default="real")
    identity: Mapped[str | None] = mapped_column(String(50), nullable=True)
    file_path: Mapped[str] = mapped_column(String(255), nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    responses: Mapped[list["Response"]] = relationship(back_populates="image")
