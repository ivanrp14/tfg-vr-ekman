from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class AppSettings(Base):
    """Single-row global application settings (id is always 1)."""

    __tablename__ = "app_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    # 'random' | 'balanced' | 'fixed'
    scenario_order_mode: Mapped[str] = mapped_column(String(20), nullable=False, default="balanced")
    # Only used when mode == 'fixed'
    scenario_order_fixed_header: Mapped[str | None] = mapped_column(String(3), nullable=True)
