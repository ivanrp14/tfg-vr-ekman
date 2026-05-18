import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.session import Session


class Participant(Base):
    __tablename__ = "participants"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    codi: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    edat: Mapped[int | None] = mapped_column(Integer, nullable=True)
    genere: Mapped[str | None] = mapped_column(String(20), nullable=True)
    origen: Mapped[str | None] = mapped_column(String(100), nullable=True)
    pais: Mapped[str | None] = mapped_column(String(50), nullable=True)
    ciutat: Mapped[str | None] = mapped_column(String(80), nullable=True)
    ambit: Mapped[str | None] = mapped_column(String(50), nullable=True)
    estudis: Mapped[str | None] = mapped_column(String(50), nullable=True)
    exp_vr: Mapped[str | None] = mapped_column(String(20), nullable=True)
    exp_vr_hores: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ma_dominant: Mapped[str | None] = mapped_column(String(20), nullable=True)
    correccio_visual: Mapped[str | None] = mapped_column(String(30), nullable=True)
    mareig_vr: Mapped[str | None] = mapped_column(String(30), nullable=True)
    creat_a: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    sessions: Mapped[list["Session"]] = relationship(back_populates="participant")
