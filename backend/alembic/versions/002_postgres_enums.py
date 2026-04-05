"""PostgreSQL native enums for escenari and emocio; trigger casts for enum columns

Revision ID: 002_enums
Revises: 001_initial
Create Date: 2026-04-05

PostgreSQL no permet ALTER COLUMN si un trigger depèn d'aquesta columna: cal
DROP TRIGGER abans dels canvis de tipus i tornar a crear el trigger després.

"""

from typing import Sequence, Union

from alembic import op

revision: str = "002_enums"
down_revision: Union[str, None] = "001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_respostes_encert ON respostes;")

    op.execute(
        "CREATE TYPE escenari_enum AS ENUM ('museu', 'bosc', 'tensio');"
    )
    op.execute(
        """
        CREATE TYPE emocio_enum AS ENUM (
          'alegria', 'tristesa', 'por', 'enfado', 'sorpresa', 'fastig', 'neutral'
        );
        """
    )
    op.execute(
        """
        ALTER TABLE sessions
          ALTER COLUMN escenari DROP DEFAULT,
          ALTER COLUMN escenari TYPE escenari_enum
            USING lower(trim(escenari::text))::escenari_enum,
          ALTER COLUMN escenari SET DEFAULT 'museu'::escenari_enum;
        """
    )
    op.execute(
        """
        ALTER TABLE imatges
          ALTER COLUMN emocio TYPE emocio_enum
            USING lower(trim(emocio::text))::emocio_enum;
        """
    )
    op.execute(
        """
        ALTER TABLE respostes
          ALTER COLUMN emocio_resposta TYPE emocio_enum
            USING lower(trim(emocio_resposta::text))::emocio_enum;
        """
    )
    op.execute(
        """
        CREATE OR REPLACE FUNCTION set_resposta_encert() RETURNS trigger AS $$
        DECLARE
          img_emocio text;
        BEGIN
          SELECT lower(trim(emocio::text)) INTO STRICT img_emocio
            FROM imatges WHERE id = NEW.imatge_id;
          NEW.encert := lower(trim(NEW.emocio_resposta::text)) = img_emocio;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
        """
    )
    op.execute(
        """
        CREATE TRIGGER trg_respostes_encert
        BEFORE INSERT OR UPDATE OF emocio_resposta, imatge_id ON respostes
        FOR EACH ROW EXECUTE FUNCTION set_resposta_encert();
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_respostes_encert ON respostes;")

    op.execute(
        """
        ALTER TABLE respostes
          ALTER COLUMN emocio_resposta TYPE VARCHAR(20)
            USING emocio_resposta::text;
        """
    )
    op.execute(
        """
        ALTER TABLE imatges
          ALTER COLUMN emocio TYPE VARCHAR(20)
            USING emocio::text;
        """
    )
    op.execute(
        """
        ALTER TABLE sessions
          ALTER COLUMN escenari DROP DEFAULT,
          ALTER COLUMN escenari TYPE VARCHAR(50)
            USING escenari::text,
          ALTER COLUMN escenari SET DEFAULT 'museu';
        """
    )
    op.execute("DROP TYPE emocio_enum;")
    op.execute("DROP TYPE escenari_enum;")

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
        FOR EACH ROW EXECUTE FUNCTION set_resposta_encert();
        """
    )
