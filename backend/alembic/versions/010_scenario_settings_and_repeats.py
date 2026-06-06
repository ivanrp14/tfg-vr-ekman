"""scenario settings, app settings, repeat columns

Revision ID: 010_scenario_settings_and_repeats
Revises: 009_dynamic_forms
Create Date: 2026-06-06
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "010_scenario_settings_and_repeats"
down_revision: Union[str, None] = "009_dynamic_forms"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Per-scenario settings (max repeated images, etc.)
    op.create_table(
        "scenario_settings",
        sa.Column(
            "escenari",
            postgresql.ENUM(
                "museu", "tensio", "relaxat",
                name="escenari_enum",
                create_type=False,
            ),
            primary_key=True,
            nullable=False,
        ),
        sa.Column(
            "max_imatges_repetides",
            sa.Integer(),
            nullable=False,
            server_default=sa.text("0"),
        ),
    )

    # Seed the three VR scenarios (not ui)
    op.execute(
        """
        INSERT INTO scenario_settings (escenari, max_imatges_repetides)
        VALUES ('museu', 0), ('tensio', 0), ('relaxat', 0)
        ON CONFLICT (escenari) DO NOTHING;
        """
    )

    # Global application settings (single-row)
    op.create_table(
        "app_settings",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column(
            "scenario_order_mode",
            sa.String(length=20),
            nullable=False,
            server_default=sa.text("'balanced'"),
        ),
        sa.Column(
            "scenario_order_fixed_header",
            sa.String(length=3),
            nullable=True,
        ),
    )

    # Seed the single row
    op.execute(
        """
        INSERT INTO app_settings (id, scenario_order_mode, scenario_order_fixed_header)
        VALUES (1, 'balanced', NULL)
        ON CONFLICT (id) DO NOTHING;
        """
    )

    # Add repeticions_ordre column to sessions (positions that are repeats)
    op.add_column(
        "sessions",
        sa.Column(
            "repeticions_ordre",
            postgresql.ARRAY(sa.Integer()),
            nullable=True,
        ),
    )

    # Add es_repeticio column to respostes
    op.add_column(
        "respostes",
        sa.Column(
            "es_repeticio",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )


def downgrade() -> None:
    op.drop_column("respostes", "es_repeticio")
    op.drop_column("sessions", "repeticions_ordre")
    op.drop_table("app_settings")
    op.drop_table("scenario_settings")
