from datetime import UTC, datetime

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import Review, User


class ReviewRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_product(
        self, product_id: int, page: int, page_size: int
    ) -> tuple[list[tuple[Review, str]], int]:
        """Reviews newest first, each with its author's email."""
        total = self.db.scalar(
            select(func.count()).select_from(Review).where(Review.product_id == product_id)
        )
        stmt = (
            select(Review, User.email)
            .join(User, User.id == Review.user_id)
            .where(Review.product_id == product_id)
            .order_by(Review.created_at.desc(), Review.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return [(review, email) for review, email in self.db.execute(stmt)], total

    def get_by_user(self, product_id: int, user_id: int) -> Review | None:
        return self.db.scalar(
            select(Review).where(Review.product_id == product_id, Review.user_id == user_id)
        )

    def add(self, review: Review) -> Review:
        """Flush so the unique (user, product) constraint is checked now."""
        self.db.add(review)
        self.db.flush()
        return review

    def delete_by_user(self, product_id: int, user_id: int) -> None:
        self.db.execute(
            delete(Review).where(Review.product_id == product_id, Review.user_id == user_id)
        )

    def touch(self, review: Review, rating: int, comment: str | None) -> None:
        review.rating = rating
        review.comment = comment
        review.updated_at = datetime.now(UTC)
