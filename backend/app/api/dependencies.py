from typing import Annotated

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.repositories.product_repository import ProductRepository
from app.repositories.review_repository import ReviewRepository
from app.repositories.session_repository import SessionRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.services.product_service import ProductService
from app.services.review_service import ReviewService

DbSession = Annotated[Session, Depends(get_db)]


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


def get_current_user_id(x_user_id: Annotated[int | None, Header(ge=1)] = None) -> int:
    """TEMPORARY stand-in until authentication is built: trusts an X-User-Id header.

    Replace the body with access-token verification; the routes using it stay the same.
    """
    if x_user_id is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return x_user_id


def get_review_repository(db: DbSession) -> ReviewRepository:
    return ReviewRepository(db)


def get_review_service(
    db: DbSession,
    reviews: Annotated[ReviewRepository, Depends(get_review_repository)],
    products: Annotated[ProductRepository, Depends(get_product_repository)],
) -> ReviewService:
    return ReviewService(db, reviews, products)
