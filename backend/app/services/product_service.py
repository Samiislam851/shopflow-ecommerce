import math

from app.core.exceptions import NotFoundError
from app.repositories.product_repository import ProductRepository
from app.schemas.product import ProductDetail, ProductPage, ProductQuery


class ProductService:
    def __init__(self, repository: ProductRepository) -> None:
        self.repository = repository

    def list_products(self, query: ProductQuery) -> ProductPage:
        products, total = self.repository.list(query)
        return ProductPage(
            items=products,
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
        detail.average_rating, detail.review_count = self.repository.get_rating_summary(product_id)
        return detail

    def list_categories(self) -> list[str]:
        return self.repository.list_categories()
