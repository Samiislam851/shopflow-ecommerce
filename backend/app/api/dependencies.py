from typing import Annotated

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.models import User
from app.models.user import Role
from app.repositories.product_repository import ProductRepository
from app.repositories.review_repository import ReviewRepository
from app.repositories.session_repository import SessionRepository
from app.repositories.user_repository import UserRepository
from app.repositories.wishlist_repository import WishlistRepository
from app.services.auth_service import AuthService
from app.services.product_service import ProductService
from app.services.review_service import ReviewService
from app.services.wishlist_service import WishlistService

DbSession = Annotated[Session, Depends(get_db)]

# auto_error=False so a missing header gives our own 401 (same body as every other 401).
bearer_scheme = HTTPBearer(auto_error=False)


def get_product_repository(db: DbSession) -> ProductRepository:
    return ProductRepository(db)


def get_product_service(
    repository: Annotated[ProductRepository, Depends(get_product_repository)],
) -> ProductService:
    return ProductService(repository)


def get_user_repository(db: DbSession) -> UserRepository:
    return UserRepository(db)


def get_session_repository(db: DbSession) -> SessionRepository:
    return SessionRepository(db)


def get_auth_service(
    db: DbSession,
    users: Annotated[UserRepository, Depends(get_user_repository)],
    sessions: Annotated[SessionRepository, Depends(get_session_repository)],
) -> AuthService:
    return AuthService(db, users, sessions)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    users: Annotated[UserRepository, Depends(get_user_repository)],
) -> User:
    """The user behind the `Authorization: Bearer <access token>` header, or 401."""
    if credentials is None:
        raise UnauthorizedError("Not authenticated")
    try:
        user_id = decode_access_token(credentials.credentials)
    except (jwt.InvalidTokenError, ValueError):
        raise UnauthorizedError("Invalid or expired token") from None
    user = users.get(user_id)
    if user is None:  # the account was deleted after the token was issued
        raise UnauthorizedError("Invalid or expired token")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(*roles: Role):
    """Dependency factory: 401 when not signed in, 403 when the role is not allowed."""

    def check(user: CurrentUser) -> User:
        if user.role not in roles:
            raise ForbiddenError("You do not have permission to do this")
        return user

    return check


# Only plain customers write reviews or keep a wishlist; admins can read reviews only.
CustomerUser = Annotated[User, Depends(require_role(Role.USER))]


def get_review_repository(db: DbSession) -> ReviewRepository:
    return ReviewRepository(db)


def get_review_service(
    db: DbSession,
    reviews: Annotated[ReviewRepository, Depends(get_review_repository)],
    products: Annotated[ProductRepository, Depends(get_product_repository)],
) -> ReviewService:
    return ReviewService(db, reviews, products)


def get_wishlist_repository(db: DbSession) -> WishlistRepository:
    return WishlistRepository(db)


def get_wishlist_service(
    db: DbSession,
    wishlist: Annotated[WishlistRepository, Depends(get_wishlist_repository)],
    products: Annotated[ProductRepository, Depends(get_product_repository)],
) -> WishlistService:
    return WishlistService(db, wishlist, products)
