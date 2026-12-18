from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: Literal["development", "test", "production"] = "development"
    database_url: str
    debug: bool = False
    # Required, no default. Each signs one token type; generate with `openssl rand -hex 32`.
    access_token_secret_key: str = Field(min_length=32)
    refresh_token_secret_key: str = Field(min_length=32)
    access_token_expire_minutes: int = 5
    refresh_token_expire_days: int = 7
    # Comma-separated browser origins allowed by CORS. Empty (default) disables CORS.
    cors_origins: Annotated[list[str], NoDecode] = []

    @property
    def cookie_secure(self) -> bool:
        # Secure cookies are only sent over HTTPS, so enable them in production only.
        return self.app_env == "production"

    @model_validator(mode="after")
    def token_secret_keys_must_differ(self) -> "Settings":
        if self.access_token_secret_key == self.refresh_token_secret_key:
            raise ValueError("ACCESS_TOKEN_SECRET_KEY and REFRESH_TOKEN_SECRET_KEY must be different")
        return self

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_cors_origins(cls, value):
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value


settings = Settings()
