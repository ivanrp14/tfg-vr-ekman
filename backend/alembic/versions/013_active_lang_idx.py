"""Make 'active' partial unique indexes language-aware.

Allows one active form per (name, lang) and one active questionnaire per
(scenario, mode, lang), so the same instrument can be active in ca/es/en.

Revision ID: 013_active_lang_idx
Revises: 012_form_field_meta
Create Date: 2026-06-07

"""

from alembic import op

revision = "013_active_lang_idx"
down_revision = "012_form_field_meta"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("DROP INDEX IF EXISTS uq_form_active_name;")
    op.execute(
        """
        CREATE UNIQUE INDEX uq_form_active_name
        ON form_definitions (name, lang)
        WHERE is_active;
        """
    )

    op.execute("DROP INDEX IF EXISTS uq_questionnaire_active_scenario_mode;")
    op.execute(
        """
        CREATE UNIQUE INDEX uq_questionnaire_active_scenario_mode
        ON questionnaire_definitions (scenario, mode, lang)
        WHERE is_active;
        """
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS uq_form_active_name;")
    op.execute(
        """
        CREATE UNIQUE INDEX uq_form_active_name
        ON form_definitions (name)
        WHERE is_active;
        """
    )

    op.execute("DROP INDEX IF EXISTS uq_questionnaire_active_scenario_mode;")
    op.execute(
        """
        CREATE UNIQUE INDEX uq_questionnaire_active_scenario_mode
        ON questionnaire_definitions (scenario, mode)
        WHERE is_active;
        """
    )
