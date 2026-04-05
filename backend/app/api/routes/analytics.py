from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.analytics import service as analytics_service
from app.analytics.filters import AnalyticsFilters
from app.api.deps import DashboardUser, DbSession
from app.utils.scenario import parse_scenario

router = APIRouter(prefix="/analytics", tags=["analytics"])


def analytics_filters_dep(
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    scenario: str | None = Query(None, description="museu, bosc, tensio or English aliases"),
    participant_id: UUID | None = Query(None),
) -> AnalyticsFilters | None:
    if not any([date_from, date_to, scenario, participant_id]):
        return None
    sc_val = parse_scenario(scenario).value if scenario else None
    return AnalyticsFilters(
        date_from=date_from,
        date_to=date_to,
        scenario=sc_val,
        participant_id=participant_id,
    )


Filters = Annotated[AnalyticsFilters | None, Depends(analytics_filters_dep)]


@router.get("/overview")
async def analytics_overview(
    db: DbSession,
    _user: DashboardUser,
    f: Filters,
):
    return await analytics_service.overview(db, f)


@router.get("/by-emotion")
async def analytics_by_emotion(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.by_emotion(db, f)


@router.get("/confusion-matrix")
async def analytics_confusion(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.confusion_matrix(db, f)


@router.get("/reaction-times")
async def analytics_reaction_times(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.reaction_times(db, f)


@router.get("/hesitation")
async def analytics_hesitation(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.hesitation(db, f)


@router.get("/vs-literature")
async def analytics_vs_literature(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.vs_literature(db, f)


@router.get("/by-scenario")
async def analytics_by_scenario(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.by_scenario(db, f)


@router.get("/scenario-vs-questionnaire")
async def analytics_scenario_q(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.scenario_vs_questionnaire(db, f)


@router.get("/questionnaire-vs-results")
async def analytics_q_vs_r(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.questionnaire_vs_results(db, f)


@router.get("/questionnaire-distribution")
async def analytics_q_dist(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.questionnaire_distribution(db, f)


@router.get("/face-tracking/concordance")
async def analytics_face_conc(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.face_tracking_concordance(db, f)


@router.get("/face-tracking/by-session/{session_id}")
async def analytics_face_session(
    db: DbSession,
    _user: DashboardUser,
    session_id: UUID,
):
    return await analytics_service.face_tracking_by_session(db, session_id)
