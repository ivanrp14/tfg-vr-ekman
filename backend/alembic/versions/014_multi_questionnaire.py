"""Allow multiple questionnaires per session.

Drops the unique constraint on questionari_previ.session_id so a single
session can store several form submissions (pre / post-scenario / final).
Duplicate submissions of the same form are prevented at the application
layer (keyed by form/questionnaire name).

Revision ID: 014_multi_questionnaire
Revises: 013_active_lang_idx
Create Date: 2026-06-08

"""

from alembic import op

revision = "014_multi_questionnaire"
down_revision = "013_active_lang_idx"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE questionari_previ DROP CONSTRAINT IF EXISTS uq_questionari_previ_session_id;")
    op.execute("DROP INDEX IF EXISTS uq_questionari_previ_session_id;")
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_questionari_previ_session_id ON questionari_previ (session_id);"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_questionari_previ_session_id;")
    op.execute(
        "ALTER TABLE questionari_previ "
        "ADD CONSTRAINT uq_questionari_previ_session_id UNIQUE (session_id);"
    )
