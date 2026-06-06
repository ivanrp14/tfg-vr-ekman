"""dynamic named forms for Unity

Revision ID: 009_dynamic_forms
Revises: 008_catalan_questionnaire_labels
Create Date: 2026-06-01
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "009_dynamic_forms"
down_revision: Union[str, None] = "008_catalan_questionnaire_labels"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "form_definitions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("version", sa.String(length=50), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint("name", "version", name="uq_form_definition_identity"),
    )
    op.create_index("idx_form_definitions_name", "form_definitions", ["name"], unique=False)
    op.execute(
        """
        CREATE UNIQUE INDEX uq_form_active_name
        ON form_definitions (name)
        WHERE is_active;
        """
    )

    op.create_table(
        "form_fields",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("form_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("field", sa.String(length=100), nullable=False),
        sa.Column("label", sa.Text(), nullable=False),
        sa.Column("field_type", sa.String(length=30), nullable=False),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.Column("required", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.ForeignKeyConstraint(["form_id"], ["form_definitions.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("form_id", "field", name="uq_form_field_key"),
        sa.UniqueConstraint("form_id", "ordre", name="uq_form_field_order"),
    )
    op.create_index("idx_form_fields_definition", "form_fields", ["form_id"], unique=False)

    op.create_table(
        "form_options",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("field_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("label", sa.String(length=100), nullable=False),
        sa.Column("value", sa.String(length=100), nullable=False),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["field_id"], ["form_fields.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("field_id", "ordre", name="uq_form_option_order"),
        sa.UniqueConstraint("field_id", "value", name="uq_form_option_value"),
    )
    op.create_index("idx_form_options_field", "form_options", ["field_id"], unique=False)


def downgrade() -> None:
    op.drop_index("idx_form_options_field", table_name="form_options")
    op.drop_table("form_options")
    op.drop_index("idx_form_fields_definition", table_name="form_fields")
    op.drop_table("form_fields")
    op.execute("DROP INDEX IF EXISTS uq_form_active_name;")
    op.drop_index("idx_form_definitions_name", table_name="form_definitions")
    op.drop_table("form_definitions")
