"""enforce one session and one form response per participant session

Revision ID: 017_single_session
Revises: 016_english_domain_names
Create Date: 2026-06-14
"""

from alembic import op


revision = "017_single_session"
down_revision = "016_english_domain_names"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        WITH ranked_sessions AS (
          SELECT
            id,
            row_number() OVER (
              PARTITION BY participant_id
              ORDER BY started_at DESC NULLS LAST, id DESC
            ) AS rn
          FROM sessions
        ),
        old_sessions AS (
          SELECT id FROM ranked_sessions WHERE rn > 1
        )
        DELETE FROM responses
        WHERE session_id IN (SELECT id FROM old_sessions);
        """
    )
    op.execute(
        """
        WITH ranked_sessions AS (
          SELECT
            id,
            row_number() OVER (
              PARTITION BY participant_id
              ORDER BY started_at DESC NULLS LAST, id DESC
            ) AS rn
          FROM sessions
        ),
        old_sessions AS (
          SELECT id FROM ranked_sessions WHERE rn > 1
        )
        DELETE FROM form_responses
        WHERE session_id IN (SELECT id FROM old_sessions);
        """
    )
    op.execute(
        """
        WITH ranked_sessions AS (
          SELECT
            id,
            row_number() OVER (
              PARTITION BY participant_id
              ORDER BY started_at DESC NULLS LAST, id DESC
            ) AS rn
          FROM sessions
        )
        DELETE FROM sessions
        WHERE id IN (SELECT id FROM ranked_sessions WHERE rn > 1);
        """
    )
    op.execute(
        """
        WITH ranked_forms AS (
          SELECT
            id,
            row_number() OVER (
              PARTITION BY session_id
              ORDER BY created_at DESC NULLS LAST, id DESC
            ) AS rn
          FROM form_responses
        )
        DELETE FROM form_responses
        WHERE id IN (SELECT id FROM ranked_forms WHERE rn > 1);
        """
    )

    op.create_unique_constraint(
        "uq_sessions_participant_id",
        "sessions",
        ["participant_id"],
    )
    op.create_unique_constraint(
        "uq_form_responses_session_id",
        "form_responses",
        ["session_id"],
    )


def downgrade() -> None:
    op.drop_constraint("uq_form_responses_session_id", "form_responses", type_="unique")
    op.drop_constraint("uq_sessions_participant_id", "sessions", type_="unique")
