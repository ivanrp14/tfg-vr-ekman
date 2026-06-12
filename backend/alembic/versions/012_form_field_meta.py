"""Add form metadata: description/moment on definitions and config on fields.

Revision ID: 012_form_field_meta
Revises: 011_multilang
Create Date: 2026-06-07

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "012_form_field_meta"
down_revision = "011_multilang"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "form_definitions",
        sa.Column("description", sa.Text(), nullable=True),
    )
    op.add_column(
        "form_definitions",
        sa.Column("moment", sa.String(length=40), nullable=True),
    )
    op.add_column(
        "form_fields",
        sa.Column("config", postgresql.JSONB(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("form_fields", "config")
    op.drop_column("form_definitions", "moment")
    op.drop_column("form_definitions", "description")
