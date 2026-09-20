import random
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.models.enums import ScenarioEnum
from app.repositories import image_repository, participant_repository, scenario_settings_repository, session_repository
from app.schemas.session import (
    SessionCreate,
    SessionCreateResponse,
    SessionDetailOut,
    SessionListResponse,
    SessionOut,
    SessionStatusPatch,
    TrialImageOut,
)
from app.utils.scenario import parse_scenario, scenario_to_api_slug
from app.utils.session_status import parse_status_patch, status_to_api


def _build_trial_list_with_repeats(
    base_ids: list[UUID],
    max_repeats: int,
    base_url: str,
    image_by_id: dict,
) -> tuple[list[UUID], list[int], list[TrialImageOut]]:
    """
    Insert up to `max_repeats` repeated images into the trial list.
    Returns (final_image_order, repeat_order_1based, trial_list).

    Each repeated image appears exactly twice; the 2nd occurrence is placed at
    a random non-adjacent position after the first occurrence.
    """
    if max_repeats <= 0 or len(base_ids) < 2:
        trial_list = [
            TrialImageOut(
                image_id=iid,
                emotion=image_by_id[iid].emotion.value,
                url=f"{base_url}/images/{iid}/file",
                is_repeat=False,
            )
            for iid in base_ids
        ]
        return base_ids, [], trial_list

    n_repeats = min(max_repeats, len(base_ids) - 1)
    repeated_ids = random.sample(base_ids, n_repeats)
    repeated_set = set(repeated_ids)

    final_ids: list[UUID] = list(base_ids)
    repeat_positions: list[int] = []

    for rep_id in repeated_ids:
        first_pos = final_ids.index(rep_id)
        n = len(final_ids)
        # Candidate positions: anywhere after first_pos+1 and not adjacent.
        candidates = [i for i in range(first_pos + 2, n + 1)]
        if not candidates:
            candidates = [first_pos + 1] if first_pos + 1 <= n else []
        if not candidates:
            continue
        insert_at = random.choice(candidates)
        final_ids.insert(insert_at, rep_id)
        repeat_positions.append(insert_at + 1)  # 1-based

    trial_list = [
        TrialImageOut(
            image_id=iid,
            emotion=image_by_id[iid].emotion.value,
            url=f"{base_url}/images/{iid}/file",
            is_repeat=(iid in repeated_set and (idx + 1) in repeat_positions),
        )
        for idx, iid in enumerate(final_ids)
    ]
    return final_ids, repeat_positions, trial_list


async def create_session(db: AsyncSession, body: SessionCreate) -> SessionCreateResponse:
    settings = get_settings()
    participant = await participant_repository.get_by_id(db, body.participant_id)
    if not participant:
        raise AppError("PARTICIPANT_NOT_FOUND", "Participant not found", status_code=404)

    scenario_enum = parse_scenario(body.scenario)
    images = await image_repository.list_active(db)
    if not images:
        raise AppError(
            "NO_ACTIVE_IMAGES",
            "No active images configured",
            status_code=503,
        )

    base_ids = [image.id for image in images]
    random.shuffle(base_ids)
    image_by_id = {image.id: image for image in images}
    base = settings.public_base_url.rstrip("/")

    # Determine max repeats for non-ui scenarios
    max_repeats = 0
    if scenario_enum != ScenarioEnum.ui:
        scenario_cfg = await scenario_settings_repository.get_by_scenario(db, scenario_enum)
        if scenario_cfg:
            max_repeats = scenario_cfg.max_repeated_images

    final_ids, repeat_positions, trial_list = _build_trial_list_with_repeats(
        base_ids, max_repeats, base, image_by_id
    )

    sess = await session_repository.upsert_for_participant(
        db,
        participant_id=body.participant_id,
        data={
            "scenario": scenario_enum,
            "image_order": final_ids,
            "repeat_order": repeat_positions if repeat_positions else None,
            "status": "active",
            "started_at": datetime.now(timezone.utc),
            "ended_at": None,
            "notes": body.notes,
        },
    )

    return SessionCreateResponse(session_id=sess.id, images=trial_list)


async def patch_session_status(db: AsyncSession, session_id: UUID, body: SessionStatusPatch):
    db_status = parse_status_patch(body.status)
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    sess.status = db_status
    if body.notes is not None:
        sess.notes = body.notes
    sess.ended_at = datetime.now(timezone.utc)
    return sess


async def get_session(db: AsyncSession, session_id: UUID) -> SessionDetailOut:
    s = await session_repository.get_by_id(db, session_id)
    if not s:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
    return SessionDetailOut(
        id=s.id,
        participant_id=s.participant_id,
        scenario=scenario_to_api_slug(s.scenario),
        status=status_to_api(s.status),
        started_at=s.started_at,
        ended_at=s.ended_at,
        notes=s.notes,
        image_order=list(s.image_order),
    )


async def list_sessions(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    date_from,
    date_to,
    participant_id: UUID | None,
    scenario: str | None,
) -> SessionListResponse:
    from app.utils.scenario import parse_scenario_optional

    parsed_scenario = parse_scenario_optional(scenario) if scenario else None
    total = await session_repository.count_filtered(
        db,
        participant_id=participant_id,
        date_from=date_from,
        date_to=date_to,
        scenario=parsed_scenario,
    )
    rows = await session_repository.list_filtered(
        db,
        skip=skip,
        limit=limit,
        participant_id=participant_id,
        date_from=date_from,
        date_to=date_to,
        scenario=parsed_scenario,
    )
    items = [
        SessionOut(
            id=s.id,
            participant_id=s.participant_id,
            scenario=scenario_to_api_slug(s.scenario),
            status=status_to_api(s.status),
            started_at=s.started_at,
            ended_at=s.ended_at,
            notes=s.notes,
            n_responses=n,
        )
        for s, n in rows
    ]
    return SessionListResponse(total=total, skip=skip, limit=limit, items=items)
