import pytest

from app.models import Product

pytestmark = pytest.mark.usefixtures("products")

URL = "/api/v1/products"


def test_list_is_paginated_with_totals(client):
    body = client.get(URL).json()
    assert body["total"] == 32
    assert body["page"] == 1
    assert body["page_size"] == 12
    assert body["total_pages"] == 3
    assert len(body["items"]) == 12


def test_pages_do_not_overlap(client):
    ids = []
    for page in (1, 2, 3):
        ids += [p["id"] for p in client.get(URL, params={"page": page, "page_size": 12}).json()["items"]]
    assert len(ids) == 32
    assert len(set(ids)) == 32


def test_page_past_the_end_is_empty_not_an_error(client):
    body = client.get(URL, params={"page": 99}).json()
    assert body["items"] == []
    assert body["total"] == 32


def test_search_matches_name_and_description_case_insensitively(client):
    by_name = client.get(URL, params={"q": "action CAMERA"}).json()
    assert [p["name"] for p in by_name["items"]] == ["Action Camera"]

    by_description = client.get(URL, params={"q": "waterproof"}).json()
    assert [p["name"] for p in by_description["items"]] == ["Action Camera"]


def test_search_wildcards_are_literal(client):
    assert client.get(URL, params={"q": "%"}).json()["total"] == 0
    assert client.get(URL, params={"q": "_"}).json()["total"] == 0


def test_filter_by_category(client):
    body = client.get(URL, params={"category": "Camera"}).json()
    assert body["total"] == 1


def test_filter_by_price_range_is_inclusive(client):
    body = client.get(URL, params={"min_price": 10, "max_price": 30, "page_size": 50}).json()
    assert sorted(p["price"] for p in body["items"]) == [10, 20, 30]


def test_filter_in_stock(client):
    body = client.get(URL, params={"in_stock": True, "page_size": 50}).json()
    assert body["total"] > 0
    assert all(p["stock"] > 0 for p in body["items"])


def test_sort_price_ascending_and_descending(client):
    asc = [p["price"] for p in client.get(URL, params={"sort": "price_asc", "page_size": 50}).json()["items"]]
    desc = [p["price"] for p in client.get(URL, params={"sort": "price_desc", "page_size": 50}).json()["items"]]
    assert asc == sorted(asc)
    assert desc == sorted(desc, reverse=True)


def test_sort_by_name_ignores_letter_case(client, db_session):
    db_session.add_all([Product(name="apple", price=1), Product(name="Banana", price=1), Product(name="CHERRY", price=1)])
    db_session.commit()

    names = [p["name"] for p in client.get(URL, params={"sort": "name_asc", "page_size": 50}).json()["items"]]
    assert names == sorted(names, key=str.casefold)
    # "apple" must come before "Banana" and "CHERRY", not after them.
    assert names.index("apple") < names.index("Banana") < names.index("CHERRY")


@pytest.mark.parametrize(
    "params",
    [
        {"sort": "random"},
        {"page": 0},
        {"page_size": 0},
        {"page_size": 51},
        {"min_price": -1},
        {"min_price": 100, "max_price": 10},
        {"q": "x" * 101},
        {"page": "abc"},
        {"in_stock": "maybe"},
    ],
)
def test_invalid_query_is_rejected(client, params):
    assert client.get(URL, params=params).status_code == 422


def test_get_product(client):
    product_id = client.get(URL, params={"q": "Action"}).json()["items"][0]["id"]
    response = client.get(f"{URL}/{product_id}")
    assert response.status_code == 200
    assert response.json()["name"] == "Action Camera"


def test_product_with_missing_fields_is_returned_with_nulls(client):
    product_id = client.get(URL, params={"q": "Mystery"}).json()["items"][0]["id"]
    body = client.get(f"{URL}/{product_id}").json()
    assert body["description"] is None
    assert body["category"] is None
    assert body["image_url"] is None


def test_get_missing_product_is_404(client):
    response = client.get(f"{URL}/999999")
    assert response.status_code == 404
    assert response.json() == {"detail": "Product not found"}


def test_categories_are_distinct_sorted_and_skip_null(client):
    assert client.get(f"{URL}/categories").json() == ["A", "B", "Camera"]


HUGE = "99999999999999999999"  # larger than SQLite's 64-bit integer


@pytest.mark.parametrize(
    "params",
    [
        {"min_price": HUGE},
        {"max_price": HUGE},
        {"page": HUGE},
        {"min_price": 2_147_483_648},
        {"page": 2_147_483_648},
    ],
)
def test_oversized_integers_are_rejected_not_a_server_error(client, params):
    assert client.get(URL, params=params).status_code == 422


@pytest.mark.parametrize("product_id", [HUGE, 2_147_483_648, 0, -5])
def test_invalid_product_id_is_rejected(client, product_id):
    assert client.get(f"{URL}/{product_id}").status_code == 422


def test_largest_accepted_integers_still_work(client):
    biggest = 2_147_483_647
    assert client.get(f"{URL}/{biggest}").status_code == 404

    body = client.get(URL, params={"min_price": biggest, "max_price": biggest, "page": biggest}).json()
    assert body["items"] == []
    assert body["total"] == 0


def test_unknown_query_parameters_are_ignored(client):
    assert client.get(URL, params={"foo": "bar"}).status_code == 200
