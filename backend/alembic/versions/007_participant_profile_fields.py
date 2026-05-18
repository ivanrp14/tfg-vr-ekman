"""add participant profile fields

Revision ID: 007_participant_profile_fields
Revises: 006_add_ui_scenario
Create Date: 2026-05-17
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "007_participant_profile_fields"
down_revision: Union[str, None] = "006_add_ui_scenario"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("participants", sa.Column("pais", sa.String(length=50), nullable=True))
    op.add_column("participants", sa.Column("ciutat", sa.String(length=80), nullable=True))
    op.add_column("participants", sa.Column("ambit", sa.String(length=50), nullable=True))
    op.add_column("participants", sa.Column("estudis", sa.String(length=50), nullable=True))
    op.add_column("participants", sa.Column("ma_dominant", sa.String(length=20), nullable=True))
    op.add_column("participants", sa.Column("correccio_visual", sa.String(length=30), nullable=True))
    op.add_column("participants", sa.Column("mareig_vr", sa.String(length=30), nullable=True))


def downgrade() -> None:
    op.drop_column("participants", "mareig_vr")
    op.drop_column("participants", "correccio_visual")
    op.drop_column("participants", "ma_dominant")
    op.drop_column("participants", "estudis")
    op.drop_column("participants", "ambit")
    op.drop_column("participants", "ciutat")
    op.drop_column("participants", "pais")
