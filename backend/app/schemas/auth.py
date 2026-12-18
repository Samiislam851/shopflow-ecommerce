from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class _EmailMixin(BaseModel):
    email: EmailStr = Field(max_length=255)

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, value: str) -> str:
        # One account per address, whatever the capitalization.
        return value.lower()


class RegisterRequest(_EmailMixin):
    model_config = ConfigDict(str_strip_whitespace=True)

    password: str = Field(min_length=8, max_length=128)


class LoginRequest(_EmailMixin):
    # No length rules here: login only checks credentials, it never reveals the password policy.
    password: str = Field(max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int  # access token lifetime in seconds
