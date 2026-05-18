"""dynamic questionnaire definitions for Unity VR

Revision ID: 004_dynamic_questionnaires
Revises: 003_replace_forest_with_relaxed
Create Date: 2026-05-09
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "004_dynamic_questionnaires"
down_revision: Union[str, None] = "003_replace_forest_with_relaxed"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "questionnaire_definitions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("questionnaire_id", sa.String(length=100), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("version", sa.String(length=50), nullable=False),
        sa.Column("scenario", sa.String(length=50), nullable=False),
        sa.Column("mode", sa.String(length=50), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint(
            "questionnaire_id",
            "scenario",
            "mode",
            "version",
            name="uq_questionnaire_definition_identity",
        ),
    )
    op.create_index(
        "idx_questionnaire_definitions_scenario",
        "questionnaire_definitions",
        ["scenario"],
        unique=False,
    )
    op.create_index(
        "idx_questionnaire_definitions_mode",
        "questionnaire_definitions",
        ["mode"],
        unique=False,
    )
    op.execute(
        """
        CREATE UNIQUE INDEX uq_questionnaire_active_scenario_mode
        ON questionnaire_definitions (scenario, mode)
        WHERE is_active;
        """
    )

    op.create_table(
        "questionnaire_questions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("questionnaire_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("question_id", sa.String(length=100), nullable=False),
        sa.Column("field", sa.String(length=100), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["questionnaire_id"],
            ["questionnaire_definitions.id"],
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("questionnaire_id", "question_id", name="uq_questionnaire_question_id"),
        sa.UniqueConstraint("questionnaire_id", "ordre", name="uq_questionnaire_question_order"),
    )
    op.create_index(
        "idx_questionnaire_questions_definition",
        "questionnaire_questions",
        ["questionnaire_id"],
        unique=False,
    )

    op.create_table(
        "questionnaire_options",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("question_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("label", sa.String(length=100), nullable=False),
        sa.Column("value", sa.String(length=100), nullable=False),
        sa.Column("numeric_value", sa.Float(), nullable=True),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["question_id"],
            ["questionnaire_questions.id"],
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("question_id", "ordre", name="uq_questionnaire_option_order"),
    )
    op.create_index(
        "idx_questionnaire_options_question",
        "questionnaire_options",
        ["question_id"],
        unique=False,
    )

    op.execute(
        """
        WITH q AS (
          INSERT INTO questionnaire_definitions
            (id, questionnaire_id, title, version, scenario, mode, is_active)
          VALUES
            (gen_random_uuid(), 'baseline-vr', 'Cuestionario inicial VR', '1', 'museu', 'vr', true)
          RETURNING id
        ),
        arousal AS (
          INSERT INTO questionnaire_questions
            (id, questionnaire_id, question_id, field, title, ordre)
          SELECT gen_random_uuid(), q.id, 'arousal', 'activacio', 'Nivel de activacion', 1
          FROM q
          RETURNING id
        ),
        valence AS (
          INSERT INTO questionnaire_questions
            (id, questionnaire_id, question_id, field, title, ordre)
          SELECT gen_random_uuid(), q.id, 'valence', 'valencia', 'Valencia emocional', 2
          FROM q
          RETURNING id
        )
        INSERT INTO questionnaire_options (id, question_id, label, value, numeric_value, ordre)
        SELECT gen_random_uuid(), arousal.id, gs.value::text, gs.value::text, gs.value::float, gs.value
        FROM arousal, generate_series(1, 5) AS gs(value)
        UNION ALL
        SELECT gen_random_uuid(), valence.id, gs.value::text, gs.value::text, gs.value::float, gs.value
        FROM valence, generate_series(1, 5) AS gs(value);
        """
    )


def downgrade() -> None:
    op.drop_index("idx_questionnaire_options_question", table_name="questionnaire_options")
    op.drop_table("questionnaire_options")
    op.drop_index("idx_questionnaire_questions_definition", table_name="questionnaire_questions")
    op.drop_table("questionnaire_questions")
    op.execute("DROP INDEX IF EXISTS uq_questionnaire_active_scenario_mode;")
    op.drop_index("idx_questionnaire_definitions_mode", table_name="questionnaire_definitions")
    op.drop_index("idx_questionnaire_definitions_scenario", table_name="questionnaire_definitions")
    op.drop_table("questionnaire_definitions")
