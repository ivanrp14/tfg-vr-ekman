from fastapi import APIRouter

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    verify_password,
)
from app.schemas.auth import LoginIn, RefreshIn, TokenPair

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenPair)
async def login(body: LoginIn):
    settings = get_settings()
    if not settings.dashboard_password_hash:
        raise AppError(
            "DASHBOARD_NOT_CONFIGURED",
            "Set DASHBOARD_PASSWORD_HASH in environment",
            status_code=503,
        )
    if body.username != settings.dashboard_user or not verify_password(
        body.password, settings.dashboard_password_hash
    ):
        raise AppError("LOGIN_FAILED", "Invalid username or password", status_code=401)

    sub = settings.dashboard_user
    return TokenPair(
        access_token=create_access_token(sub),
        refresh_token=create_refresh_token(sub),
    )


@router.post("/refresh", response_model=TokenPair)
async def refresh(body: RefreshIn):
    sub = decode_refresh_token(body.refresh_token)
    if not sub:
        raise AppError("REFRESH_INVALID", "Invalid refresh token", status_code=401)
    return TokenPair(
        access_token=create_access_token(sub),
        refresh_token=create_refresh_token(sub),
    )


@router.post("/logout")
async def logout():
    return {"ok": True, "detail": "Remove tokens on the client (stateless JWT)."}
