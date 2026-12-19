import math

from app.core.exceptions import NotFoundError
from app.repositories.product_repository import ProductRepository
from app.schemas.product import ProductDetail, ProductOut, ProductPage, ProductQuery


class ProductService:
    def __init__(self, repository: ProductRepository) -> None:
        self.repository = repository

    def list_products(self, query: ProductQuery) -> ProductPage:
        products, total = self.repository.list(query)
        items = [ProductOut.model_validate(p) for p in products]
        self._add_ratings(items)
        return ProductPage(
            items=items,
            total=total,
            page=query.page,
            page_size=query.page_size,
            total_pages=math.ceil(total / query.page_size),
        )

    def get_product(self, product_id: int) -> ProductDetail:
        product = self.repository.get(product_id)
        if product is None:
            raise NotFoundError("Product not found")
        detail = ProductDetail.model_validate(product)
        self._add_ratings([detail])
        detail.wishlist_count = self.repository.get_wishlist_counts([product_id]).get(product_id, 0)
        return detail

    def _add_ratings(self, items: list[ProductOut]) -> None:
        summaries = self.repository.get_rating_summaries([i.id for i in items])
        for item in items:
            if item.id in summaries:
                item.average_rating, item.review_count = summaries[item.id]

    def list_categories(self) -> list[str]:
        return self.repository.list_categories()
