"""Add lang column to questionnaire_definitions and form_definitions.

Revision ID: 011_multilang
Revises: 010_scenario_repeats
Create Date: 2026-06-06

"""

from alembic import op
import sqlalchemy as sa

revision = "011_multilang"
down_revision = "010_scenario_repeats"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # --- questionnaire_definitions ---
    op.add_column(
        "questionnaire_definitions",
        sa.Column("lang", sa.String(5), nullable=False, server_default="ca"),
    )
    op.drop_constraint("uq_questionnaire_definition_identity", "questionnaire_definitions")
    op.create_unique_constraint(
        "uq_questionnaire_definition_identity",
        "questionnaire_definitions",
        ["questionnaire_id", "scenario", "mode", "version", "lang"],
    )

    # --- form_definitions ---
    op.add_column(
        "form_definitions",
        sa.Column("lang", sa.String(5), nullable=False, server_default="ca"),
    )
    op.drop_constraint("uq_form_definition_identity", "form_definitions")
    op.create_unique_constraint(
        "uq_form_definition_identity",
        "form_definitions",
        ["name", "version", "lang"],
    )


def downgrade() -> None:
    op.drop_constraint("uq_form_definition_identity", "form_definitions")
    op.create_unique_constraint(
        "uq_form_definition_identity",
        "form_definitions",
        ["name", "version"],
    )
    op.drop_column("form_definitions", "lang")

    op.drop_constraint("uq_questionnaire_definition_identity", "questionnaire_definitions")
    op.create_unique_constraint(
        "uq_questionnaire_definition_identity",
        "questionnaire_definitions",
        ["questionnaire_id", "scenario", "mode", "version"],
    )
    op.drop_column("questionnaire_definitions", "lang")
