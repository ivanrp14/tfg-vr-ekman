from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.repositories import questionari_repository, session_repository
from app.schemas.session import QuestionnaireIn, QuestionnaireOut


async def save_questionnaire(db: AsyncSession, session_id: UUID, body: QuestionnaireIn) -> QuestionnaireOut:
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    existing = await questionari_repository.get_by_session(db, session_id)
    if existing:
        raise AppError(
            "QUESTIONNAIRE_EXISTS",
            "Questionnaire already submitted for this session",
            status_code=409,
        )

    assert body.responses is not None
    q = await questionari_repository.create(db, session_id=session_id, respostes_json=body.responses)
    return QuestionnaireOut.from_orm(q)


async def get_questionnaire(db: AsyncSession, session_id: UUID) -> QuestionnaireOut:
    q = await questionari_repository.get_by_session(db, session_id)
    if not q:
        raise AppError("QUESTIONNAIRE_NOT_FOUND", "No questionnaire for this session", status_code=404)
    return QuestionnaireOut.from_orm(q)


async def aggregate_questionnaires(db: AsyncSession) -> dict:
    n = await questionari_repository.count_all(db)
    r = await db.execute(
        text(
            """
        SELECT
          COUNT(*) FILTER (
            WHERE respostes_json ? 'nivell_ansietat'
              AND (respostes_json->>'nivell_ansietat') ~ '^[0-9]+(\\.[0-9]+)?$'
          )::bigint AS with_ansietat,
          AVG((respostes_json->>'nivell_ansietat')::float) FILTER (
            WHERE respostes_json ? 'nivell_ansietat'
              AND (respostes_json->>'nivell_ansietat') ~ '^[0-9]+(\\.[0-9]+)?$'
          ) AS mean_ansietat
        FROM questionari_previ
        """
        )
    )
    row = r.mappings().first() or {}
    return {
        "total_questionnaires": n,
        "with_nivell_ansietat": int(row.get("with_ansietat") or 0),
        "mean_nivell_ansietat": float(row["mean_ansietat"]) if row.get("mean_ansietat") is not None else None,
        "meta": {
            "note": "Estadístiques extensibles; afegir més camps JSON al TFG segons disseny.",
        },
    }
