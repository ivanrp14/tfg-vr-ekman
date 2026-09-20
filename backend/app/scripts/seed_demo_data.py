"""
Seed script for demo/testing data.

Creates 5 participants, each with sessions in all 3 scenarios, and
submits randomised trial results so that the analytics dashboards have
data to display.

Usage (from the project root inside the Docker container):
    python -m app.scripts.seed_demo_data
"""

import asyncio
import random

from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.models.session import Session
from app.repositories import image_repository
from app.schemas.participant import ParticipantCreate
from app.schemas.session import ResultsBulkIn, ResultTrialIn, SessionCreate
from app.services import participant_service, session_service
from app.services.results_service import bulk_insert_results

PARTICIPANTS = [
    dict(
        code="DEMO001",
        age=23,
        gender="man",
        origin="local",
        country="spain",
        city="barcelona",
        area="bachelor_student",
        education="degree",
        exp_vr="some",
        vr_hours=3,
        dominant_hand="right",
        visual_correction="none",
        vr_sickness="never",
    ),
    dict(
        code="DEMO002",
        age=31,
        gender="woman",
        origin="local",
        country="spain",
        city="madrid",
        area="research",
        education="master",
        exp_vr="comfortable",
        vr_hours=15,
        dominant_hand="right",
        visual_correction="glasses",
        vr_sickness="sometimes",
    ),
    dict(
        code="DEMO003",
        age=27,
        gender="non_binary",
        origin="local",
        country="spain",
        city="valencia",
        area="master_student",
        education="master",
        exp_vr="lots",
        vr_hours=40,
        dominant_hand="left",
        visual_correction="none",
        vr_sickness="never",
    ),
    dict(
        code="DEMO004",
        age=19,
        gender="woman",
        origin="local",
        country="spain",
        city="barcelona",
        area="bachelor_student",
        education="degree",
        exp_vr="none",
        vr_hours=0,
        dominant_hand="right",
        visual_correction="none",
        vr_sickness="sometimes",
    ),
    dict(
        code="DEMO005",
        age=45,
        gender="man",
        origin="local",
        country="spain",
        city="madrid",
        area="research",
        education="doctorate",
        exp_vr="expert",
        vr_hours=200,
        dominant_hand="right",
        visual_correction="surgery",
        vr_sickness="never",
    ),
]

SCENARIOS = ["museum", "tension", "relaxed"]
# Emotion answer pool – slightly biased toward correct answers for realistic accuracy
EMOTIONS = ["joy", "sadness", "fear", "anger", "surprise", "disgust", "neutral"]


async def seed() -> None:
    settings = get_settings()
    engine = create_async_engine(settings.database_url)
    AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with AsyncSessionLocal() as db:
        # Verify images exist
        imgs = await image_repository.list_active(db)
        if not imgs:
            print("No active images found – run migrations first (alembic upgrade head).")
            return
        print(f"Found {len(imgs)} active images.")

        # Create participants
        pids = []
        for pdata in PARTICIPANTS:
            body = ParticipantCreate(**pdata)
            p = await participant_service.create_participant(db, body)
            await db.commit()
            pids.append(p.id)
            print(f"  Participant {p.code}: {p.id}")

        # Create sessions and insert results
        for pid in pids:
            for scenario in SCENARIOS:
                sc_body = SessionCreate(participant_id=pid, scenario=scenario)
                sess_resp = await session_service.create_session(db, sc_body)
                await db.commit()

                sid = sess_resp.session_id
                trial_images = sess_resp.images

                # Build randomised results; bias toward correct emotion for ~60% accuracy
                trials = []
                for i, img in enumerate(trial_images):
                    correct = img.emotion
                    # 60% chance of getting the right emotion
                    answer = correct if random.random() < 0.60 else random.choice(EMOTIONS)
                    rt = random.randint(500, 4000)
                    au_vals = {f"AU{k}": round(random.uniform(0, 1), 2) for k in [1, 4, 6, 12, 25]}
                    trials.append(
                        ResultTrialIn(
                            image_id=img.image_id,
                            trial_order=i + 1,
                            response_emotion=answer,
                            reaction_time_ms=rt,
                            hand_trajectory=None,
                            face_tracking=au_vals,
                        )
                    )

                bulk = ResultsBulkIn(responses=trials)
                r = await bulk_insert_results(db, sid, bulk)
                await db.commit()
                print(f"  Session {scenario} ({sid}): {r.inserted} results")

                # Mark session as completed
                await db.execute(
                    update(Session).where(Session.id == sid).values(status="completada")
                )
                await db.commit()

    print("Demo seed complete.")


if __name__ == "__main__":
    asyncio.run(seed())
