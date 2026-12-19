import math

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.models import Review, User
from app.repositories.product_repository import ProductRepository
from app.repositories.review_repository import ReviewRepository
from app.schemas.review import ReviewIn, ReviewOut, ReviewPage


def _mask(email: str) -> str:
    return f"{email.split('@')[0][:2]}***"


class ReviewService:
    def __init__(
        self, db: Session, reviews: ReviewRepository, products: ProductRepository
    ) -> None:
        self.db = db
        self.reviews = reviews
        self.products = products

    def _require_product(self, product_id: int) -> None:
        if self.products.get(product_id) is None:
            raise NotFoundError("Product not found")

    def list_reviews(self, product_id: int, page: int, page_size: int) -> ReviewPage:
        self._require_product(product_id)
        rows, total = self.reviews.list_for_product(product_id, page, page_size)
        return ReviewPage(
            items=[self._out(review, email) for review, email in rows],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=math.ceil(total / page_size),
        )

    def create(self, product_id: int, user_id: int, data: ReviewIn) -> ReviewOut:
        self._require_product(product_id)
        review = Review(
            product_id=product_id, user_id=user_id, rating=data.rating, comment=data.comment
        )
        try:
            self.reviews.add(review)
        except IntegrityError:
            # The unique (user, product) constraint decides, so two racing requests
            # cannot both succeed.
            self.db.rollback()
            raise ConflictError("You have already reviewed this product") from None
        self.db.commit()
        return self._out(review, self.db.get(User, user_id).email)

    def get_mine(self, product_id: int, user_id: int) -> ReviewOut:
        review = self.reviews.get_by_user(product_id, user_id)
        if review is None:
            raise NotFoundError("Review not found")
        return self._out(review, self.db.get(User, user_id).email)

    def update(self, product_id: int, user_id: int, data: ReviewIn) -> ReviewOut:
        review = self.reviews.get_by_user(product_id, user_id)
        if review is None:
            raise NotFoundError("Review not found")
        self.reviews.touch(review, data.rating, data.comment)
        self.db.commit()
        return self._out(review, self.db.get(User, user_id).email)

    def delete(self, product_id: int, user_id: int) -> None:
        self.reviews.delete_by_user(product_id, user_id)
        self.db.commit()

    @staticmethod
    def _out(review: Review, email: str) -> ReviewOut:
        return ReviewOut(
            id=review.id,
            author=_mask(email),
            rating=review.rating,
            comment=review.comment,
            created_at=review.created_at,
            updated_at=review.updated_at,
        )
