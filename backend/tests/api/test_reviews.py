import pytest

from app.core.security import create_access_token

from app.models import Product

URL = "/api/v1/products/{}/reviews"


@pytest.fixture
def product(db_session):
    p = Product(name="Phone", price=1000, stock=5)
    db_session.add(p)
    db_session.commit()
    return p


def as_user(user_id):
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def test_create_and_list_with_masked_author(client, product, make_user):
    uid = make_user("alice@example.com")
    res = client.post(URL.format(product.id), json={"rating": 5, "comment": "  Great  "}, headers=as_user(uid))
    assert res.status_code == 201
    assert res.json()["comment"] == "Great"
    body = client.get(URL.format(product.id)).json()  # reading is public
    assert body["total"] == 1
    assert body["items"][0]["author"] == "al***"
    assert "alice" not in str(body)


def test_writing_needs_a_signed_in_user(client, product):
    assert client.post(URL.format(product.id), json={"rating": 5}).status_code == 401
    assert client.put(URL.format(product.id) + "/mine", json={"rating": 5}).status_code == 401
    assert client.delete(URL.format(product.id) + "/mine").status_code == 401


def test_one_review_per_user_per_product(client, product, make_user):
    uid = make_user()
    assert client.post(URL.format(product.id), json={"rating": 4}, headers=as_user(uid)).status_code == 201
    again = client.post(URL.format(product.id), json={"rating": 1}, headers=as_user(uid))
    assert again.status_code == 409
    assert client.get(URL.format(product.id)).json()["total"] == 1


@pytest.mark.parametrize("payload", [{"rating": 0}, {"rating": 6}, {"rating": "x"}, {}, {"rating": 3, "comment": "x" * 1001}])
def test_invalid_review_is_422(client, product, make_user, payload):
    res = client.post(URL.format(product.id), json=payload, headers=as_user(make_user()))
    assert res.status_code == 422


def test_unknown_product_is_404(client, make_user):
    uid = make_user()
    assert client.post(URL.format(999), json={"rating": 5}, headers=as_user(uid)).status_code == 404
    assert client.get(URL.format(999)).status_code == 404


def test_update_changes_only_my_review(client, product, make_user):
    a, b = make_user("a@example.com"), make_user("b@example.com")
    client.post(URL.format(product.id), json={"rating": 5}, headers=as_user(a))
    client.post(URL.format(product.id), json={"rating": 3}, headers=as_user(b))
    res = client.put(URL.format(product.id) + "/mine", json={"rating": 1, "comment": "meh"}, headers=as_user(a))
    assert res.status_code == 200
    ratings = {r["author"]: r["rating"] for r in client.get(URL.format(product.id)).json()["items"]}
    assert ratings == {"a***": 1, "b***": 3}


def test_update_without_a_review_is_404(client, product, make_user):
    res = client.put(URL.format(product.id) + "/mine", json={"rating": 2}, headers=as_user(make_user()))
    assert res.status_code == 404


def test_delete_only_removes_my_review_and_is_repeatable(client, product, make_user):
    a, b = make_user("a@example.com"), make_user("b@example.com")
    client.post(URL.format(product.id), json={"rating": 5}, headers=as_user(a))
    client.post(URL.format(product.id), json={"rating": 3}, headers=as_user(b))
    assert client.delete(URL.format(product.id) + "/mine", headers=as_user(a)).status_code == 204
    assert client.delete(URL.format(product.id) + "/mine", headers=as_user(a)).status_code == 204
    assert client.get(URL.format(product.id)).json()["total"] == 1
    # after deleting, the user may review again
    assert client.post(URL.format(product.id), json={"rating": 2}, headers=as_user(a)).status_code == 201


def test_reviews_are_newest_first_and_paginated(client, product, make_user):
    for i in range(3):
        uid = make_user(f"u{i}@example.com")
        client.post(URL.format(product.id), json={"rating": 5, "comment": f"c{i}"}, headers=as_user(uid))
    page = client.get(URL.format(product.id), params={"page_size": 2}).json()
    assert [r["comment"] for r in page["items"]] == ["c2", "c1"]
    assert (page["total"], page["total_pages"]) == (3, 2)
    assert client.get(URL.format(product.id), params={"page_size": 51}).status_code == 422


def test_product_detail_shows_average_and_count(client, product, make_user):
    for i, rating in enumerate([5, 4, 4]):
        client.post(URL.format(product.id), json={"rating": rating}, headers=as_user(make_user(f"u{i}@example.com")))
    body = client.get(f"/api/v1/products/{product.id}").json()
    assert body["average_rating"] == 4.3
    assert body["review_count"] == 3
