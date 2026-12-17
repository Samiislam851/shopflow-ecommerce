from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Product
from app.schemas.product import ProductQuery

SORT_ORDER = {
    "newest": Product.created_at.desc(),
    "price_asc": Product.price.asc(),
    "price_desc": Product.price.desc(),
    "name_asc": Product.name.asc(),
}


class ProductRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, query: ProductQuery) -> tuple[list[Product], int]:
        stmt = select(Product)

        if query.q:
            # autoescape makes %, _ and \ in user input match literally
            stmt = stmt.where(
                or_(
                    Product.name.icontains(query.q, autoescape=True),
                    Product.description.icontains(query.q, autoescape=True),
                )
            )
        if query.category:
            stmt = stmt.where(Product.category == query.category)
        if query.min_price is not None:
            stmt = stmt.where(Product.price >= query.min_price)
        if query.max_price is not None:
            stmt = stmt.where(Product.price <= query.max_price)
        if query.in_stock:
            stmt = stmt.where(Product.stock > 0)

        total = self.db.scalar(select(func.count()).select_from(stmt.subquery()))

        # id as a tiebreaker keeps page boundaries stable
        stmt = (
            stmt.order_by(SORT_ORDER[query.sort], Product.id)
            .offset((query.page - 1) * query.page_size)
            .limit(query.page_size)
        )
        return list(self.db.scalars(stmt)), total

    def get(self, product_id: int) -> Product | None:
        return self.db.get(Product, product_id)

    def list_categories(self) -> list[str]:
        stmt = (
            select(Product.category)
            .where(Product.category.is_not(None))
            .distinct()
            .order_by(Product.category)
        )
        return list(self.db.scalars(stmt))
