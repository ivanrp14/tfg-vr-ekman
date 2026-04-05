from typing import Annotated

from fastapi import Depends, Header
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import AppError
from app.core.security import decode_access_token

security = HTTPBearer(auto_error=False)


async def verify_unity_token(x_unity_token: Annotated[str | None, Header()] = None) -> None:
    settings = get_settings()
    if not x_unity_token or x_unity_token != settings.unity_api_token:
        raise AppError("UNITY_TOKEN_INVALID", "Invalid or missing X-Unity-Token", status_code=401)


async def get_dashboard_subject(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
) -> str:
    if not creds or creds.scheme.lower() != "bearer":
        raise AppError("BEARER_REQUIRED", "Authorization Bearer token required", status_code=401)
    sub = decode_access_token(creds.credentials)
    if not sub:
        raise AppError("TOKEN_INVALID", "Invalid or expired access token", status_code=401)
    return sub


async def unity_or_dashboard_for_file(
    x_unity_token: Annotated[str | None, Header()] = None,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(security)] = None,
) -> str:
    settings = get_settings()
    if x_unity_token and x_unity_token == settings.unity_api_token:
        return "unity"
    if creds and creds.scheme.lower() == "bearer" and decode_access_token(creds.credentials):
        return "dashboard"
    raise AppError("FILE_AUTH_REQUIRED", "X-Unity-Token or Bearer JWT required", status_code=401)


DbSession = Annotated[AsyncSession, Depends(get_db)]
UnityAuth = Annotated[None, Depends(verify_unity_token)]
DashboardUser = Annotated[str, Depends(get_dashboard_subject)]
FileAccess = Annotated[str, Depends(unity_or_dashboard_for_file)]
