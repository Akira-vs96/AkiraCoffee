# Backend Overview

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
- `users.db`: Generated SQLite database file (created automatically on first run; safe to delete for a clean restart).

