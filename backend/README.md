# ShopFlow Backend

A minimal REST API built with [FastAPI](https://fastapi.tiangolo.com/) and SQLite (via SQLAlchemy).

## Requirements

- Python 3.10 or newer
- pip

## Setup

From the `backend` directory:

```bash
# 1. Create a virtual environment
python3 -m venv .venv

# 2. Activate it
source .venv/bin/activate          # macOS / Linux
# .venv\Scripts\activate           # Windows (cmd / PowerShell)

# 3. Install dependencies
pip install -r requirements.txt
```

## Run

```bash
uvicorn main:app --reload
```

The server starts at <http://127.0.0.1:8000>. The `--reload` flag restarts it automatically when you edit code; drop it for non-development use.

On first start the SQLite database file `shopflow.db` is created in the current directory, along with the `products` table. Run the command from the `backend` directory so the file ends up there.

To use a different port: `uvicorn main:app --reload --port 9000`.

## API docs

FastAPI generates interactive docs automatically:

- Swagger UI: <http://127.0.0.1:8000/docs>
- ReDoc: <http://127.0.0.1:8000/redoc>

## Endpoints

| Method | Path                    | Description          | Success |
| ------ | ----------------------- | -------------------- | ------- |
| GET    | `/products`             | List all products    | 200     |
| POST   | `/products`             | Create a product     | 201     |
| GET    | `/products/{id}`        | Get a product by ID  | 200     |

A missing product returns `404`.

### Example requests

```bash
# Create a product
curl -X POST http://127.0.0.1:8000/products \
  -H "Content-Type: application/json" \
  -d '{"name": "Mug", "price": 9.5}'

# List products
curl http://127.0.0.1:8000/products

# Get one product
curl http://127.0.0.1:8000/products/1
```

## Database schema

The SQLAlchemy models live in `app/models/`. The diagram below renders on GitHub and in most Markdown viewers.

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ wishlists : saves
    users ||--o| carts : owns
    users ||--o{ email_jobs : triggers
    carts ||--o{ cart_items : contains
    products ||--o{ wishlists : "appears in"
    products ||--o{ cart_items : "appears in"

    users {
        int id PK
        string email UK
        string password_hash
        datetime created_at
    }
    sessions {
        int id PK
        int user_id FK
        string token_hash UK
        datetime expires_at
        datetime revoked_at "nullable"
    }
    products {
        int id PK
        string name
        text description "nullable"
        string category "nullable"
        int price "whole taka, >= 0"
        int stock ">= 0"
        string image_url "nullable"
        datetime created_at
    }
    wishlists {
        int id PK
        int user_id FK "unique with product_id"
        int product_id FK "unique with user_id"
        datetime created_at
    }
    carts {
        int id PK
        int user_id FK, UK
        datetime updated_at
    }
    cart_items {
        int id PK
        int cart_id FK "unique with product_id"
        int product_id FK "unique with cart_id"
        int quantity "> 0"
    }
    email_jobs {
        int id PK
        int user_id FK
        string recipient
        string status "pending, sent, failed"
        int attempts
        text error "nullable"
        datetime next_attempt_at "nullable"
        datetime created_at
    }
```

### Migrations (Alembic)

Schema changes are managed with [Alembic](https://alembic.sqlalchemy.org/). `migrations/env.py` reads `DATABASE_URL` from the environment / `.env` and compares the database against the models in `app/models/`. Run these from `backend/`:

```bash
# Apply all migrations (creates the tables)
alembic upgrade head

# After changing a model: generate a migration, then review the file in migrations/versions/
alembic revision --autogenerate -m "describe the change"

# Check that models and migrations agree (exits non-zero if a migration is missing)
alembic check

# Roll back the last migration / show the current revision / print the SQL without running it
alembic downgrade -1
alembic current
alembic upgrade head --sql
```

New models must be imported in `app/models/__init__.py`, or autogenerate will not see them. Always read the generated migration before applying it. Autogenerate can miss renames, which show up as a drop plus an add.

A `shopflow.db` created by the legacy `main.py` has an incompatible `products` table, so `alembic upgrade head` fails on it. Delete it first (`rm shopflow.db`) or point `DATABASE_URL` at a new file.

### Constraints

| Table        | Constraint                                          |
| ------------ | --------------------------------------------------- |
| `users`      | `email` is unique                                   |
| `sessions`   | `token_hash` is unique (store a hash, never the raw token) |
| `wishlists`  | `(user_id, product_id)` is unique                   |
| `carts`      | `user_id` is unique, so each user has one cart      |
| `cart_items` | `(cart_id, product_id)` is unique; `quantity > 0`   |
| `products`   | `price >= 0` and `stock >= 0`                       |

### Delete behavior

- Deleting a **user** removes their sessions, wishlist entries, cart (and its items) and email jobs.
- Deleting a **cart** removes its items.
- Deleting a **product** removes it from wishlists and carts.

SQLite only enforces foreign keys when `PRAGMA foreign_keys=ON` is set on each connection. `app/core/database.py` does this.

Cart totals are not stored. Compute them from current product prices.

## Seed data

Sample electronics products (71, in 4 categories) live in `seeds/data/electronics_products.json`. Run the migrations first, then, from `backend/`:

```bash
python -m seeds.run
```

It skips products whose name already exists, so it is safe to run again. Prices are whole taka (BDT), floored, with no poisha. Stock is a placeholder (25). `image_url` links to images hosted on rokomari.com.

```
seeds/
├── data/
│   └── electronics_products.json   # seed data, one file per dataset
├── products.py                     # seed_products(db): loads the JSON, inserts new rows
└── run.py                          # entry point: python -m seeds.run
```

## Project structure

```
backend/
├── main.py            # App, database setup, model, and routes
├── requirements.txt   # Python dependencies
├── shopflow.db        # SQLite database (created on first run)
└── .venv/             # Virtual environment (not committed)
```

## Resetting the database

Stop the server and delete the database file. It is recreated, empty, on the next start:

```bash
rm shopflow.db
```

## Environment variables

Configuration for the `app/` package is read from environment variables, with `.env` as a local fallback (see `app/core/config.py`). Real environment variables win over `.env`.

```bash
cp .env.example .env
```

| Variable       | Required | Default       | Description                                                       |
| -------------- | -------- | ------------- | ----------------------------------------------------------------- |
| `DATABASE_URL` | yes      | none          | SQLAlchemy URL, e.g. `sqlite:///./shopflow.db` or a PostgreSQL URL |
| `APP_ENV`      | no       | `development` | `development`, `test` or `production`                             |
| `DEBUG`        | no       | `false`       | Log SQL statements when `true`                                    |

The app refuses to start if `DATABASE_URL` is missing. `.env` is gitignored; commit only `.env.example`.

## Configuration (legacy `main.py`)

The old single-file app does not read `.env`. Its database location is set at the top of `main.py`:

```python
engine = create_engine("sqlite:///./shopflow.db", ...)
```

Change the path there to store the database elsewhere.
