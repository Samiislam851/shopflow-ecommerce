from datetime import UTC, datetime

import pytest

from app.core.exceptions import NotFoundError
from app.models import Product
from app.schemas.product import ProductQuery
from app.services.product_service import ProductService


class FakeProductRepository:
    """In-memory stand-in: lets the service be tested without a database."""

    def __init__(self, products: list[Product], total: int | None = None) -> None:
        self.products = products
        self.total = len(products) if total is None else total

    def list(self, query):
        return self.products, self.total

    def get(self, product_id):
        return next((p for p in self.products if p.id == product_id), None)

    def get_rating_summaries(self, product_ids):
        return {}

    def get_wishlist_counts(self, product_ids):
        return {}

    def list_categories(self):
        return ["A"]


def make_product(product_id: int) -> Product:
    return Product(
        id=product_id,
        name=f"P{product_id}",
        price=10,
        stock=1,
        created_at=datetime.now(UTC),
    )


@pytest.mark.parametrize(
    ("total", "page_size", "expected_pages"),
    [(0, 12, 0), (1, 12, 1), (12, 12, 1), (13, 12, 2), (25, 12, 3)],
)
def test_total_pages(total, page_size, expected_pages):
    service = ProductService(FakeProductRepository([], total=total))
    page = service.list_products(ProductQuery(page_size=page_size))
    assert page.total == total
    assert page.total_pages == expected_pages


def test_list_echoes_page_and_maps_items():
    service = ProductService(FakeProductRepository([make_product(1), make_product(2)]))
    page = service.list_products(ProductQuery(page=2, page_size=5))
    assert (page.page, page.page_size) == (2, 5)
    assert [p.id for p in page.items] == [1, 2]


def test_get_product_returns_product():
    service = ProductService(FakeProductRepository([make_product(7)]))
    assert service.get_product(7).name == "P7"


def test_get_missing_product_raises_not_found():
    service = ProductService(FakeProductRepository([]))
    with pytest.raises(NotFoundError):
        service.get_product(1)
