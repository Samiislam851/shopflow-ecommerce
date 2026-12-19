from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.user import Role


class _Credentials(BaseModel):
    # Trim surrounding whitespace on every string, as the frontend does.
    model_config = ConfigDict(str_strip_whitespace=True)

    email: EmailStr = Field(max_length=255)

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, value: str) -> str:
        # One account per address, whatever the capitalization.
        return value.lower()


class RegisterRequest(_Credentials):
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(_Credentials):
    # No length rules here: login only checks credentials, it never reveals the password policy.
    password: str = Field(max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int  # access token lifetime in seconds


class UserOut(BaseModel):
    """The signed-in user's profile (GET /auth/me). Never includes the password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: Role
    created_at: datetime
