from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from uuid import uuid4

import pytest
from fastapi import UploadFile
from starlette.datastructures import Headers

from app.core.exceptions import AppError
from app.models.enums import EmotionEnum
from app.schemas.image import ImageCreate
from app.services import image_service


def test_create_image_requires_jwt(client):
    r = client.post(
        "/images",
        data={"code": "IMG_001", "emotion": "joy", "kind": "real", "active": "true"},
        files={"file": ("demo.jpg", b"fake-image", "image/jpeg")},
    )
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "BEARER_REQUIRED"


@pytest.mark.asyncio
async def test_create_image_stores_file_and_record(tmp_path):
    upload = UploadFile(
        file=BytesIO(b"fake-image"),
        filename="demo.png",
        headers=Headers({"content-type": "image/png"}),
    )
    body = ImageCreate(code="IMG_001", emotion=EmotionEnum.joy, kind="real", identity="demo")

    created = SimpleNamespace(
        id=uuid4(),
        code=body.code,
        emotion=body.emotion,
        kind=body.kind,
        identity=body.identity,
        file_path="",
        active=True,
    )

    async def fake_create(_db, *, data):
        created.file_path = data["file_path"]
        return created

    with (
        patch(
            "app.services.image_service.get_settings",
            return_value=SimpleNamespace(assets_images_dir=str(tmp_path)),
        ),
        patch(
            "app.services.image_service.image_repository.get_by_code",
            AsyncMock(return_value=None),
        ),
        patch(
            "app.services.image_service.image_repository.create",
            AsyncMock(side_effect=fake_create),
        ),
    ):
        result = await image_service.create_image(AsyncMock(), body, upload)

    stored_files = list(tmp_path.iterdir())
    assert len(stored_files) == 1
    assert stored_files[0].read_bytes() == b"fake-image"
    assert stored_files[0].name == created.file_path
    assert result.code == "IMG_001"
    assert result.emotion == "joy"


@pytest.mark.asyncio
async def test_create_image_rejects_duplicate_code(tmp_path):
    upload = UploadFile(
        file=BytesIO(b"fake-image"),
        filename="demo.jpg",
        headers=Headers({"content-type": "image/jpeg"}),
    )
    body = ImageCreate(code="IMG_001", emotion=EmotionEnum.joy, kind="real")

    with (
        patch(
            "app.services.image_service.get_settings",
            return_value=SimpleNamespace(assets_images_dir=str(tmp_path)),
        ),
        patch(
            "app.services.image_service.image_repository.get_by_code",
            AsyncMock(return_value=SimpleNamespace(id=uuid4())),
        ),
    ):
        with pytest.raises(AppError) as exc:
            await image_service.create_image(AsyncMock(), body, upload)

    assert exc.value.code == "IMAGE_CODE_EXISTS"
    assert list(tmp_path.iterdir()) == []
