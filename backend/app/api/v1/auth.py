from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, Response

from app.api.dependencies import CurrentUser, get_auth_service
from app.core.config import settings
from app.core.exceptions import UnauthorizedError
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut
from app.services.auth_service import AuthService, AuthTokens

router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_COOKIE = "refresh_token"
# The refresh cookie is only sent to the auth endpoints, never to product routes.
REFRESH_COOKIE_PATH = "/api/v1/auth"

AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


def _issue_tokens(tokens: AuthTokens, response: Response) -> TokenResponse:
    """Refresh token goes into an HttpOnly cookie; the access token goes in the body."""
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=tokens.refresh_token,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        httponly=True,  # not readable from JavaScript
        secure=settings.cookie_secure,
        samesite="lax",  # not sent on cross-site POSTs, which blocks CSRF on /refresh
        path=REFRESH_COOKIE_PATH,
    )
    response.headers["Cache-Control"] = "no-store"
    return TokenResponse(
        access_token=tokens.access_token,
        expires_in=settings.access_token_expire_minutes * 60,
    )


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(body: RegisterRequest, response: Response, service: AuthServiceDep):
    return _issue_tokens(service.register(body.name, body.email, body.password), response)


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, response: Response, service: AuthServiceDep):
    return _issue_tokens(service.login(body.email, body.password), response)


@router.post("/refresh", response_model=TokenResponse)
def refresh(
    response: Response,
    service: AuthServiceDep,
    refresh_token: Annotated[str | None, Cookie()] = None,
):
    if not refresh_token:
        raise UnauthorizedError("Missing refresh token")
    return _issue_tokens(service.refresh(refresh_token), response)


@router.post("/logout", status_code=204)
def logout(
    response: Response,
    service: AuthServiceDep,
    refresh_token: Annotated[str | None, Cookie()] = None,
):
    # Always succeeds: signing out twice, or with no cookie, leaves the same end state.
    if refresh_token:
        service.logout(refresh_token)
    response.delete_cookie(REFRESH_COOKIE, path=REFRESH_COOKIE_PATH)
    response.headers["Cache-Control"] = "no-store"


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user
