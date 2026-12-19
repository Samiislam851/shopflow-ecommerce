from sqlalchemy import delete, select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session, joinedload

from app.models import Wishlist


class WishlistRepository:
    """Every query is scoped to the given user, so nobody can reach another's list."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_user(self, user_id: int) -> list[Wishlist]:
        stmt = (
            select(Wishlist)
            .options(joinedload(Wishlist.product))
            .where(Wishlist.user_id == user_id)
            .order_by(Wishlist.created_at.desc(), Wishlist.id.desc())
        )
        return list(self.db.scalars(stmt))

    def product_ids_for_user(self, user_id: int) -> list[int]:
        """Only the ids, straight from the wishlists table: no product join."""
        stmt = (
            select(Wishlist.product_id)
            .where(Wishlist.user_id == user_id)
            .order_by(Wishlist.created_at.desc(), Wishlist.id.desc())
        )
        return list(self.db.scalars(stmt))

    def add(self, user_id: int, product_id: int) -> None:
        """Saving twice is a no-op: the unique (user, product) constraint decides."""
        stmt = (
            insert(Wishlist)
            .values(user_id=user_id, product_id=product_id)
            .on_conflict_do_nothing(index_elements=["user_id", "product_id"])
        )
        self.db.execute(stmt)

    def remove(self, user_id: int, product_id: int) -> None:
        self.db.execute(
            delete(Wishlist).where(
                Wishlist.user_id == user_id, Wishlist.product_id == product_id
            )
        )
