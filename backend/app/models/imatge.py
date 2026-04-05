import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Enum as SAEnum, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import EmocioEnum

if TYPE_CHECKING:
    from app.models.resposta import Resposta


class Imatge(Base):
    __tablename__ = "imatges"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    codi: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    emocio: Mapped[EmocioEnum] = mapped_column(
        SAEnum(EmocioEnum, name="emocio_enum", native_enum=True, create_constraint=False),
        nullable=False,
    )
    tipus: Mapped[str] = mapped_column(String(20), nullable=False, default="real")
    identitat: Mapped[str | None] = mapped_column(String(50), nullable=True)
    ruta_fitxer: Mapped[str] = mapped_column(String(255), nullable=False)
    activa: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    respostes: Mapped[list["Resposta"]] = relationship(back_populates="imatge")
