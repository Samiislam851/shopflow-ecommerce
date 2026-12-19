from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query

from app.api.dependencies import get_product_service
from app.schemas.product import MAX_INT, ProductDetail, ProductPage, ProductQuery
from app.services.product_service import ProductService

router = APIRouter(prefix="/products", tags=["products"])

ProductServiceDep = Annotated[ProductService, Depends(get_product_service)]


@router.get("", response_model=ProductPage)
def list_products(query: Annotated[ProductQuery, Query()], service: ProductServiceDep):
    return service.list_products(query)


@router.get("/categories", response_model=list[str])
def list_categories(service: ProductServiceDep):
    return service.list_categories()


@router.get("/{product_id}", response_model=ProductDetail)
def get_product(
    product_id: Annotated[int, Path(ge=1, le=MAX_INT)], service: ProductServiceDep
):
    return service.get_product(product_id)
