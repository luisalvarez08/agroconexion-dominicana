import logging
import os
import secrets
from functools import lru_cache
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)


def _build_database_url() -> str:
    direct_url = os.getenv("DATABASE_URL")
    if direct_url:
        return direct_url

    # Railway (plugin Postgres) y Supabase exponen estas variables.
    for env_var in ("POSTGRES_URL", "PGDATABASE_URL", "POSTGRESQL_URL"):
        value = os.getenv(env_var)
        if value:
            if value.startswith("postgres://"):
                value = value.replace("postgres://", "postgresql+psycopg://", 1)
            elif value.startswith("postgresql://"):
                value = value.replace("postgresql://", "postgresql+psycopg://", 1)
            return value

    sql_host = os.getenv("SQL_HOST")
    sql_user = os.getenv("SQL_USER")
    sql_password = os.getenv("SQL_PASSWORD")
    sql_db = os.getenv("SQL_DB_NAME")
    if sql_host and sql_user and sql_password and sql_db:
        return f"postgresql+psycopg://{sql_user}:{sql_password}@{sql_host}/{sql_db}"

    return "postgresql+psycopg://postgres:postgres@localhost:5432/demanoenmano"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "De Mano en Mano API"
    app_version: str = "1.0.0"
    app_env: str = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    database_url: str = Field(default_factory=_build_database_url)

    jwt_secret_key: str = Field(
        default_factory=lambda: os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(48)
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    cors_origins: str = (
        "http://localhost:3000,http://127.0.0.1:3000,capacitor://localhost,http://localhost"
    )
    auth_rate_limit_per_minute: int = 20

    @property
    def cors_origins_list(self) -> List[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip() and origin.strip() != "*"
        ]


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.app_env == "production" and (
        not os.getenv("JWT_SECRET_KEY")
        or settings.jwt_secret_key.startswith("CHANGE_ME")
    ):
        raise RuntimeError(
            "JWT_SECRET_KEY must be explicitly configured via environment variables in production."
        )
    if not os.getenv("JWT_SECRET_KEY"):
        logger.warning(
            "JWT_SECRET_KEY not set in environment; generated ephemeral development signing key."
        )
    return settings
