"""PostgreSQL connection management, 3NF schema and safe initial seed."""

from __future__ import annotations

import logging
import os
import threading
from contextlib import contextmanager

import psycopg2
from psycopg2 import pool
from psycopg2.extras import RealDictCursor

from app.utils.security import hash_password

LOGGER = logging.getLogger(__name__)
_POOL: pool.ThreadedConnectionPool | None = None
_POOL_LOCK = threading.Lock()


def _dsn() -> str:
    return os.getenv(
        'DATABASE_URL',
        'postgresql://akira:akira_password@db:5432/akira_coffee',
    )


def _get_pool() -> pool.ThreadedConnectionPool:
    global _POOL
    if _POOL is None:
        with _POOL_LOCK:
            if _POOL is None:
                _POOL = pool.ThreadedConnectionPool(1, 12, dsn=_dsn(), connect_timeout=5)
    return _POOL


class DatabaseConnection:
    """Compatibility wrapper returning mapping-like PostgreSQL rows."""

    def __init__(self, raw_connection):
        self._raw = raw_connection

    def cursor(self):
        return self._raw.cursor(cursor_factory=RealDictCursor)

    def commit(self):
        self._raw.commit()

    def rollback(self):
        self._raw.rollback()

    def close(self):
        # A SELECT also opens a PostgreSQL transaction. Reset it before the
        # pooled connection can be handed to another request; discard broken ones.
        close_conn = bool(getattr(self._raw, 'closed', False))
        if not close_conn:
            try:
                self._raw.rollback()
            except Exception:
                close_conn = True
        _get_pool().putconn(self._raw, close=close_conn)


def get_db_connection() -> DatabaseConnection:
    return DatabaseConnection(_get_pool().getconn())


@contextmanager
def transaction():
    connection = get_db_connection()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY, username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    PRIMARY KEY (user_id, role_id)
);
CREATE TABLE IF NOT EXISTS table_zones (
    id BIGSERIAL PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL
);
CREATE TABLE IF NOT EXISTS restaurant_tables (
    id BIGSERIAL PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE,
    zone_id BIGINT NOT NULL REFERENCES table_zones(id) ON DELETE RESTRICT,
    seats SMALLINT NOT NULL CHECK (seats BETWEEN 1 AND 50),
    position_x NUMERIC(5,2) NOT NULL DEFAULT 0, position_y NUMERIC(5,2) NOT NULL DEFAULT 0,
    shape VARCHAR(20) NOT NULL DEFAULT 'round', active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS booking_statuses (
    code VARCHAR(30) PRIMARY KEY, name VARCHAR(80) NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    table_id BIGINT NOT NULL REFERENCES restaurant_tables(id) ON DELETE RESTRICT,
    starts_at TIMESTAMPTZ NOT NULL, ends_at TIMESTAMPTZ NOT NULL,
    guests SMALLINT NOT NULL CHECK (guests BETWEEN 1 AND 50),
    status_code VARCHAR(30) NOT NULL REFERENCES booking_statuses(code) ON DELETE RESTRICT,
    notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS idx_bookings_table_interval ON bookings(table_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user_date ON bookings(user_id, starts_at DESC);
CREATE TABLE IF NOT EXISTS menu_categories (
    id BIGSERIAL PRIMARY KEY, code VARCHAR(60) NOT NULL UNIQUE, name VARCHAR(120) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS menu_items (
    id BIGSERIAL PRIMARY KEY, category_id BIGINT NOT NULL REFERENCES menu_categories(id) ON DELETE RESTRICT,
    canonical_name VARCHAR(160) NOT NULL UNIQUE, available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS menu_item_translations (
    menu_item_id BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    language_code VARCHAR(10) NOT NULL, name VARCHAR(160) NOT NULL, description TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (menu_item_id, language_code)
);
CREATE TABLE IF NOT EXISTS menu_item_prices (
    id BIGSERIAL PRIMARY KEY, menu_item_id BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    currency CHAR(3) NOT NULL DEFAULT 'KZT', amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(), valid_to TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_current_menu_item_price
    ON menu_item_prices(menu_item_id, currency) WHERE valid_to IS NULL;
CREATE TABLE IF NOT EXISTS order_types (code VARCHAR(30) PRIMARY KEY, name VARCHAR(80) NOT NULL);
CREATE TABLE IF NOT EXISTS order_statuses (code VARCHAR(30) PRIMARY KEY, name VARCHAR(80) NOT NULL);
CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    order_type_code VARCHAR(30) NOT NULL REFERENCES order_types(code) ON DELETE RESTRICT,
    status_code VARCHAR(30) NOT NULL REFERENCES order_statuses(code) ON DELETE RESTRICT,
    total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), ready_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_ready ON orders(status_code, ready_at);
CREATE TABLE IF NOT EXISTS order_items (
    id BIGSERIAL PRIMARY KEY, order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0), unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0)
);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE TABLE IF NOT EXISTS comment_statuses (code VARCHAR(30) PRIMARY KEY, name VARCHAR(80) NOT NULL);
CREATE TABLE IF NOT EXISTS comments (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    text TEXT NOT NULL, rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    status_code VARCHAR(30) NOT NULL REFERENCES comment_statuses(code) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comments_status_rating_created ON comments(status_code, rating DESC, created_at DESC);
CREATE TABLE IF NOT EXISTS payment_statuses (code VARCHAR(30) PRIMARY KEY, name VARCHAR(80) NOT NULL);
CREATE TABLE IF NOT EXISTS payments (
    id BIGSERIAL PRIMARY KEY, order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    provider VARCHAR(60) NOT NULL, provider_transaction_id VARCHAR(160) UNIQUE,
    amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0), currency CHAR(3) NOT NULL DEFAULT 'KZT',
    status_code VARCHAR(30) NOT NULL REFERENCES payment_statuses(code) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(60) NOT NULL, title VARCHAR(160) NOT NULL, body TEXT NOT NULL,
    read_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY, actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL, entity_type VARCHAR(60) NOT NULL, entity_id BIGINT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
"""


def _seed_reference_data(cursor):
    cursor.executemany(
        'INSERT INTO roles (code, name) VALUES (%s, %s) ON CONFLICT (code) DO NOTHING',
        [('USER', 'Пользователь'), ('ADMIN', 'Администратор'), ('BARISTA', 'Бариста')],
    )
    cursor.executemany(
        'INSERT INTO booking_statuses (code, name) VALUES (%s, %s) ON CONFLICT DO NOTHING',
        [('confirmed', 'Подтверждено'), ('cancelled', 'Отменено'), ('completed', 'Завершено'), ('no_show', 'Не пришёл')],
    )
    cursor.executemany(
        'INSERT INTO order_types (code, name) VALUES (%s, %s) ON CONFLICT DO NOTHING',
        [('dine_in', 'В кофейне'), ('takeaway', 'С собой'), ('delivery', 'Доставка')],
    )
    cursor.executemany(
        'INSERT INTO order_statuses (code, name) VALUES (%s, %s) ON CONFLICT DO NOTHING',
        [('pending', 'Новый'), ('in_progress', 'Готовится'), ('served', 'Выдан'), ('cancelled', 'Отменён')],
    )
    cursor.executemany(
        'INSERT INTO comment_statuses (code, name) VALUES (%s, %s) ON CONFLICT DO NOTHING',
        [('pending', 'На модерации'), ('approved', 'Опубликован'), ('rejected', 'Отклонён')],
    )
    cursor.executemany(
        'INSERT INTO payment_statuses (code, name) VALUES (%s, %s) ON CONFLICT DO NOTHING',
        [('pending', 'Ожидает оплаты'), ('paid', 'Оплачен'), ('failed', 'Ошибка'), ('refunded', 'Возвращён')],
    )


def _seed_tables(cursor):
    cursor.executemany(
        'INSERT INTO table_zones (code, name) VALUES (%s, %s) ON CONFLICT DO NOTHING',
        [('main', 'Основной зал'), ('window', 'У окна'), ('bar', 'Бар')],
    )
    cursor.execute('SELECT id, code FROM table_zones')
    zones = {row['code']: row['id'] for row in cursor.fetchall()}
    tables = [
        ('table-1', 'window', 2, 12, 18, 'round'), ('table-2', 'window', 2, 36, 18, 'round'),
        ('table-3', 'main', 4, 64, 18, 'round'), ('table-4', 'main', 4, 86, 18, 'round'),
        ('table-5', 'main', 6, 18, 55, 'square'), ('table-6', 'main', 4, 47, 55, 'round'),
        ('table-7', 'main', 6, 77, 55, 'square'), ('table-8', 'bar', 2, 18, 84, 'round'),
        ('table-9', 'bar', 2, 47, 84, 'round'), ('table-10', 'bar', 4, 77, 84, 'round'),
    ]
    cursor.executemany(
        '''INSERT INTO restaurant_tables (code, zone_id, seats, position_x, position_y, shape)
           VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (code) DO NOTHING''',
        [(code, zones[zone], seats, x, y, shape) for code, zone, seats, x, y, shape in tables],
    )


def _seed_menu(cursor):
    items = [
        ('coffee', 'Эспрессо', 850, 'Классический крепкий кофе'), ('coffee', 'Капучино', 1200, 'Кофе с молочной пенкой'),
        ('coffee', 'Латте', 1300, 'Нежный кофе с молоком'), ('coffee', 'Американо', 900, 'Чёрный кофе по-американски'),
        ('coffee', 'Мокка', 1400, 'Кофе с шоколадом'), ('coffee', 'Раф', 1500, 'Нежный сливочный кофе'),
        ('desserts', 'Чизкейк Нью-Йорк', 2200, 'Классический чизкейк'), ('desserts', 'Тирамису', 2000, 'Итальянский десерт с кофе'),
        ('desserts', 'Макарун', 700, 'Нежное миндальное печенье'), ('food', 'Авокадо-тост', 1900, 'Тост с авокадо и свежими овощами'),
        ('food', 'Клаб-сэндвич', 2400, 'Сэндвич с курицей и овощами'), ('food', 'Круассан', 1100, 'Свежий сливочный круассан'),
    ]
    cursor.executemany(
        'INSERT INTO menu_categories (code, name) VALUES (%s, %s) ON CONFLICT DO NOTHING',
        [('coffee', 'Кофе'), ('desserts', 'Десерты'), ('food', 'Еда')],
    )
    cursor.execute('SELECT id, code FROM menu_categories')
    categories = {row['code']: row['id'] for row in cursor.fetchall()}
    for category, name, price, description in items:
        cursor.execute(
            '''INSERT INTO menu_items (category_id, canonical_name) VALUES (%s, %s)
               ON CONFLICT (canonical_name) DO UPDATE SET category_id = EXCLUDED.category_id RETURNING id''',
            (categories[category], name),
        )
        item_id = cursor.fetchone()['id']
        for language_code in ('ru', 'kk'):
            cursor.execute(
                '''INSERT INTO menu_item_translations (menu_item_id, language_code, name, description)
                   VALUES (%s, %s, %s, %s) ON CONFLICT (menu_item_id, language_code) DO NOTHING''',
                (item_id, language_code, name, description),
            )
        cursor.execute(
            '''INSERT INTO menu_item_prices (menu_item_id, amount) VALUES (%s, %s)
               ON CONFLICT (menu_item_id, currency) WHERE valid_to IS NULL DO NOTHING''',
            (item_id, price),
        )


def init_db():
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(SCHEMA_SQL)
        _seed_reference_data(cursor)
        _seed_tables(cursor)
        _seed_menu(cursor)
        cursor.execute(
            '''INSERT INTO users (username, email, password) VALUES (%s, %s, %s)
               ON CONFLICT (username) DO NOTHING RETURNING id''',
            ('Akira', 'admin@akiracoffee.local', hash_password(os.getenv('ADMIN_PASSWORD', 'ChangeMe123!'))),
        )
        admin = cursor.fetchone()
        if admin:
            cursor.execute("SELECT id FROM roles WHERE code = 'ADMIN'")
            cursor.execute(
                'INSERT INTO user_roles (user_id, role_id) VALUES (%s, (SELECT id FROM roles WHERE code = %s)) ON CONFLICT DO NOTHING',
                (admin['id'], 'ADMIN'),
            )
        connection.commit()
        LOGGER.info('PostgreSQL 3NF schema initialized')
    except Exception:
        connection.rollback()
        LOGGER.exception('Database initialization failed')
        raise
    finally:
        connection.close()
