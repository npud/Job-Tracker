from pathlib import Path
from typing import Annotated, Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

rootEnvFile = Path(__file__).resolve().parents[3] / ".env"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=rootEnvFile,
        env_file_encoding="utf-8",
        extra="ignore",

    )

    environment: Literal["development", "test", "production"] = "development"

    database_url: str
    test_database_url: str | None = None

    jwt_secret: str
    jwt_expires_minutes: int = 60

    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:5173"]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def splitCorsOrigins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @property
    def isProduction(self) -> bool:
        return self.environment == "production"

settings = Settings() # pyright: ignore[reportCallIssue]