"""replace forest scenario with relaxed

Revision ID: 003_replace_forest_with_relaxed
Revises: 002_postgres_enums
Create Date: 2026-04-14
"""

from typing import Sequence, Union

from alembic import op

revision: str = "003_replace_forest_with_relaxed"
down_revision: Union[str, None] = "002_enums"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'bosc' TO 'relaxat';")


def downgrade() -> None:
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'relaxat' TO 'bosc';")
