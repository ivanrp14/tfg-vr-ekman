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
    from app.models.resposta import Resposta


class Session(Base):
    __tablename__ = "sessions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    participant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("participants.id", ondelete="CASCADE"), nullable=False
    )
    escenari: Mapped[ScenarioEnum] = mapped_column(
        SAEnum(ScenarioEnum, name="escenari_enum", native_enum=True, create_constraint=False),
        nullable=False,
        default=ScenarioEnum.museu,
    )
    ordre_imatges: Mapped[list[uuid.UUID]] = mapped_column(ARRAY(UUID(as_uuid=True)), nullable=False)
    repeticions_ordre: Mapped[list[int] | None] = mapped_column(ARRAY(Integer()), nullable=True)
    estat: Mapped[str] = mapped_column(String(20), nullable=False, default="activa")
    inici_a: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    fi_a: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    participant: Mapped["Participant"] = relationship(back_populates="sessions")
    form_responses: Mapped[list["FormResponse"]] = relationship(
        back_populates="session", order_by="FormResponse.creat_a"
    )
    respostes: Mapped[list["Resposta"]] = relationship(back_populates="session")
