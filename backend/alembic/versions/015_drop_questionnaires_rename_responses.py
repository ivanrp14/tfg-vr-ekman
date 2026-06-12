"""Drop questionnaire definition tables and rename questionari_previ to form_responses.

Questionnaire definitions are replaced by dynamic forms (form_definitions).
The response store questionari_previ is renamed to form_responses to match the
new naming convention; existing data is preserved.

Revision ID: 015_drop_questionnaires_rename_responses
Revises: 014_multi_questionnaire
Create Date: 2026-06-09

"""

from alembic import op

revision = "015_drop_quest_rename_resp"
down_revision = "014_multi_questionnaire"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ------------------------------------------------------------------ #
    # 1. Drop questionnaire definition tables (cascade handles FK children)
    # ------------------------------------------------------------------ #
    op.execute("DROP INDEX IF EXISTS idx_questionnaire_options_question;")
    op.execute("DROP TABLE IF EXISTS questionnaire_options;")

    op.execute("DROP INDEX IF EXISTS idx_questionnaire_questions_definition;")
    op.execute("DROP TABLE IF EXISTS questionnaire_questions;")

    op.execute("DROP INDEX IF EXISTS uq_questionnaire_active_scenario_mode;")
    op.execute("DROP INDEX IF EXISTS idx_questionnaire_definitions_scenario;")
    op.execute("DROP INDEX IF EXISTS idx_questionnaire_definitions_mode;")
    op.execute("DROP TABLE IF EXISTS questionnaire_definitions;")

    # ------------------------------------------------------------------ #
    # 2. Rename questionari_previ -> form_responses
    # ------------------------------------------------------------------ #
    op.execute("ALTER TABLE questionari_previ RENAME TO form_responses;")

    # Rename primary key index
    op.execute(
        "ALTER INDEX questionari_previ_pkey RENAME TO form_responses_pkey;"
    )

    # Rename the non-unique session_id index created in migration 014
    op.execute(
        "ALTER INDEX IF EXISTS ix_questionari_previ_session_id "
        "RENAME TO ix_form_responses_session_id;"
    )

    # Rename the foreign key constraint on session_id
    op.execute(
        "ALTER TABLE form_responses "
        "RENAME CONSTRAINT questionari_previ_session_id_fkey "
        "TO form_responses_session_id_fkey;"
    )


def downgrade() -> None:
    # ------------------------------------------------------------------ #
    # 1. Rename form_responses back to questionari_previ
    # ------------------------------------------------------------------ #
    op.execute("ALTER TABLE form_responses RENAME TO questionari_previ;")
    op.execute(
        "ALTER INDEX form_responses_pkey RENAME TO questionari_previ_pkey;"
    )
    op.execute(
        "ALTER INDEX IF EXISTS ix_form_responses_session_id "
        "RENAME TO ix_questionari_previ_session_id;"
    )
    op.execute(
        "ALTER TABLE questionari_previ "
        "RENAME CONSTRAINT form_responses_session_id_fkey "
        "TO questionari_previ_session_id_fkey;"
    )

    # ------------------------------------------------------------------ #
    # 2. Recreate questionnaire definition tables (structure only, no data)
    # ------------------------------------------------------------------ #
    import sqlalchemy as sa
    from sqlalchemy.dialects import postgresql

    op.create_table(
        "questionnaire_definitions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("questionnaire_id", sa.String(length=100), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("version", sa.String(length=50), nullable=False),
        sa.Column("scenario", sa.String(length=50), nullable=False),
        sa.Column("mode", sa.String(length=50), nullable=False),
        sa.Column("lang", sa.String(length=5), nullable=False, server_default="ca"),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint(
            "questionnaire_id", "scenario", "mode", "version", "lang",
            name="uq_questionnaire_definition_identity",
        ),
    )
    op.execute(
        "CREATE UNIQUE INDEX uq_questionnaire_active_scenario_mode "
        "ON questionnaire_definitions (scenario, mode, lang) WHERE is_active;"
    )
    op.create_index("idx_questionnaire_definitions_scenario", "questionnaire_definitions", ["scenario"])
    op.create_index("idx_questionnaire_definitions_mode", "questionnaire_definitions", ["mode"])

    op.create_table(
        "questionnaire_questions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("questionnaire_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("question_id", sa.String(length=100), nullable=False),
        sa.Column("field", sa.String(length=100), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["questionnaire_id"], ["questionnaire_definitions.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("questionnaire_id", "question_id", name="uq_questionnaire_question_id"),
        sa.UniqueConstraint("questionnaire_id", "ordre", name="uq_questionnaire_question_order"),
    )
    op.create_index("idx_questionnaire_questions_definition", "questionnaire_questions", ["questionnaire_id"])

    op.create_table(
        "questionnaire_options",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("question_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("label", sa.String(length=100), nullable=False),
        sa.Column("value", sa.String(length=100), nullable=False),
        sa.Column("numeric_value", sa.Float(), nullable=True),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["question_id"], ["questionnaire_questions.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("question_id", "ordre", name="uq_questionnaire_option_order"),
    )
    op.create_index("idx_questionnaire_options_question", "questionnaire_options", ["question_id"])
