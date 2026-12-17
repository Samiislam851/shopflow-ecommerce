import math

from app.core.exceptions import NotFoundError
from app.repositories.product_repository import ProductRepository
from app.schemas.product import ProductOut, ProductPage, ProductQuery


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

    def get_product(self, product_id: int) -> ProductOut:
        product = self.repository.get(product_id)
        if product is None:
            raise NotFoundError("Product not found")
        return ProductOut.model_validate(product)

    def list_categories(self) -> list[str]:
        return self.repository.list_categories()
