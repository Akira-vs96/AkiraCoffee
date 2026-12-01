"""One-time migration from the old SQLite schema to PostgreSQL 3NF.

Usage:
    SQLITE_PATH=./backend/data/users.db DATABASE_URL=... python backend/scripts/migrate_sqlite_to_postgres.py
"""

from __future__ import annotations

import os
import sys
import sqlite3
from datetime import datetime, timedelta, timezone


sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.utils.database import get_db_connection, init_db
from app.utils.security import hash_password


def rows(connection, table):
    try:
        return connection.execute(f'SELECT * FROM {table}').fetchall()
    except sqlite3.OperationalError:
        return []


def main():
    source_path = os.getenv('SQLITE_PATH', 'backend/data/users.db')
    sqlite_connection = sqlite3.connect(source_path)
    sqlite_connection.row_factory = sqlite3.Row
    init_db()
    postgres = get_db_connection()
    cursor = postgres.cursor()
    try:
        for user in rows(sqlite_connection, 'users'):
            cursor.execute(
                '''INSERT INTO users (id, username, email, password) VALUES (%s, %s, %s, %s)
                   ON CONFLICT (id) DO NOTHING''',
                (user['id'], user['username'], user['email'], user['password']),
            )
            cursor.execute("INSERT INTO user_roles (user_id, role_id) SELECT %s, id FROM roles WHERE code = 'USER' ON CONFLICT DO NOTHING", (user['id'],))

        for item in rows(sqlite_connection, 'menu_items'):
            cursor.execute('INSERT INTO menu_categories (code, name) VALUES (%s, %s) ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name RETURNING id', (item['category'], item['category']))
            category_id = cursor.fetchone()['id']
            cursor.execute('INSERT INTO menu_items (id, category_id, canonical_name, available) VALUES (%s, %s, %s, %s) ON CONFLICT (id) DO NOTHING', (item['id'], category_id, item['name'], bool(item['available'] if 'available' in item.keys() else 1)))
            for language in ('kk', 'ru'):
                name = item[f'name_{language}'] if f'name_{language}' in item.keys() else item['name']
                description = item[f'description_{language}'] if f'description_{language}' in item.keys() else item['description']
                cursor.execute('INSERT INTO menu_item_translations (menu_item_id, language_code, name, description) VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING', (item['id'], language, name or item['name'], description or ''))
            cursor.execute('INSERT INTO menu_item_prices (menu_item_id, amount) VALUES (%s, %s) ON CONFLICT (menu_item_id, currency) WHERE valid_to IS NULL DO NOTHING', (item['id'], item['price']))

        for booking in rows(sqlite_connection, 'table_bookings'):
            table_code = booking['table_type'] if str(booking['table_type']).startswith('table-') else 'table-1'
            start = datetime.strptime(f"{booking['booking_date']} {booking['booking_time']}", '%Y-%m-%d %H:%M').replace(tzinfo=timezone.utc)
            cursor.execute('SELECT id FROM restaurant_tables WHERE code = %s', (table_code,))
            table = cursor.fetchone()
            if not table:
                continue
            cursor.execute('''INSERT INTO bookings (id, user_id, table_id, starts_at, ends_at, guests, status_code, created_at)
                              VALUES (%s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING''',
                           (booking['id'], booking['user_id'], table['id'], start, start + timedelta(hours=4.5), booking['guests'], booking['status'], booking['created_at']))

        for comment in rows(sqlite_connection, 'comments'):
            cursor.execute('INSERT INTO comments (id, user_id, text, rating, status_code, created_at) VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING', (comment['id'], comment['user_id'], comment['text'], comment['rating'], comment['status'], comment['created_at']))

        for order in rows(sqlite_connection, 'food_orders'):
            cursor.execute(
                '''INSERT INTO orders (id, user_id, booking_id, order_type_code, status_code, total_amount, created_at, ready_at)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING''',
                (order['id'], order['user_id'], order['table_booking_id'], order['order_type'], order['status'],
                 order['total_price'], order['created_at'], order['ready_at']),
            )

        for item in rows(sqlite_connection, 'order_items'):
            cursor.execute(
                '''INSERT INTO order_items (id, order_id, menu_item_id, quantity, unit_price)
                   VALUES (%s, %s, %s, %s, %s) ON CONFLICT (id) DO NOTHING''',
                (item['id'], item['order_id'], item['menu_item_id'], item['quantity'], item['item_price']),
            )

        for table, column in [('users', 'id'), ('menu_items', 'id'), ('bookings', 'id'), ('orders', 'id'), ('order_items', 'id'), ('comments', 'id')]:
            cursor.execute(f"SELECT setval(pg_get_serial_sequence('{table}', '{column}'), COALESCE((SELECT MAX({column}) FROM {table}), 1), true)")

        postgres.commit()
        print('SQLite data migrated to PostgreSQL')
    except Exception:
        postgres.rollback()
        raise
    finally:
        postgres.close()
        sqlite_connection.close()


if __name__ == '__main__':
    main()
