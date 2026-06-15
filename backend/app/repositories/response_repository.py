import uuid

from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.response import Response


async def list_by_session(db: AsyncSession, session_id: uuid.UUID) -> list[Response]:
    r = await db.execute(
        select(Response).where(Response.session_id == session_id).order_by(Response.trial_order)
    )
    return list(r.scalars().all())


async def summary_for_session(db: AsyncSession, session_id: uuid.UUID) -> dict:
    n_correct = func.sum(case((Response.is_correct.is_(True), 1), else_=0))
    stmt = select(
        func.count(Response.id).label("n_trials"),
        n_correct.label("n_correct"),
        func.avg(Response.reaction_time_ms).label("mean_rt"),
    ).where(Response.session_id == session_id)
    row = (await db.execute(stmt)).one_or_none()
    if not row or row.n_trials == 0:
        return {
            "n_trials": 0,
            "n_correct": 0,
            "n_incorrect": 0,
            "mean_accuracy": 0.0,
            "mean_reaction_time_ms": 0.0,
        }
    n_trials = int(row.n_trials)
    n_ok = int(row.n_correct or 0)
    mean_rt = float(row.mean_rt or 0.0)
    return {
        "n_trials": n_trials,
        "n_correct": n_ok,
        "n_incorrect": n_trials - n_ok,
        "mean_accuracy": n_ok / n_trials if n_trials else 0.0,
        "mean_reaction_time_ms": mean_rt,
    }
