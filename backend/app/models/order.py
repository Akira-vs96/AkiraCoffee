import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models.menu_item import MenuItem
from app.utils.database import get_db_connection

logger = logging.getLogger(__name__)


def _as_datetime(value):
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(str(value).replace('Z', '+00:00'))


def _date_time(value):
    value = _as_datetime(value)
    return value.date().isoformat(), value.strftime('%H:%M')


class Order:
    @staticmethod
    def get_all_menu_items(lang='kk'):
        return MenuItem.get_all(lang)

    @staticmethod
    def create_food_order(user_id, cart_items, total_price=None, table_booking_id=None, order_type='dine_in'):
        if not cart_items:
            return False
        normalized_items = []
        for item in cart_items:
            item_id = int(item['id'])
            qty = int(item['quantity'])
            if qty < 1 or qty > 100:
                return False
            normalized_items.append((item_id, qty))

        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            ready_at = datetime.now(timezone.utc) + timedelta(minutes=15)
            if table_booking_id:
                cursor.execute(
                    "SELECT starts_at FROM bookings WHERE id = %s AND user_id = %s AND status_code = 'confirmed'",
                    (table_booking_id, user_id),
                )
                booking = cursor.fetchone()
                if booking:
                    ready_at = booking['starts_at']
                else:
                    table_booking_id = None

            item_ids = list({item_id for item_id, _ in normalized_items})
            cursor.execute(
                '''SELECT mi.id, mip.amount
                   FROM menu_items mi
                   JOIN menu_item_prices mip ON mip.menu_item_id = mi.id AND mip.valid_to IS NULL
                   WHERE mi.id = ANY(%s) AND mi.available = TRUE''',
                (item_ids,),
            )
            price_map = {row['id']: Decimal(str(row['amount'])) for row in cursor.fetchall()}
            for item_id, _ in normalized_items:
                if item_id not in price_map:
                    raise ValueError(f"Menu item {item_id} is unavailable")

            # Authoritative server-side total; ignore any client-supplied price/total.
            computed_total = sum(
                (price_map[item_id] * qty for item_id, qty in normalized_items),
                Decimal('0.00'),
            )
            cursor.execute(
                '''INSERT INTO orders (user_id, booking_id, order_type_code, status_code, total_amount, ready_at)
                   VALUES (%s, %s, %s, 'pending', %s, %s) RETURNING id''',
                (user_id, table_booking_id, order_type, computed_total, ready_at),
            )
            order_id = cursor.fetchone()['id']
            cursor.executemany(
                'INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price) VALUES (%s, %s, %s, %s)',
                [(order_id, item_id, qty, price_map[item_id]) for item_id, qty in normalized_items],
            )
            conn.commit()
            return True
        except Exception:
            conn.rollback()
            logger.exception('Ошибка при создании заказа')
            return False
        finally:
            conn.close()

    @staticmethod
    def check_and_update_order_status(user_id=None):
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            params = [datetime.now(timezone.utc)]
            query = "UPDATE orders SET status_code = 'served' WHERE status_code IN ('pending', 'in_progress') AND ready_at <= %s"
            if user_id is not None:
                query += ' AND user_id = %s'
                params.append(user_id)
            cursor.execute(query, params)
            conn.commit()
            return True
        except Exception:
            conn.rollback()
            logger.exception('Ошибка при обновлении статусов заказов')
            return False
        finally:
            conn.close()

    @staticmethod
    def _items(cursor, order_ids, lang='ru'):
        if not order_ids:
            return {}
        cursor.execute(
            '''SELECT oi.order_id, oi.quantity, oi.unit_price, mi.canonical_name AS name,
                      mi.id, mc.code AS category
               FROM order_items oi JOIN menu_items mi ON mi.id = oi.menu_item_id
               JOIN menu_categories mc ON mc.id = mi.category_id
               WHERE oi.order_id = ANY(%s)''',
            (order_ids,),
        )
        grouped = {}
        for row in cursor.fetchall():
            grouped.setdefault(row['order_id'], []).append({
                'quantity': row['quantity'], 'price': float(row['unit_price']),
                'name': row['name'], 'id': row['id'], 'category': row['category'],
            })
        return grouped

    @staticmethod
    def get_user_orders(user_id):
        Order.check_and_update_order_status(user_id)
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                '''SELECT o.id, o.total_amount, o.order_type_code, o.status_code, o.created_at, o.ready_at,
                          rt.code AS table_type, b.starts_at
                   FROM orders o LEFT JOIN bookings b ON b.id = o.booking_id
                   LEFT JOIN restaurant_tables rt ON rt.id = b.table_id
                   WHERE o.user_id = %s ORDER BY o.created_at DESC''',
                (user_id,),
            )
            rows = cursor.fetchall()
            item_map = Order._items(cursor, [row['id'] for row in rows])
            result = []
            for row in rows:
                booking_date, booking_time = _date_time(row['starts_at']) if row['starts_at'] else (None, None)
                result.append({
                    'id': row['id'], 'total_price': float(row['total_amount']), 'order_type': row['order_type_code'],
                    'status': row['status_code'], 'created_at': row['created_at'], 'ready_at': row['ready_at'],
                    'table_type': row['table_type'], 'booking_date': booking_date, 'booking_time': booking_time,
                    'items': item_map.get(row['id'], []),
                })
            return result
        except Exception:
            logger.exception('Ошибка при получении заказов пользователя %s', user_id)
            return []
        finally:
            conn.close()

    @staticmethod
    def get_all_orders():
        Order.check_and_update_order_status()
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                '''SELECT o.id, o.user_id, u.username, o.total_amount, o.order_type_code, o.status_code,
                          o.created_at, o.ready_at, rt.code AS table_type, b.starts_at
                   FROM orders o JOIN users u ON u.id = o.user_id
                   LEFT JOIN bookings b ON b.id = o.booking_id LEFT JOIN restaurant_tables rt ON rt.id = b.table_id
                   ORDER BY o.created_at DESC LIMIT 100''',
            )
            rows = cursor.fetchall()
            item_map = Order._items(cursor, [row['id'] for row in rows])
            result = []
            for row in rows:
                booking_date, booking_time = _date_time(row['starts_at']) if row['starts_at'] else (None, None)
                result.append({
                    'id': row['id'], 'user_id': row['user_id'], 'username': row['username'],
                    'total_price': float(row['total_amount']), 'order_type': row['order_type_code'],
                    'status': row['status_code'], 'created_at': row['created_at'], 'ready_at': row['ready_at'],
                    'table_type': row['table_type'], 'booking_date': booking_date, 'booking_time': booking_time,
                    'items': item_map.get(row['id'], []),
                })
            return result
        except Exception:
            logger.exception('Ошибка при получении всех заказов')
            return []
        finally:
            conn.close()

    @staticmethod
    def update_order_status(order_id, status):
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute('UPDATE orders SET status_code = %s WHERE id = %s', (status, order_id))
            conn.commit()
            return cursor.rowcount > 0
        except Exception:
            conn.rollback()
            logger.exception('Ошибка изменения статуса заказа')
            return False
        finally:
            conn.close()

    @staticmethod
    def cancel_order(order_id, user_id=None, is_admin=False):
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            if is_admin:
                cursor.execute(
                    "UPDATE orders SET status_code = 'cancelled' WHERE id = %s AND status_code IN ('pending', 'in_progress')",
                    (order_id,),
                )
            else:
                cursor.execute(
                    "UPDATE orders SET status_code = 'cancelled' WHERE id = %s AND user_id = %s AND status_code IN ('pending', 'in_progress')",
                    (order_id, user_id),
                )
            conn.commit()
            return cursor.rowcount > 0
        except Exception:
            conn.rollback()
            logger.exception('Ошибка отмены заказа')
            return False
        finally:
            conn.close()

    @staticmethod
    def cancel_booking(booking_id, user_id):
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                '''UPDATE bookings SET status_code = 'cancelled'
                   WHERE id = %s AND user_id = %s AND status_code = 'confirmed' AND starts_at > NOW()''',
                (booking_id, user_id),
            )
            conn.commit()
            return cursor.rowcount > 0, None
        except Exception:
            conn.rollback()
            logger.exception('Ошибка отмены бронирования')
            return False, None
        finally:
            conn.close()

    @staticmethod
    def get_active_booking(user_id):
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                '''SELECT b.id, b.starts_at, b.guests, rt.code AS table_type
                   FROM bookings b JOIN restaurant_tables rt ON rt.id = b.table_id
                   WHERE b.user_id = %s AND b.status_code = 'confirmed' AND b.starts_at >= NOW()
                   ORDER BY b.starts_at LIMIT 1''',
                (user_id,),
            )
            row = cursor.fetchone()
            if not row:
                return None
            date, time = _date_time(row['starts_at'])
            return {'id': row['id'], 'booking_date': date, 'booking_time': time, 'guests': row['guests'], 'table_type': row['table_type']}
        except Exception:
            logger.exception('Ошибка получения активной брони')
            return None
        finally:
            conn.close()

    @staticmethod
    def get_user_bookings(user_id):
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                '''SELECT b.id, b.starts_at, b.guests, rt.code AS table_type, b.status_code, b.created_at
                   FROM bookings b JOIN restaurant_tables rt ON rt.id = b.table_id
                   WHERE b.user_id = %s ORDER BY b.starts_at DESC''',
                (user_id,),
            )
            result = []
            for row in cursor.fetchall():
                date, time = _date_time(row['starts_at'])
                result.append({'id': row['id'], 'booking_date': date, 'booking_time': time, 'guests': row['guests'],
                               'table_type': row['table_type'], 'status': row['status_code'], 'created_at': row['created_at']})
            return result
        except Exception:
            logger.exception('Ошибка получения броней пользователя')
            return []
        finally:
            conn.close()

    @staticmethod
    def get_all_bookings():
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                '''SELECT b.id, b.user_id, u.username, b.starts_at, b.guests, rt.code AS table_type,
                          b.status_code, b.created_at
                   FROM bookings b JOIN users u ON u.id = b.user_id JOIN restaurant_tables rt ON rt.id = b.table_id
                   ORDER BY b.starts_at DESC''',
            )
            result = []
            for row in cursor.fetchall():
                date, time = _date_time(row['starts_at'])
                result.append({'id': row['id'], 'user_id': row['user_id'], 'username': row['username'],
                               'booking_date': date, 'booking_time': time, 'guests': row['guests'],
                               'table_type': row['table_type'], 'status': row['status_code'], 'created_at': row['created_at']})
            return result
        except Exception:
            logger.exception('Ошибка получения всех броней')
            return []
        finally:
            conn.close()

    @staticmethod
    def check_table_availability(date, time_str, table_type, booking_duration_hours=4.5):
        start = datetime.strptime(f'{date} {time_str}', '%Y-%m-%d %H:%M').replace(tzinfo=timezone.utc)
        end = start + timedelta(hours=booking_duration_hours)
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute('SELECT id, seats FROM restaurant_tables WHERE code = %s AND active = TRUE', (table_type,))
            table = cursor.fetchone()
            if not table:
                return False, 'Столик не найден'
            cursor.execute(
                '''SELECT 1 FROM bookings WHERE table_id = %s AND status_code = 'confirmed'
                   AND starts_at < %s AND ends_at > %s LIMIT 1''',
                (table['id'], end, start),
            )
            if cursor.fetchone():
                return False, 'Столик уже забронирован на это время'
            return True, None
        except Exception:
            logger.exception('Ошибка проверки доступности стола')
            return False, 'Ошибка при проверке доступности'
        finally:
            conn.close()

    @staticmethod
    def get_occupied_table_types(date, time_str, booking_duration_hours=4.5):
        start = datetime.strptime(f'{date} {time_str}', '%Y-%m-%d %H:%M').replace(tzinfo=timezone.utc)
        end = start + timedelta(hours=booking_duration_hours)
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                '''SELECT rt.code FROM bookings b JOIN restaurant_tables rt ON rt.id = b.table_id
                   WHERE b.status_code = 'confirmed' AND b.starts_at < %s AND b.ends_at > %s''',
                (end, start),
            )
            return [row['code'] for row in cursor.fetchall()]
        finally:
            conn.close()

    @staticmethod
    def create_table_booking(user_id, date, time, guests, table_type, duration_hours=4.5):
        start = datetime.strptime(f'{date} {time}', '%Y-%m-%d %H:%M').replace(tzinfo=timezone.utc)
        end = start + timedelta(hours=duration_hours)
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE')
            cursor.execute('SELECT id, seats FROM restaurant_tables WHERE code = %s AND active = TRUE FOR UPDATE', (table_type,))
            table = cursor.fetchone()
            if not table or table['seats'] < guests:
                return None, 'Выбранный столик не подходит по вместимости'
            cursor.execute(
                '''SELECT 1 FROM bookings WHERE table_id = %s AND status_code = 'confirmed'
                   AND starts_at < %s AND ends_at > %s LIMIT 1''',
                (table['id'], end, start),
            )
            if cursor.fetchone():
                return None, 'Столик уже забронирован на это время'
            cursor.execute(
                '''INSERT INTO bookings (user_id, table_id, starts_at, ends_at, guests, status_code, notes)
                   VALUES (%s, %s, %s, %s, %s, 'confirmed', %s) RETURNING id''',
                (user_id, table['id'], start, end, guests, None),
            )
            booking_id = cursor.fetchone()['id']
            conn.commit()
            return booking_id, None
        except Exception:
            conn.rollback()
            logger.exception('Ошибка создания брони')
            return None, 'Ошибка при создании бронирования'
        finally:
            conn.close()

    @staticmethod
    def can_book_for_today(time_str):
        try:
            requested = datetime.strptime(time_str, '%H:%M').time()
            limit = (datetime.now() + timedelta(hours=1)).time()
            if requested > limit:
                return True, None
            return False, f'Бронирование на сегодня возможно только на время позже {(datetime.now() + timedelta(hours=1)).strftime("%H:%M")}'
        except ValueError:
            return False, 'Неверный формат времени'
