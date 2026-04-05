from uuid import UUID

from fastapi import APIRouter, Request

from app.api.deps import DashboardUser, DbSession, UnityAuth
from app.core.limiter import limiter
from app.schemas.session import ResultsBulkIn, ResultsSummaryOut, RespostaOut
from app.services import results_service

router = APIRouter(tags=["results"])


@router.post("/sessions/{session_id}/results")
@limiter.limit("20/minute")
async def post_results(
    request: Request,
    db: DbSession,
    _: UnityAuth,
    session_id: UUID,
    body: ResultsBulkIn,
):
    _ = request
    return await results_service.bulk_insert_results(db, session_id, body)


@router.get("/sessions/{session_id}/results", response_model=list[RespostaOut])
async def get_results(
    db: DbSession,
    _user: DashboardUser,
    session_id: UUID,
):
    return await results_service.list_results(db, session_id)


@router.get("/sessions/{session_id}/results/summary", response_model=ResultsSummaryOut)
async def get_results_summary(
    db: DbSession,
    _user: DashboardUser,
    session_id: UUID,
):
    return await results_service.results_summary(db, session_id)
