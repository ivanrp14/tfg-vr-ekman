import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import Boolean, DateTime, Enum as SAEnum, ForeignKey, Integer, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import EmocioEnum

if TYPE_CHECKING:
    from app.models.imatge import Imatge
    from app.models.session import Session


class Resposta(Base):
    __tablename__ = "respostes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    imatge_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("imatges.id", ondelete="RESTRICT"), nullable=False
    )
    ordre: Mapped[int] = mapped_column(Integer, nullable=False)
    emocio_resposta: Mapped[EmocioEnum] = mapped_column(
        SAEnum(EmocioEnum, name="emocio_enum", native_enum=True, create_constraint=False),
        nullable=False,
    )
    encert: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    es_repeticio: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    temps_reaccio_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    trajectoria_ma_json: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB, nullable=True)
    face_tracking_json: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    creat_a: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    session: Mapped["Session"] = relationship(back_populates="respostes")
    imatge: Mapped["Imatge"] = relationship(back_populates="respostes")
