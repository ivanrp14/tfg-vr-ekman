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
    scenario: str | None = Query(None, description="museum, tension, relaxed, or ui"),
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
async def analytics_overview(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.overview(db, f)


@router.get("/by-emotion")
async def analytics_by_emotion(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.by_emotion(db, f)


@router.get(
    "/valence-distribution",
    summary="Valence distribution",
    description=(
        "Compares the proportion of responses in each valence bucket "
        "against the real valence of the presented stimuli."
    ),
)
async def analytics_valence_distribution(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.valence_distribution(db, f)


@router.get(
    "/confusion-matrix",
    summary="Confusion matrix",
    description="Returns a 7x7 matrix between ground-truth and response emotion.",
)
async def analytics_confusion(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.confusion_matrix(db, f)


@router.get("/reaction-times")
async def analytics_reaction_times(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.reaction_times(db, f)


@router.get(
    "/hesitation",
    summary="Hesitation analysis",
    description="Computes global and per-emotion hesitation using RT > max(2000ms, p75).",
)
async def analytics_hesitation(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.hesitation(db, f)


@router.get(
    "/learning-curve",
    summary="Within-session learning curve",
    description="Groups responses by trial position and computes accuracy and reaction-time trends.",
)
async def analytics_learning_curve(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.learning_curve(db, f)


@router.get(
    "/scenario-comparison",
    summary="Scenario comparison",
    description="Compares accuracy and reaction time by scenario, including ANOVA when enough data is available.",
)
async def analytics_scenario_comparison(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.scenario_comparison(db, f)


@router.get(
    "/participant-segments",
    summary="Participant profile segments",
    description="Groups performance by prior VR experience and age band.",
)
async def analytics_participant_segments(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.participant_segments(db, f)


@router.get("/vs-literature")
async def analytics_vs_literature(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.vs_literature(db, f)


@router.get("/by-scenario")
async def analytics_by_scenario(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.by_scenario(db, f)


@router.get("/face-tracking/concordance")
async def analytics_face_conc(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.face_tracking_concordance(db, f)


@router.get(
    "/cross-scenario-repeats",
    summary="Repeated images across scenarios",
    description="Detects images seen by the same participant in more than one scenario.",
)
async def analytics_cross_scenario_repeats(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.cross_scenario_repeats(db, f)


@router.get(
    "/within-scenario-repeats",
    summary="Within-scenario test-retest reliability",
    description="Compares first and repeated presentations of the same image within one scenario.",
)
async def analytics_within_scenario_repeats(db: DbSession, _user: DashboardUser, f: Filters):
    return await analytics_service.within_scenario_repeats(db, f)


@router.get("/form-responses")
async def analytics_form_responses(
    db: DbSession,
    _user: DashboardUser,
    f: Filters,
    lang: str | None = Query(None, min_length=2, max_length=5),
):
    return await analytics_service.form_responses_analytics(db, f, lang)


@router.get("/face-tracking/by-session/{session_id}")
async def analytics_face_session(db: DbSession, _user: DashboardUser, session_id: UUID):
    return await analytics_service.face_tracking_by_session(db, session_id)
