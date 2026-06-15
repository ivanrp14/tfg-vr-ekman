"""rename domain tables and columns to English

Revision ID: 016_english_domain_names
Revises: 015_drop_quest_rename_resp
Create Date: 2026-06-14
"""

from alembic import op

revision = "016_english_domain_names"
down_revision = "015_drop_quest_rename_resp"
branch_labels = None
depends_on = None


def _rename_column(table: str, old: str, new: str) -> None:
    op.execute(f'ALTER TABLE {table} RENAME COLUMN "{old}" TO "{new}";')


def upgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_respostes_encert ON respostes;")
    op.execute("DROP FUNCTION IF EXISTS set_resposta_encert();")

    # Enum values first, while columns still use the old enum types.
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'museu' TO 'museum';")
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'tensio' TO 'tension';")
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'relaxat' TO 'relaxed';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'alegria' TO 'joy';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'tristesa' TO 'sadness';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'por' TO 'fear';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'enfado' TO 'anger';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'sorpresa' TO 'surprise';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'fastig' TO 'disgust';")
    op.execute("ALTER TYPE escenari_enum RENAME TO scenario_enum;")
    op.execute("ALTER TYPE emocio_enum RENAME TO emotion_enum;")

    _rename_column("participants", "codi", "code")
    _rename_column("participants", "edat", "age")
    _rename_column("participants", "genere", "gender")
    _rename_column("participants", "origen", "origin")
    _rename_column("participants", "pais", "country")
    _rename_column("participants", "ciutat", "city")
    _rename_column("participants", "ambit", "area")
    _rename_column("participants", "estudis", "education")
    _rename_column("participants", "exp_vr_hores", "vr_hours")
    _rename_column("participants", "ma_dominant", "dominant_hand")
    _rename_column("participants", "correccio_visual", "visual_correction")
    _rename_column("participants", "mareig_vr", "vr_sickness")
    _rename_column("participants", "creat_a", "created_at")

    op.execute("ALTER TABLE imatges RENAME TO images;")
    _rename_column("images", "codi", "code")
    _rename_column("images", "emocio", "emotion")
    _rename_column("images", "tipus", "kind")
    _rename_column("images", "identitat", "identity")
    _rename_column("images", "ruta_fitxer", "file_path")
    _rename_column("images", "activa", "active")

    _rename_column("sessions", "escenari", "scenario")
    _rename_column("sessions", "ordre_imatges", "image_order")
    _rename_column("sessions", "repeticions_ordre", "repeat_order")
    _rename_column("sessions", "estat", "status")
    _rename_column("sessions", "inici_a", "started_at")
    _rename_column("sessions", "fi_a", "ended_at")
    op.execute("UPDATE sessions SET status = 'active' WHERE status = 'activa';")
    op.execute("UPDATE sessions SET status = 'completed' WHERE status = 'completada';")
    op.execute("UPDATE sessions SET status = 'interrupted' WHERE status = 'interrompuda';")
    op.execute("ALTER TABLE sessions ALTER COLUMN status SET DEFAULT 'active';")
    op.execute("ALTER TABLE sessions ALTER COLUMN scenario SET DEFAULT 'museum'::scenario_enum;")

    op.execute("ALTER TABLE respostes RENAME TO responses;")
    _rename_column("responses", "imatge_id", "image_id")
    _rename_column("responses", "ordre", "trial_order")
    _rename_column("responses", "emocio_resposta", "response_emotion")
    _rename_column("responses", "encert", "is_correct")
    _rename_column("responses", "es_repeticio", "is_repeat")
    _rename_column("responses", "temps_reaccio_ms", "reaction_time_ms")
    _rename_column("responses", "trajectoria_ma_json", "hand_trajectory_json")
    _rename_column("responses", "creat_a", "created_at")

    _rename_column("form_responses", "respostes_json", "answers_json")
    _rename_column("form_responses", "creat_a", "created_at")
    _rename_column("form_fields", "ordre", "order")
    _rename_column("form_options", "ordre", "order")

    _rename_column("scenario_settings", "escenari", "scenario")
    _rename_column("scenario_settings", "max_imatges_repetides", "max_repeated_images")

    op.execute(
        """
        CREATE OR REPLACE FUNCTION set_response_correctness() RETURNS trigger AS $$
        DECLARE
          img_emotion text;
        BEGIN
          SELECT emotion::text INTO img_emotion
          FROM images
          WHERE id = NEW.image_id;

          NEW.is_correct := lower(trim(NEW.response_emotion::text)) = img_emotion;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
        """
    )
    op.execute(
        """
        CREATE TRIGGER trg_responses_correctness
        BEFORE INSERT OR UPDATE OF response_emotion, image_id ON responses
        FOR EACH ROW EXECUTE FUNCTION set_response_correctness();
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_responses_correctness ON responses;")
    op.execute("DROP FUNCTION IF EXISTS set_response_correctness();")

    _rename_column("scenario_settings", "scenario", "escenari")
    _rename_column("scenario_settings", "max_repeated_images", "max_imatges_repetides")
    _rename_column("form_options", "order", "ordre")
    _rename_column("form_fields", "order", "ordre")
    _rename_column("form_responses", "answers_json", "respostes_json")
    _rename_column("form_responses", "created_at", "creat_a")

    _rename_column("responses", "created_at", "creat_a")
    _rename_column("responses", "hand_trajectory_json", "trajectoria_ma_json")
    _rename_column("responses", "reaction_time_ms", "temps_reaccio_ms")
    _rename_column("responses", "is_repeat", "es_repeticio")
    _rename_column("responses", "is_correct", "encert")
    _rename_column("responses", "response_emotion", "emocio_resposta")
    _rename_column("responses", "trial_order", "ordre")
    _rename_column("responses", "image_id", "imatge_id")
    op.execute("ALTER TABLE responses RENAME TO respostes;")

    op.execute("UPDATE sessions SET status = 'activa' WHERE status = 'active';")
    op.execute("UPDATE sessions SET status = 'completada' WHERE status = 'completed';")
    op.execute("UPDATE sessions SET status = 'interrompuda' WHERE status = 'interrupted';")
    op.execute("ALTER TABLE sessions ALTER COLUMN status SET DEFAULT 'activa';")
    op.execute("ALTER TABLE sessions ALTER COLUMN scenario SET DEFAULT 'museum'::scenario_enum;")
    _rename_column("sessions", "ended_at", "fi_a")
    _rename_column("sessions", "started_at", "inici_a")
    _rename_column("sessions", "status", "estat")
    _rename_column("sessions", "repeat_order", "repeticions_ordre")
    _rename_column("sessions", "image_order", "ordre_imatges")
    _rename_column("sessions", "scenario", "escenari")

    _rename_column("images", "active", "activa")
    _rename_column("images", "file_path", "ruta_fitxer")
    _rename_column("images", "identity", "identitat")
    _rename_column("images", "kind", "tipus")
    _rename_column("images", "emotion", "emocio")
    _rename_column("images", "code", "codi")
    op.execute("ALTER TABLE images RENAME TO imatges;")

    _rename_column("participants", "created_at", "creat_a")
    _rename_column("participants", "vr_sickness", "mareig_vr")
    _rename_column("participants", "visual_correction", "correccio_visual")
    _rename_column("participants", "dominant_hand", "ma_dominant")
    _rename_column("participants", "vr_hours", "exp_vr_hores")
    _rename_column("participants", "education", "estudis")
    _rename_column("participants", "area", "ambit")
    _rename_column("participants", "city", "ciutat")
    _rename_column("participants", "country", "pais")
    _rename_column("participants", "origin", "origen")
    _rename_column("participants", "gender", "genere")
    _rename_column("participants", "age", "edat")
    _rename_column("participants", "code", "codi")

    op.execute("ALTER TYPE scenario_enum RENAME TO escenari_enum;")
    op.execute("ALTER TYPE emotion_enum RENAME TO emocio_enum;")
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'museum' TO 'museu';")
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'tension' TO 'tensio';")
    op.execute("ALTER TYPE escenari_enum RENAME VALUE 'relaxed' TO 'relaxat';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'joy' TO 'alegria';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'sadness' TO 'tristesa';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'fear' TO 'por';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'anger' TO 'enfado';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'surprise' TO 'sorpresa';")
    op.execute("ALTER TYPE emocio_enum RENAME VALUE 'disgust' TO 'fastig';")
    op.execute("ALTER TABLE sessions ALTER COLUMN escenari SET DEFAULT 'museu'::escenari_enum;")

    op.execute(
        """
        CREATE OR REPLACE FUNCTION set_resposta_encert() RETURNS trigger AS $$
        DECLARE
          img_emocio text;
        BEGIN
          SELECT emocio::text INTO img_emocio
          FROM imatges
          WHERE id = NEW.imatge_id;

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
