from collections.abc import Mapping
from itertools import permutations

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories import participant_repository
from app.schemas.scenario_order import ScenarioOrderHeaderOut

SCENARIO_DIGIT_MAPPING: dict[str, str] = {
    "1": "museum",
    "2": "tension",
    "3": "relaxed",
}

VALID_HEADERS: tuple[str, ...] = tuple(
    "".join(parts) for parts in permutations(SCENARIO_DIGIT_MAPPING.keys())
)


def order_for_header(header: str) -> list[str]:
    return [SCENARIO_DIGIT_MAPPING[digit] for digit in header]


def choose_balanced_header(counts: Mapping[str, int]) -> str:
    return min(VALID_HEADERS, key=lambda header: (int(counts.get(header, 0)), header))


async def get_scenario_order_header(db: AsyncSession) -> ScenarioOrderHeaderOut:
    counts = await participant_repository.count_by_code_headers(db, list(VALID_HEADERS))
    header = choose_balanced_header(counts)
    return ScenarioOrderHeaderOut(
        header=header,
        order=order_for_header(header),
        mapping=SCENARIO_DIGIT_MAPPING,
    )
