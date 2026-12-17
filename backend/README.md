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

## Configuration

The database location is set at the top of `main.py`:

```python
engine = create_engine("sqlite:///./shopflow.db", ...)
```

Change the path there to store the database elsewhere.
