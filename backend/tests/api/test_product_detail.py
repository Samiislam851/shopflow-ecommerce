import pytest
from sqlalchemy.exc import IntegrityError

from app.models import Product, ProductImage, ProductVariant

URL = "/api/v1/products"


def make(db, **kw):
    product = Product(**{"name": "Phone", "price": 1000, "stock": 5, **kw})
    db.add(product)
    db.commit()
    return product


def test_brand_is_returned_and_optional(client, db_session):
    branded = make(db_session, name="A", brand="Xiaomi")
    plain = make(db_session, name="B")
    assert client.get(f"{URL}/{branded.id}").json()["brand"] == "Xiaomi"
    assert client.get(f"{URL}/{plain.id}").json()["brand"] is None


def test_images_come_back_in_position_order(client, db_session):
    p = make(db_session)
    db_session.add_all(
        [
            ProductImage(product_id=p.id, url="c", position=2),
            ProductImage(product_id=p.id, url="a", position=0),
            ProductImage(product_id=p.id, url="b", position=1),
        ]
    )
    db_session.commit()
    images = client.get(f"{URL}/{p.id}").json()["images"]
    assert [i["url"] for i in images] == ["a", "b", "c"]


def test_two_images_cannot_share_a_position(db_session):
    p = make(db_session)
    db_session.add_all(
        [ProductImage(product_id=p.id, url="a", position=0), ProductImage(product_id=p.id, url="b", position=0)]
    )
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_product_without_extras_has_empty_lists(client, db_session):
    body = client.get(f"{URL}/{make(db_session).id}").json()
    assert body["images"] == []
    assert body["variants"] == []
    assert body["average_rating"] is None
    assert body["review_count"] == 0


def test_stock_is_the_sum_of_variant_stock_and_price_falls_back(client, db_session):
    p = make(db_session, price=1000, stock=99)
    db_session.add_all(
        [
            ProductVariant(product_id=p.id, name="128GB", color="Black", stock=3, position=0),
            ProductVariant(product_id=p.id, name="256GB", color="Black", price=1500, stock=4, position=1),
        ]
    )
    db_session.commit()
    body = client.get(f"{URL}/{p.id}").json()
    assert body["stock"] == 7  # the product's own 99 is ignored
    assert [(v["name"], v["price"], v["stock"]) for v in body["variants"]] == [
        ("128GB", 1000, 3),
        ("256GB", 1500, 4),
    ]
    # the listing shows the same total
    listed = next(i for i in client.get(URL).json()["items"] if i["id"] == p.id)
    assert listed["stock"] == 7


def test_same_name_in_two_colors_is_allowed_but_not_twice(db_session):
    p = make(db_session)
    db_session.add_all(
        [
            ProductVariant(product_id=p.id, name="128GB", color="Black"),
            ProductVariant(product_id=p.id, name="128GB", color="White"),
        ]
    )
    db_session.commit()
    db_session.add(ProductVariant(product_id=p.id, name="128GB", color="Black"))
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_variant_stock_cannot_be_negative(db_session):
    p = make(db_session)
    db_session.add(ProductVariant(product_id=p.id, name="X", stock=-1))
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_in_stock_filter_uses_variant_stock(client, db_session):
    sold_out = make(db_session, name="SoldOut", stock=50)  # own stock ignored: variants win
    db_session.add(ProductVariant(product_id=sold_out.id, name="A", stock=0))
    available = make(db_session, name="Available", stock=0)
    db_session.add_all(
        [ProductVariant(product_id=available.id, name="A", stock=0), ProductVariant(product_id=available.id, name="B", stock=2)]
    )
    make(db_session, name="Plain", stock=1)
    make(db_session, name="PlainEmpty", stock=0)
    db_session.commit()
    names = {p["name"] for p in client.get(URL, params={"in_stock": True}).json()["items"]}
    assert names == {"Available", "Plain"}


def test_deleting_a_product_removes_its_images_and_variants(db_session):
    p = make(db_session)
    db_session.add_all([ProductImage(product_id=p.id, url="a"), ProductVariant(product_id=p.id, name="A")])
    db_session.commit()
    db_session.delete(p)
    db_session.commit()
    assert db_session.query(ProductImage).count() == 0
    assert db_session.query(ProductVariant).count() == 0
