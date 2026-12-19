from sqlalchemy import and_, exists, func, or_, select
from sqlalchemy.orm import Session

from app.models import Product, ProductVariant, Review, Wishlist
from app.schemas.product import ProductQuery

SORT_ORDER = {
    "newest": Product.created_at.desc(),
    "price_asc": Product.price.asc(),
    "price_desc": Product.price.desc(),
    "name_asc": func.lower(Product.name).asc(),  # SQLite's default order puts "Z" before "a"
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
            # Products with variants are in stock when any variant is; others use own stock.
            variants = select(ProductVariant.id).where(ProductVariant.product_id == Product.id)
            stmt = stmt.where(
                or_(
                    and_(~exists(variants), Product.stock > 0),
                    exists(variants.where(ProductVariant.stock > 0)),
                )
            )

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

    def get_rating_summaries(self, product_ids: list[int]) -> dict[int, tuple[float, int]]:
        """(average rounded to 1 decimal, count) per product, in one query.
        Products with no reviews are absent from the result."""
        stmt = (
            select(Review.product_id, func.avg(Review.rating), func.count(Review.id))
            .where(Review.product_id.in_(product_ids))
            .group_by(Review.product_id)
        )
        return {pid: (round(float(avg), 1), count) for pid, avg, count in self.db.execute(stmt)}

    def get_wishlist_counts(self, product_ids: list[int]) -> dict[int, int]:
        """How many users have each product on their wishlist, in one query.
        Products nobody saved are absent from the result."""
        stmt = (
            select(Wishlist.product_id, func.count(Wishlist.id))
            .where(Wishlist.product_id.in_(product_ids))
            .group_by(Wishlist.product_id)
        )
        return dict(self.db.execute(stmt).all())

    def list_categories(self) -> list[str]:
        stmt = (
            select(Product.category)
            .where(Product.category.is_not(None))
            .distinct()
            .order_by(Product.category)
        )
        return list(self.db.scalars(stmt))
