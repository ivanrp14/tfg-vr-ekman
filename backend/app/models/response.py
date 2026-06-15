import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import Boolean, DateTime, Enum as SAEnum, ForeignKey, Integer, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import EmotionEnum

if TYPE_CHECKING:
    from app.models.image import Image
    from app.models.session import Session


class Response(Base):
    __tablename__ = "responses"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    image_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("images.id", ondelete="RESTRICT"), nullable=False
    )
    trial_order: Mapped[int] = mapped_column(Integer, nullable=False)
    response_emotion: Mapped[EmotionEnum] = mapped_column(
        SAEnum(EmotionEnum, name="emotion_enum", native_enum=True, create_constraint=False),
        nullable=False,
    )
    is_correct: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_repeat: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    reaction_time_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    hand_trajectory_json: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB, nullable=True)
    face_tracking_json: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    session: Mapped["Session"] = relationship(back_populates="responses")
    image: Mapped["Image"] = relationship(back_populates="responses")
