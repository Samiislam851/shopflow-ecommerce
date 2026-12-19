from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.repositories.product_repository import ProductRepository
from app.repositories.wishlist_repository import WishlistRepository
from app.schemas.wishlist import WishlistItem


class WishlistService:
    def __init__(
        self, db: Session, wishlist: WishlistRepository, products: ProductRepository
    ) -> None:
        self.db = db
        self.wishlist = wishlist
        self.products = products

    def list_items(self, user_id: int) -> list[WishlistItem]:
        return [WishlistItem.model_validate(w) for w in self.wishlist.list_for_user(user_id)]

    def add(self, user_id: int, product_id: int) -> None:
        if self.products.get(product_id) is None:
            raise NotFoundError("Product not found")
        self.wishlist.add(user_id, product_id)
        self.db.commit()

    def remove(self, user_id: int, product_id: int) -> None:
        self.wishlist.remove(user_id, product_id)
        self.db.commit()
