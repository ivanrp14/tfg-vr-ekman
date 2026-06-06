"""translate default questionnaire labels to Catalan

Revision ID: 008_catalan_questionnaire_labels
Revises: 007_participant_profile_fields
Create Date: 2026-05-29
"""

from typing import Sequence, Union

from alembic import op

revision: str = "008_catalan_questionnaire_labels"
down_revision: Union[str, None] = "007_participant_profile_fields"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE questionnaire_definitions
        SET title = 'Qüestionari inicial VR'
        WHERE questionnaire_id = 'baseline-vr'
          AND version = '1'
          AND scenario = 'museu'
          AND mode = 'vr'
          AND title = 'Cuestionario inicial VR';

        UPDATE questionnaire_questions qq
        SET title = 'Nivell d''activació'
        FROM questionnaire_definitions qd
        WHERE qq.questionnaire_id = qd.id
          AND qd.questionnaire_id = 'baseline-vr'
          AND qd.version = '1'
          AND qd.scenario = 'museu'
          AND qd.mode = 'vr'
          AND qq.question_id = 'arousal'
          AND qq.title IN ('Nivel de activacion', 'Nivel de activación');

        UPDATE questionnaire_questions qq
        SET title = 'València emocional'
        FROM questionnaire_definitions qd
        WHERE qq.questionnaire_id = qd.id
          AND qd.questionnaire_id = 'baseline-vr'
          AND qd.version = '1'
          AND qd.scenario = 'museu'
          AND qd.mode = 'vr'
          AND qq.question_id = 'valence'
          AND qq.title = 'Valencia emocional';

        UPDATE questionari_previ
        SET respostes_json = jsonb_set(
          respostes_json,
          '{_questionnaire,title}',
          to_jsonb('Qüestionari inicial VR'::text),
          false
        )
        WHERE respostes_json #>> '{_questionnaire,title}' = 'Cuestionario inicial VR';

        UPDATE questionari_previ
        SET respostes_json = jsonb_set(
          respostes_json,
          '{title}',
          to_jsonb('Qüestionari inicial VR'::text),
          false
        )
        WHERE respostes_json ->> 'title' = 'Cuestionario inicial VR';

        UPDATE questionari_previ qp
        SET respostes_json = jsonb_set(qp.respostes_json, '{answers}', updated.answers)
        FROM (
          SELECT
            q.id,
            jsonb_agg(
              CASE
                WHEN answer.elem ->> 'title' IN ('Nivel de activacion', 'Nivel de activación')
                  THEN jsonb_set(
                    answer.elem,
                    '{title}',
                    to_jsonb('Nivell d''activació'::text),
                    true
                  )
                WHEN answer.elem ->> 'title' = 'Valencia emocional'
                  THEN jsonb_set(
                    answer.elem,
                    '{title}',
                    to_jsonb('València emocional'::text),
                    true
                  )
                ELSE answer.elem
              END
              ORDER BY answer.ord
            ) AS answers
          FROM questionari_previ q
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE
              WHEN jsonb_typeof(q.respostes_json -> 'answers') = 'array'
                THEN q.respostes_json -> 'answers'
              ELSE '[]'::jsonb
            END
          )
            WITH ORDINALITY AS answer(elem, ord)
          GROUP BY q.id
        ) AS updated
        WHERE qp.id = updated.id;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        UPDATE questionnaire_definitions
        SET title = 'Cuestionario inicial VR'
        WHERE questionnaire_id = 'baseline-vr'
          AND version = '1'
          AND scenario = 'museu'
          AND mode = 'vr'
          AND title = 'Qüestionari inicial VR';

        UPDATE questionnaire_questions qq
        SET title = 'Nivel de activacion'
        FROM questionnaire_definitions qd
        WHERE qq.questionnaire_id = qd.id
          AND qd.questionnaire_id = 'baseline-vr'
          AND qd.version = '1'
          AND qd.scenario = 'museu'
          AND qd.mode = 'vr'
          AND qq.question_id = 'arousal'
          AND qq.title = 'Nivell d''activació';

        UPDATE questionnaire_questions qq
        SET title = 'Valencia emocional'
        FROM questionnaire_definitions qd
        WHERE qq.questionnaire_id = qd.id
          AND qd.questionnaire_id = 'baseline-vr'
          AND qd.version = '1'
          AND qd.scenario = 'museu'
          AND qd.mode = 'vr'
          AND qq.question_id = 'valence'
          AND qq.title = 'València emocional';

        UPDATE questionari_previ
        SET respostes_json = jsonb_set(
          respostes_json,
          '{_questionnaire,title}',
          to_jsonb('Cuestionario inicial VR'::text),
          false
        )
        WHERE respostes_json #>> '{_questionnaire,title}' = 'Qüestionari inicial VR';

        UPDATE questionari_previ
        SET respostes_json = jsonb_set(
          respostes_json,
          '{title}',
          to_jsonb('Cuestionario inicial VR'::text),
          false
        )
        WHERE respostes_json ->> 'title' = 'Qüestionari inicial VR';

        UPDATE questionari_previ qp
        SET respostes_json = jsonb_set(qp.respostes_json, '{answers}', updated.answers)
        FROM (
          SELECT
            q.id,
            jsonb_agg(
              CASE
                WHEN answer.elem ->> 'title' = 'Nivell d''activació'
                  THEN jsonb_set(
                    answer.elem,
                    '{title}',
                    to_jsonb('Nivel de activacion'::text),
                    true
                  )
                WHEN answer.elem ->> 'title' = 'València emocional'
                  THEN jsonb_set(
                    answer.elem,
                    '{title}',
                    to_jsonb('Valencia emocional'::text),
                    true
                  )
                ELSE answer.elem
              END
              ORDER BY answer.ord
            ) AS answers
          FROM questionari_previ q
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE
              WHEN jsonb_typeof(q.respostes_json -> 'answers') = 'array'
                THEN q.respostes_json -> 'answers'
              ELSE '[]'::jsonb
            END
          )
            WITH ORDINALITY AS answer(elem, ord)
          GROUP BY q.id
        ) AS updated
        WHERE qp.id = updated.id;
        """
    )
