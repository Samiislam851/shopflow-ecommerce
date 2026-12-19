import pytest

from app.core.security import create_access_token
from app.models import Product, ProductVariant, Wishlist

URL = "/api/v1/wishlist"


def as_user(user_id):
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


@pytest.fixture
def product(db_session):
    p = Product(name="Phone", price=1000, stock=5)
    db_session.add(p)
    db_session.commit()
    return p


@pytest.fixture
def other_product(db_session):
    p = Product(name="Laptop", price=5000, stock=2)
    db_session.add(p)
    db_session.commit()
    return p


def test_needs_a_signed_in_user(client, product):
    assert client.get(URL).status_code == 401
    assert client.put(f"{URL}/{product.id}").status_code == 401
    assert client.delete(f"{URL}/{product.id}").status_code == 401


def test_add_list_remove(client, product, make_user):
    h = as_user(make_user())
    assert client.get(URL, headers=h).json() == []
    assert client.put(f"{URL}/{product.id}", headers=h).status_code == 204
    items = client.get(URL, headers=h).json()
    assert [i["product"]["id"] for i in items] == [product.id]
    assert items[0]["product"]["stock"] == 5
    assert "added_at" in items[0]
    assert client.delete(f"{URL}/{product.id}", headers=h).status_code == 204
    assert client.get(URL, headers=h).json() == []


def test_saving_twice_keeps_one_row(client, product, make_user, db_session):
    h = as_user(make_user())
    assert client.put(f"{URL}/{product.id}", headers=h).status_code == 204
    assert client.put(f"{URL}/{product.id}", headers=h).status_code == 204
    assert db_session.query(Wishlist).count() == 1


def test_the_list_and_the_product_page_count_everyone_who_saved_it(client, product, other_product, make_user):
    a = as_user(make_user("a@example.com"))
    b = as_user(make_user("b@example.com"))
    client.put(f"{URL}/{product.id}", headers=a)
    client.put(f"{URL}/{product.id}", headers=b)
    client.put(f"{URL}/{other_product.id}", headers=a)

    counts = {i["product"]["id"]: i["wishlist_count"] for i in client.get(URL, headers=a).json()}
    assert counts == {product.id: 2, other_product.id: 1}  # your own save counts too
    assert client.get(f"/api/v1/products/{product.id}").json()["wishlist_count"] == 2

    client.delete(f"{URL}/{product.id}", headers=b)
    assert client.get(f"/api/v1/products/{product.id}").json()["wishlist_count"] == 1


def test_a_product_nobody_saved_has_a_count_of_zero(client, product):
    assert client.get(f"/api/v1/products/{product.id}").json()["wishlist_count"] == 0


def test_removing_something_not_saved_is_204(client, product, make_user):
    assert client.delete(f"{URL}/{product.id}", headers=as_user(make_user())).status_code == 204


def test_unknown_product_is_404(client, make_user):
    assert client.put(f"{URL}/999", headers=as_user(make_user())).status_code == 404


@pytest.mark.parametrize("pid", ["0", "-1", "abc", "99999999999"])
def test_invalid_product_id_is_422(client, make_user, pid):
    assert client.put(f"{URL}/{pid}", headers=as_user(make_user())).status_code == 422


def test_lists_are_private(client, product, other_product, make_user):
    a = as_user(make_user("a@example.com"))
    b = as_user(make_user("b@example.com"))
    client.put(f"{URL}/{product.id}", headers=a)
    client.put(f"{URL}/{other_product.id}", headers=b)
    assert [i["product"]["id"] for i in client.get(URL, headers=a).json()] == [product.id]
    assert [i["product"]["id"] for i in client.get(URL, headers=b).json()] == [other_product.id]


def test_removing_only_touches_the_callers_entry(client, product, make_user):
    a = as_user(make_user("a@example.com"))
    b = as_user(make_user("b@example.com"))
    client.put(f"{URL}/{product.id}", headers=a)
    client.put(f"{URL}/{product.id}", headers=b)
    client.delete(f"{URL}/{product.id}", headers=b)
    assert len(client.get(URL, headers=a).json()) == 1
    assert client.get(URL, headers=b).json() == []


def test_newest_first(client, product, other_product, make_user):
    h = as_user(make_user())
    client.put(f"{URL}/{product.id}", headers=h)
    client.put(f"{URL}/{other_product.id}", headers=h)
    ids = [i["product"]["id"] for i in client.get(URL, headers=h).json()]
    assert ids == [other_product.id, product.id]


def test_stock_is_current_on_every_read(client, product, make_user, db_session):
    h = as_user(make_user())
    client.put(f"{URL}/{product.id}", headers=h)
    assert client.get(URL, headers=h).json()[0]["product"]["stock"] == 5
    product.stock = 0
    db_session.commit()
    assert client.get(URL, headers=h).json()[0]["product"]["stock"] == 0


def test_stock_is_the_variant_total(client, product, make_user, db_session):
    db_session.add_all(
        [
            ProductVariant(product_id=product.id, name="A", stock=3, position=0),
            ProductVariant(product_id=product.id, name="B", stock=4, position=1),
        ]
    )
    db_session.commit()
    h = as_user(make_user())
    client.put(f"{URL}/{product.id}", headers=h)
    assert client.get(URL, headers=h).json()[0]["product"]["stock"] == 7


def test_admin_has_no_wishlist(client, product, make_user, db_session):
    from app.models import User
    from app.models.user import Role

    uid = make_user("admin@example.com", name="Admin")
    db_session.get(User, uid).role = Role.ADMIN
    db_session.commit()
    h = as_user(uid)
    assert client.get(URL, headers=h).status_code == 403
    assert client.put(f"{URL}/{product.id}", headers=h).status_code == 403
    assert client.delete(f"{URL}/{product.id}", headers=h).status_code == 403
    assert db_session.query(Wishlist).count() == 0


def test_deleting_a_product_removes_it_from_lists(client, product, make_user, db_session):
    h = as_user(make_user())
    client.put(f"{URL}/{product.id}", headers=h)
    db_session.delete(product)
    db_session.commit()
    assert client.get(URL, headers=h).json() == []


def test_wishlist_items_show_ratings(client, product, make_user):
    from tests.api.test_reviews import URL as REVIEWS

    h = as_user(make_user())
    client.put(f"{URL}/{product.id}", headers=h)
    client.post(REVIEWS.format(product.id), json={"rating": 2}, headers=h)
    item = client.get(URL, headers=h).json()[0]["product"]
    assert (item["average_rating"], item["review_count"]) == (2.0, 1)


def test_summary_has_the_count_and_ids_only(client, product, other_product, make_user):
    h = as_user(make_user())
    assert client.get(f"{URL}/summary", headers=h).json() == {"count": 0, "product_ids": []}
    client.put(f"{URL}/{product.id}", headers=h)
    client.put(f"{URL}/{other_product.id}", headers=h)
    assert client.get(f"{URL}/summary", headers=h).json() == {
        "count": 2,
        "product_ids": [other_product.id, product.id],
    }


def test_summary_is_private_and_needs_a_customer(client, product, make_user, db_session):
    mine, theirs = as_user(make_user()), as_user(make_user("b@example.com"))
    client.put(f"{URL}/{product.id}", headers=mine)
    assert client.get(f"{URL}/summary", headers=theirs).json()["count"] == 0
    assert client.get(f"{URL}/summary").status_code == 401
