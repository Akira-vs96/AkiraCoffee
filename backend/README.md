# Backend Overview

Backend uses PostgreSQL 16 and a normalized 3NF schema. Set `DATABASE_URL`,
`SECRET_KEY` and `ADMIN_PASSWORD` in the environment before production launch.

## Application Entry Points
- `app/__init__.py`: Flask application factory that wires CORS, registers all blueprints, and triggers database initialization on startup.
- `run.py`: Desktop-friendly launcher that boots the Flask API, performs a quick SQLite health check, and opens the React frontend inside a PyWebView window.

## Routes (HTTP API)
- `app/routes/main.py`: Minimal health-check endpoint returning a JSON banner so external services can verify the API is alive.
- `app/routes/auth.py`: Handles registration, login, logout, and session validation; enforces password policy and emits structured error codes.
- `app/routes/orders.py`: Full order and booking workflow, including customer-facing menu retrieval, cart submission, and admin status updates.
- `app/routes/comments.py`: Public review endpoints plus admin moderation utilities for approving, rejecting, or deleting feedback.

## Models (Data Access Layer)
- `app/models/user.py`: User persistence helpers covering account creation and credential validation against stored password hashes.
- `app/models/menu_item.py`: Read-only menu catalogue accessor that normalises SQLite rows to API-friendly dictionaries.
- `app/models/order.py`: Core business logic for food orders and table bookings, coordinating menu lookup, readiness timestamps, and admin reporting.
- `app/models/comment.py`: CRUD utilities for customer comments, including aggregate statistics used by the frontend reviews page.

## Utilities
- `app/utils/database.py`: Central SQLite helpers—creates connections with row factories, migrates schema (including menu availability), seeds baseline data, and provisions the default admin user.
- `app/utils/security.py`: Password hashing and validation helpers shared across authentication flows.

## Supporting Assets
- `app/requirements.txt`: Python dependency list for the backend service.
- PostgreSQL schema is created idempotently on application startup. The database
  volume is managed by Docker Compose as `postgres-data`.

## Local PostgreSQL startup

```bash
cp .env.example .env
docker compose up -d db backend frontend
```

The backend waits for the PostgreSQL health check and creates the 3NF schema on
startup. The default local credentials are intended only for development; set
strong `POSTGRES_PASSWORD`, `ADMIN_PASSWORD` and `SECRET_KEY` values in `.env`.

## Migrating an existing SQLite database

The old SQLite file is not used by the application anymore. Make a backup first,
start PostgreSQL, then run:

```bash
SQLITE_PATH=backend/data/users.db \
DATABASE_URL=postgresql://akira:password@localhost:5432/akira_coffee \
backend/.venv/bin/python backend/scripts/migrate_sqlite_to_postgres.py
```

The migration is idempotent for primary keys and imports users, menu items,
bookings, comments, orders and order items into the normalized tables.

