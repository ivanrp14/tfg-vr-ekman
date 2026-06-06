import random
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.models.enums import ScenarioEnum
from app.repositories import imatge_repository, participant_repository, scenario_settings_repository, session_repository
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

REGISTRATION_STATUS_ALIASES = {
    "pending": "pending",
    "pendent": "pending",
    "needs_registration": "pending",
    "unregistered": "pending",
    "completed": "completed",
    "complete": "completed",
    "registered": "completed",
    "registrat": "completed",
}


def parse_registration_status(value: str | None) -> str | None:
    if value is None:
        return None
    clean = value.strip().lower()
    if not clean:
        return None
    parsed = REGISTRATION_STATUS_ALIASES.get(clean)
    if parsed is None:
        raise AppError(
            "INVALID_REGISTRATION_STATUS",
            "registration_status must be pending or completed.",
            status_code=400,
        )
    return parsed


def _build_trial_list_with_repeats(
    base_ids: list[UUID],
    max_repeats: int,
    base_url: str,
    image_by_id: dict,
) -> tuple[list[UUID], list[int], list[TrialImageOut]]:
    """
    Insert up to `max_repeats` repeated images into the trial list.
    Returns (final_ordre_imatges, repeticions_ordre_1based, trial_list).

    Each repeated image appears exactly twice; the 2nd occurrence is placed at
    a random non-adjacent position after the first occurrence.
    """
    if max_repeats <= 0 or len(base_ids) < 2:
        trial_list = [
            TrialImageOut(
                imatge_id=iid,
                emocio=image_by_id[iid].emocio.value,
                url=f"{base_url}/images/{iid}/file",
                es_repeticio=False,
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
        # Candidate positions: anywhere after first_pos+1, not adjacent (≥2 away), not at the end adjacent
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
            imatge_id=iid,
            emocio=image_by_id[iid].emocio.value,
            url=f"{base_url}/images/{iid}/file",
            es_repeticio=(iid in repeated_set and (idx + 1) in repeat_positions),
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
    images = await imatge_repository.list_actives(db)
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
            max_repeats = scenario_cfg.max_imatges_repetides

    final_ids, repeat_positions, trial_list = _build_trial_list_with_repeats(
        base_ids, max_repeats, base, image_by_id
    )

    sess = await session_repository.create(
        db,
        data={
            "participant_id": body.participant_id,
            "escenari": scenario_enum,
            "ordre_imatges": final_ids,
            "repeticions_ordre": repeat_positions if repeat_positions else None,
            "estat": "activa",
            "notes": body.notes,
        },
    )

    return SessionCreateResponse(session_id=sess.id, imatges=trial_list)


async def patch_session_status(db: AsyncSession, session_id: UUID, body: SessionStatusPatch):
    estat_db = parse_status_patch(body.status)
    sess = await session_repository.get_by_id(db, session_id)
    if not sess:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)

    sess.estat = estat_db
    if body.notes is not None:
        sess.notes = body.notes
    sess.fi_a = datetime.now(timezone.utc)
    return sess


async def get_session(db: AsyncSession, session_id: UUID) -> SessionDetailOut:
    s = await session_repository.get_by_id(db, session_id)
    if not s:
        raise AppError("SESSION_NOT_FOUND", "Session not found", status_code=404)
    return SessionDetailOut(
        id=s.id,
        participant_id=s.participant_id,
        scenario=scenario_to_api_slug(s.escenari),
        status=status_to_api(s.estat),
        inici_a=s.inici_a,
        fi_a=s.fi_a,
        notes=s.notes,
        ordre_imatges=list(s.ordre_imatges),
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
    registration_status: str | None,
) -> SessionListResponse:
    from app.utils.scenario import parse_scenario_optional

    parsed_scenario = parse_scenario_optional(scenario) if scenario else None
    parsed_registration_status = parse_registration_status(registration_status)
    total = await session_repository.count_filtered(
        db,
        participant_id=participant_id,
        date_from=date_from,
        date_to=date_to,
        scenario=parsed_scenario,
        registration_status=parsed_registration_status,
    )
    rows = await session_repository.list_filtered(
        db,
        skip=skip,
        limit=limit,
        participant_id=participant_id,
        date_from=date_from,
        date_to=date_to,
        scenario=parsed_scenario,
        registration_status=parsed_registration_status,
    )
    items = [
        SessionOut(
            id=s.id,
            participant_id=s.participant_id,
            scenario=scenario_to_api_slug(s.escenari),
            status=status_to_api(s.estat),
            inici_a=s.inici_a,
            fi_a=s.fi_a,
            notes=s.notes,
            n_respostes=n,
        )
        for s, n in rows
    ]
    return SessionListResponse(total=total, skip=skip, limit=limit, items=items)
