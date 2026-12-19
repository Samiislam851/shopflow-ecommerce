import json

from sqlalchemy import select

import seeds.products as seed_module
from app.models import Product


def run(db, monkeypatch, tmp_path, rows):
    (tmp_path / "products.json").write_text(json.dumps(rows), encoding="utf-8")
    monkeypatch.setattr(seed_module, "DATA_DIR", tmp_path)
    return seed_module.seed_products(db)


ROW = {"name": "Phone", "price": 10, "stock": 1, "brand": "Acme", "image_url": "u0", "images": ["u0", "u1", "u2"]}


def urls(db):
    product = db.scalar(select(Product).where(Product.name == "Phone"))
    return [i.url for i in product.images]


def test_seeds_the_gallery_in_order_and_is_repeatable(db_session, monkeypatch, tmp_path):
    assert run(db_session, monkeypatch, tmp_path, [ROW]) == 1
    assert urls(db_session) == ["u0", "u1", "u2"]
    assert run(db_session, monkeypatch, tmp_path, [ROW]) == 0
    assert urls(db_session) == ["u0", "u1", "u2"]


def test_without_images_the_cover_is_the_gallery(db_session, monkeypatch, tmp_path):
    run(db_session, monkeypatch, tmp_path, [{k: v for k, v in ROW.items() if k != "images"}])
    assert urls(db_session) == ["u0"]


def test_reseeding_replaces_an_old_gallery(db_session, monkeypatch, tmp_path):
    run(db_session, monkeypatch, tmp_path, [{k: v for k, v in ROW.items() if k != "images"}])
    run(db_session, monkeypatch, tmp_path, [ROW])
    assert urls(db_session) == ["u0", "u1", "u2"]
