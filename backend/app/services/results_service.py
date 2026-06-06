from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.models.resposta import Resposta
from app.repositories import resposta_repository, session_repository
from app.schemas.session import ResultsBulkIn, ResultsSummaryOut, RespostaOut
from app.utils.emocions import validate_emotion


async def bulk_insert_results(db: AsyncSession, session_id: UUID, body: ResultsBulkIn) -> dict:
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    if sess.estat != "activa":
        raise AppError(
            "SESSION_NOT_ACTIVE",
            "Session is not active; cannot upload results",
            status_code=409,
        )

    n_existing = await session_repository.count_respostes(db, session_id)
    if n_existing > 0:
        raise AppError("RESULTS_ALREADY_UPLOADED", "Results already uploaded for this session", status_code=409)

    expected = list(sess.ordre_imatges)
    n = len(expected)
    repeat_positions: set[int] = set(sess.repeticions_ordre or [])
    items = body.respostes

    if len(items) != n:
        raise AppError(
            "RESULT_COUNT_MISMATCH",
            f"Expected {n} trials, got {len(items)}",
            status_code=400,
        )

    ordres = [it.ordre for it in items]
    if len(set(ordres)) != len(ordres):
        raise AppError("DUPLICATE_ORDER", "Duplicate order index in payload", status_code=400)

    if sorted(ordres) != list(range(1, n + 1)):
        raise AppError("INVALID_ORDER_SEQUENCE", "Orders must be 1..n without gaps", status_code=400)

    by_ordre = {it.ordre: it for it in items}

    for idx, expected_imatge_id in enumerate(expected):
        ordre = idx + 1
        it = by_ordre.get(ordre)
        if not it:
            raise AppError("MISSING_ORDER", f"Missing trial for order {ordre}", status_code=400)
        if it.imatge_id != expected_imatge_id:
            raise AppError(
                "IMAGE_ORDER_MISMATCH",
                f"Image at order {ordre} does not match session ordre_imatges",
                status_code=400,
            )
        try:
            response_emotion = validate_emotion(it.emocio_resposta)
        except ValueError as e:
            raise AppError("INVALID_EMOTION", str(e), status_code=400) from e

        db.add(
            Resposta(
                session_id=session_id,
                imatge_id=it.imatge_id,
                ordre=ordre,
                emocio_resposta=response_emotion,
                temps_reaccio_ms=it.temps_reaccio_ms,
                trajectoria_ma_json=it.trajectoria_ma,
                face_tracking_json=it.face_tracking,
                encert=False,
                es_repeticio=(ordre in repeat_positions),
            )
        )

    await db.flush()
    return {"inserted": len(items)}


async def list_results(db: AsyncSession, session_id: UUID) -> list[RespostaOut]:
    s = await session_repository.get_by_id(db, session_id)
    if not s:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
    rows = await resposta_repository.list_by_session(db, session_id)
    return [RespostaOut.model_validate(r) for r in rows]


async def results_summary(db: AsyncSession, session_id: UUID) -> ResultsSummaryOut:
    s = await session_repository.get_by_id(db, session_id)
    if not s:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
    agg = await resposta_repository.summary_for_session(db, session_id)
    return ResultsSummaryOut(
        session_id=session_id,
        n_trials=agg["n_trials"],
        mean_accuracy=agg["mean_accuracy"],
        mean_reaction_time_ms=agg["mean_reaction_time_ms"],
        n_correct=agg["n_correct"],
        n_incorrect=agg["n_incorrect"],
    )
