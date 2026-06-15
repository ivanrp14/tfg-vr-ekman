from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_assets_images_dir() -> str:
    docker_assets = Path("/app/assets/images")
    if docker_assets.exists():
        return str(docker_assets)
    repo_assets = Path(__file__).resolve().parents[3] / "assets" / "images"
    return str(repo_assets)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql+asyncpg://tfg:tfg@localhost:5432/tfg_vr"
    unity_api_token: str = "dev-unity-token"
    jwt_secret_key: str = "change-me"
    jwt_refresh_secret_key: str = "change-me-refresh"
    jwt_access_expire_minutes: int = 30
    jwt_refresh_expire_days: int = 7
    dashboard_user: str = "admin"
    dashboard_password_hash: str = ""

    @field_validator("dashboard_password_hash", mode="before")
    @classmethod
    def normalize_bcrypt_dollars(cls, v: object) -> str:
        """Docker Compose escapes '
        if v is None or v == "":
            return ""
        s = str(v).strip()
        if "$$" in s:
            s = s.replace("$$", "$")
        return s
    public_base_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:3000"
    assets_images_dir: str = _default_assets_images_dir()
    export_max_rows: int = 500_000
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:1.5b"
    ollama_timeout_seconds: float = 90.0

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def sync_database_url(self) -> str:
        return self.database_url.replace("+asyncpg", "")


@lru_cache
def get_settings() -> Settings:
    return Settings()
 as '$' in .env; the rest must be a valid bcrypt hash."""
        if v is None or v == "":
            return ""
        s = str(v).strip()
        if "$$" in s:
            s = s.replace("$$", "$")
        return s
    public_base_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:3000"
    assets_images_dir: str = _default_assets_images_dir()
    export_max_rows: int = 500_000
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:1.5b"
    ollama_timeout_seconds: float = 90.0

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def sync_database_url(self) -> str:
        return self.database_url.replace("+asyncpg", "")


@lru_cache
def get_settings() -> Settings:
    return Settings()
