import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import User

DATA_DIR = Path(__file__).parent / "data"

# Every demo account signs in with this password. For local demos only.
DEMO_PASSWORD = "Password123!"


def load_demo_emails() -> list[str]:
    rows = json.loads((DATA_DIR / "users.json").read_text(encoding="utf-8"))
    return [row["email"] for row in rows]


def seed_users(db: Session) -> int:
    """Insert demo users whose email doesn't exist yet. Returns how many were added.

    Safe to re-run: existing accounts are left untouched.
    """
    rows = json.loads((DATA_DIR / "users.json").read_text(encoding="utf-8"))
    existing = set(db.scalars(select(User.email)))
    new_rows = [row for row in rows if row["email"] not in existing]
    if new_rows:
        password_hash = hash_password(DEMO_PASSWORD)  # one hash is enough: same password for all
        db.add_all(User(password_hash=password_hash, **row) for row in new_rows)
        db.commit()
    return len(new_rows)
