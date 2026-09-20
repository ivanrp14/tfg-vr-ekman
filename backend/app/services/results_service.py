from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.models.response import Response
from app.repositories import response_repository, session_repository
from app.schemas.session import BulkInsertOut, ResultsBulkIn, ResultsSummaryOut, ResponseOut
from app.utils.emotions import validate_emotion


async def bulk_insert_results(db: AsyncSession, session_id: UUID, body: ResultsBulkIn) -> BulkInsertOut:
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    if sess.status != "active":
        raise AppError(
            "SESSION_NOT_ACTIVE",
            "Session is not active; cannot upload results",
            status_code=409,
        )

    expected = list(sess.image_order)
    n = len(expected)
    repeat_positions: set[int] = set(sess.repeat_order or [])
    items = body.responses

    if len(items) != n:
        raise AppError(
            "RESULT_COUNT_MISMATCH",
            f"Expected {n} trials, got {len(items)}",
            status_code=400,
        )

    orders = [it.trial_order for it in items]
    if len(set(orders)) != len(orders):
        raise AppError("DUPLICATE_ORDER", "Duplicate order index in payload", status_code=400)

    if sorted(orders) != list(range(1, n + 1)):
        raise AppError("INVALID_ORDER_SEQUENCE", "Orders must be 1..n without gaps", status_code=400)

    by_order = {it.trial_order: it for it in items}

    await session_repository.clear_responses(db, session_id)

    for idx, expected_image_id in enumerate(expected):
        order = idx + 1
        it = by_order.get(order)
        if not it:
            raise AppError("MISSING_ORDER", f"Missing trial for order {order}", status_code=400)
        if it.image_id != expected_image_id:
            raise AppError(
                "IMAGE_ORDER_MISMATCH",
                f"Image at order {order} does not match session image_order",
                status_code=400,
            )
        try:
            response_emotion = validate_emotion(it.response_emotion)
        except ValueError as e:
            raise AppError("INVALID_EMOTION", str(e), status_code=400) from e

        db.add(
            Response(
                session_id=session_id,
                image_id=it.image_id,
                trial_order=order,
                response_emotion=response_emotion,
                reaction_time_ms=it.reaction_time_ms,
                hand_trajectory_json=it.hand_trajectory,
                face_tracking_json=it.face_tracking,
                is_correct=False,
                is_repeat=(order in repeat_positions),
            )
        )

    await db.flush()
    return BulkInsertOut(inserted=len(items))


async def list_results(db: AsyncSession, session_id: UUID) -> list[ResponseOut]:
    s = await session_repository.get_by_id(db, session_id)
    if not s:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
    rows = await response_repository.list_by_session(db, session_id)
    return [ResponseOut.model_validate(r) for r in rows]


async def results_summary(db: AsyncSession, session_id: UUID) -> ResultsSummaryOut:
    s = await session_repository.get_by_id(db, session_id)
    if not s:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
    agg = await response_repository.summary_for_session(db, session_id)
    return ResultsSummaryOut(
        session_id=session_id,
        n_trials=agg["n_trials"],
        mean_accuracy=agg["mean_accuracy"],
        mean_reaction_time_ms=agg["mean_reaction_time_ms"],
        n_correct=agg["n_correct"],
        n_incorrect=agg["n_incorrect"],
    )
