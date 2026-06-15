import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import ScenarioEnum

if TYPE_CHECKING:
    from app.models.form_response import FormResponse
    from app.models.participant import Participant
    from app.models.response import Response


class Session(Base):
    __tablename__ = "sessions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    participant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), nullable=False
    )
    scenario: Mapped[ScenarioEnum] = mapped_column(
        SAEnum(ScenarioEnum, name="scenario_enum", native_enum=True, create_constraint=False),
        nullable=False,
        default=ScenarioEnum.museum,
    )
    image_order: Mapped[list[uuid.UUID]] = mapped_column(ARRAY(UUID(as_uuid=True)), nullable=False)
    repeat_order: Mapped[list[int] | None] = mapped_column(ARRAY(Integer()), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="active")
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    participant: Mapped["Participant"] = relationship(back_populates="sessions")
    form_responses: Mapped[list["FormResponse"]] = relationship(
        back_populates="session", order_by="FormResponse.created_at"
    )
    responses: Mapped[list["Response"]] = relationship(back_populates="session")
