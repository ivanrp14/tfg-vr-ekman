"""add UI scenario

Revision ID: 006_add_ui_scenario
Revises: 005_participant_web_completion
Create Date: 2026-05-17
"""

from typing import Sequence, Union

from alembic import op

revision: str = "006_add_ui_scenario"
down_revision: Union[str, None] = "005_participant_web_completion"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE escenari_enum ADD VALUE IF NOT EXISTS 'ui';")


def downgrade() -> None:
    op.execute("ALTER TABLE sessions ALTER COLUMN escenari DROP DEFAULT;")
    op.execute("UPDATE sessions SET escenari = 'museu'::escenari_enum WHERE escenari = 'ui'::escenari_enum;")
    op.execute("ALTER TYPE escenari_enum RENAME TO escenari_enum_old;")
    op.execute("CREATE TYPE escenari_enum AS ENUM ('museu', 'tensio', 'relaxat');")
    op.execute(
        """
        ALTER TABLE sessions
          ALTER COLUMN escenari TYPE escenari_enum
            USING escenari::text::escenari_enum,
          ALTER COLUMN escenari SET DEFAULT 'museu'::escenari_enum;
        """
    )
    op.execute("DROP TYPE escenari_enum_old;")
