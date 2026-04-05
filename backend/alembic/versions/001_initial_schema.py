"""initial schema: participants, imatges, sessions, questionari_previ, respostes + encert trigger + indexes

Note: PostgreSQL does not allow GENERATED STORED columns to reference other tables.
`respostes.encert` is computed in the database BEFORE INSERT/UPDATE via trigger,
equivalent to comparing emocio_resposta with imatges.emocio for the FK row.

Revision ID: 001_initial
Revises:
Create Date: 2026-04-05

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "participants",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("codi", sa.String(length=20), nullable=False),
        sa.Column("edat", sa.Integer(), nullable=True),
        sa.Column("genere", sa.String(length=20), nullable=True),
        sa.Column("origen", sa.String(length=100), nullable=True),
        sa.Column("exp_vr", sa.String(length=20), nullable=True),
        sa.Column("exp_vr_hores", sa.Integer(), nullable=True),
        sa.Column("creat_a", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint("codi", name="uq_participants_codi"),
    )
    op.create_table(
        "imatges",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("codi", sa.String(length=50), nullable=False),
        sa.Column("emocio", sa.String(length=20), nullable=False),
        sa.Column("tipus", sa.String(length=20), server_default=sa.text("'real'"), nullable=False),
        sa.Column("identitat", sa.String(length=50), nullable=True),
        sa.Column("ruta_fitxer", sa.String(length=255), nullable=False),
        sa.Column("activa", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.UniqueConstraint("codi", name="uq_imatges_codi"),
    )
    op.create_table(
        "sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("participant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("escenari", sa.String(length=50), server_default=sa.text("'museu'"), nullable=False),
        sa.Column("ordre_imatges", postgresql.ARRAY(postgresql.UUID(as_uuid=True)), nullable=False),
        sa.Column("estat", sa.String(length=20), server_default=sa.text("'activa'"), nullable=False),
        sa.Column("inici_a", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("fi_a", sa.DateTime(timezone=True), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["participant_id"], ["participants.id"], ondelete="CASCADE"),
    )
    op.create_table(
        "questionari_previ",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("respostes_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("creat_a", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["session_id"], ["sessions.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("session_id", name="uq_questionari_previ_session_id"),
    )
    op.create_table(
        "respostes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("imatge_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.Column("emocio_resposta", sa.String(length=20), nullable=False),
        sa.Column("encert", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("temps_reaccio_ms", sa.Integer(), nullable=False),
        sa.Column("trajectoria_ma_json", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("face_tracking_json", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("creat_a", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["imatge_id"], ["imatges.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["session_id"], ["sessions.id"], ondelete="CASCADE"),
    )

    op.execute(
        """
        CREATE OR REPLACE FUNCTION set_resposta_encert() RETURNS trigger AS $$
        DECLARE
          img_emocio text;
        BEGIN
          SELECT lower(trim(emocio)) INTO img_emocio FROM imatges WHERE id = NEW.imatge_id;
          IF img_emocio IS NULL THEN
            RAISE EXCEPTION 'imatge_id not found';
          END IF;
          NEW.encert := lower(trim(NEW.emocio_resposta)) = img_emocio;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
        """
    )
    op.execute(
        """
        CREATE TRIGGER trg_respostes_encert
        BEFORE INSERT OR UPDATE OF emocio_resposta, imatge_id ON respostes
        FOR EACH ROW EXECUTE PROCEDURE set_resposta_encert();
        """
    )

    op.create_index("idx_respostes_session", "respostes", ["session_id"], unique=False)
    op.create_index("idx_respostes_imatge", "respostes", ["imatge_id"], unique=False)
    op.create_index("idx_respostes_encert", "respostes", ["encert"], unique=False)
    op.create_index("idx_sessions_participant", "sessions", ["participant_id"], unique=False)
    op.create_index("idx_sessions_escenari", "sessions", ["escenari"], unique=False)

    op.execute(
        """
        INSERT INTO imatges (id, codi, emocio, tipus, identitat, ruta_fitxer, activa)
        VALUES
          (gen_random_uuid(), 'DEMO_ALEGRIA', 'alegria', 'real', 'demo', 'demo_alegria.jpg', true),
          (gen_random_uuid(), 'DEMO_TRISTESA', 'tristesa', 'real', 'demo', 'demo_tristesa.jpg', true),
          (gen_random_uuid(), 'DEMO_POR', 'por', 'real', 'demo', 'demo_por.jpg', true),
          (gen_random_uuid(), 'DEMO_ENFADO', 'enfado', 'real', 'demo', 'demo_enfado.jpg', true),
          (gen_random_uuid(), 'DEMO_SORPRESA', 'sorpresa', 'real', 'demo', 'demo_sorpresa.jpg', true),
          (gen_random_uuid(), 'DEMO_NEUTRAL', 'neutral', 'real', 'demo', 'demo_neutral.jpg', true)
        ON CONFLICT (codi) DO NOTHING;
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_respostes_encert ON respostes;")
    op.execute("DROP FUNCTION IF EXISTS set_resposta_encert();")
    op.drop_index("idx_sessions_escenari", table_name="sessions")
    op.drop_index("idx_sessions_participant", table_name="sessions")
    op.drop_index("idx_respostes_encert", table_name="respostes")
    op.drop_index("idx_respostes_imatge", table_name="respostes")
    op.drop_index("idx_respostes_session", table_name="respostes")
    op.drop_table("respostes")
    op.drop_table("questionari_previ")
    op.drop_table("sessions")
    op.drop_table("imatges")
    op.drop_table("participants")
