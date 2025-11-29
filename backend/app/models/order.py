import logging
from datetime import datetime, timedelta

from app.models.menu_item import MenuItem
from app.utils.database import get_db_connection


logger = logging.getLogger(__name__)

class Order:
    
    # --- УТИЛИТЫ ---
    @staticmethod
    def get_all_menu_items(lang='kk'):
        """
        Получает все товары меню.
        
        Args:
            lang: Язык ('kk' или 'ru'), по умолчанию 'kk'
        """
        return MenuItem.get_all(lang)

    # --- ЛОГИКА ЗАКАЗОВ ЕДЫ/КОФЕ ---

    @staticmethod
    def create_food_order(user_id, cart_items, total_price, table_booking_id=None, order_type='dine_in'):
        """Создает заказ еды/кофе. Время готовности зависит от наличия брони."""
        conn = get_db_connection()
        try:
            c = conn.cursor()
            
            ready_at = datetime.now() + timedelta(minutes=15) # По умолчанию +15 минут

            # Логика: Если заказ привязан к бронированию, ready_at = время начала бронирования
            if table_booking_id:
                c.execute('''
                    SELECT booking_date, booking_time FROM table_bookings WHERE id = ? AND status = 'confirmed'
                ''', (table_booking_id,))
                
                booking_info = c.fetchone()
                
                if booking_info:
                    booking_date_str, booking_time_str = booking_info
                    
                    # Объединяем дату и время бронирования в один datetime объект
                    booking_datetime_str = f"{booking_date_str} {booking_time_str}"
                    booking_datetime = datetime.strptime(booking_datetime_str, '%Y-%m-%d %H:%M')
                    
                    # Время готовности = Время бронирования (чтобы было готово к приходу)
                    ready_at = booking_datetime
                    logger.info(
                        "Заказ привязан к бронированию %s. Время готовности установлено на %s",
                        table_booking_id,
                        ready_at
                    )
                else:
                    missing_booking_id = table_booking_id
                    table_booking_id = None # Сбрасываем ID, если бронь не найдена/не подтверждена
                    logger.warning(
                        "Бронирование %s не найдено или не подтверждено. Используется стандартное время готовности.",
                        missing_booking_id
                    )

            
            # 1. Создаем запись в food_orders
            c.execute('''
                INSERT INTO food_orders (user_id, total_price, table_booking_id, order_type, status, created_at, ready_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (user_id, total_price, table_booking_id, order_type, 'pending', datetime.now(), ready_at))
            
            order_id = c.lastrowid
            
            # 2. Добавляем товары в order_items
            order_items_data = []
            for item in cart_items:
                # cart_items: [{'id': 1, 'price': 120, 'quantity': 1}, ...]
                order_items_data.append((order_id, item['id'], item['quantity'], item['price']))
                
            c.executemany('''
                INSERT INTO order_items (order_id, menu_item_id, quantity, item_price)
                VALUES (?, ?, ?, ?)
            ''', order_items_data)
            
            conn.commit()
            return True
        except Exception as e:
            logger.exception("Ошибка при создании заказа")
            return False
        finally:
            conn.close()

    @staticmethod
    def check_and_update_order_status(user_id=None):
        """Автоматически обновляет статус заказа на 'served' (выдан) если ready_at прошло."""
        conn = get_db_connection()
        try:
            c = conn.cursor()
            
            # Находим заказы, готовые к выдаче, и еще не 'served' или 'cancelled'
            now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            
            params = [now]
            where_clause = "status IN ('pending', 'in_progress') AND ready_at <= ?"
            
            if user_id is not None:
                where_clause += " AND user_id = ?"
                params.append(user_id)

            c.execute(f'''
                UPDATE food_orders
                SET status = 'served'
                WHERE {where_clause}
            ''', tuple(params))
            
            if c.rowcount > 0:
                conn.commit()
            
            return True
        except Exception as e:
            logger.exception("Ошибка при автоматическом обновлении статуса заказа")
            return False
        finally:
            conn.close()

    @staticmethod
    def get_user_orders(user_id):
        """Получает полную историю заказов пользователя, включая детали товаров."""
        Order.check_and_update_order_status(user_id) # Сначала обновляем статусы
        
        conn = get_db_connection()
        try:
            c = conn.cursor()
            
            # Получаем все заказы и связанные с ними бронирования
            c.execute('''
                SELECT 
                    fo.id, fo.total_price, fo.order_type, fo.status, fo.created_at, fo.ready_at,
                    tb.table_type, tb.booking_date, tb.booking_time
                FROM food_orders fo
                LEFT JOIN table_bookings tb ON fo.table_booking_id = tb.id
                WHERE fo.user_id = ?
                ORDER BY fo.created_at DESC
            ''', (user_id,))
            
            orders = c.fetchall()
            if not orders: return []
            
            order_ids = [order[0] for order in orders]
            placeholders = ','.join('?' * len(order_ids))

            # Получаем все товары для найденных заказов
            c.execute(f'''
                SELECT 
                    oi.order_id, oi.quantity, oi.item_price, 
                    mi.name, mi.id AS menu_item_id, mi.category
                FROM order_items oi
                JOIN menu_items mi ON oi.menu_item_id = mi.id
                WHERE oi.order_id IN ({placeholders})
            ''', tuple(order_ids))
            
            order_items_raw = c.fetchall()
            
            items_by_order = {}
            for row in order_items_raw:
                order_id = row[0]
                item_details = {
                    'quantity': row[1],
                    'price': row[2],
                    'name': row[3],
                    'id': row[4],
                    'category': row[5]
                }
                if order_id not in items_by_order: items_by_order[order_id] = []
                items_by_order[order_id].append(item_details)

            final_orders = []
            for order in orders:
                order_id = order[0]
                final_orders.append({
                    'id': order_id,
                    'total_price': order[1],
                    'order_type': order[2],
                    'status': order[3],
                    'created_at': order[4],
                    'ready_at': order[5],
                    'table_type': order[6],
                    'booking_date': order[7],
                    'booking_time': order[8],
                    'items': items_by_order.get(order_id, [])
                })
            
            return final_orders
        except Exception as e:
            logger.exception("Ошибка при получении заказов пользователя %s", user_id)
            return []
        finally:
            conn.close()

    @staticmethod
    def get_all_orders():
        """(АДМИН) Получает ВСЕ заказы из базы данных с деталями товаров и пользователя."""
        Order.check_and_update_order_status() 
        
        conn = get_db_connection()
        try:
            c = conn.cursor()
            
            c.execute('''
                SELECT 
                    fo.id, fo.user_id, u.username, fo.total_price, fo.order_type, fo.status, fo.created_at, fo.ready_at,
                    tb.table_type, tb.booking_date, tb.booking_time
                FROM food_orders fo
                JOIN users u ON fo.user_id = u.id
                LEFT JOIN table_bookings tb ON fo.table_booking_id = tb.id
                ORDER BY fo.created_at DESC
                LIMIT 100
            ''')
            
            orders = c.fetchall()
            if not orders: return []
            
            order_ids = [order[0] for order in orders]
            placeholders = ','.join('?' * len(order_ids))

            c.execute(f'''
                SELECT 
                    oi.order_id, oi.quantity, oi.item_price, 
                    mi.name, mi.id AS menu_item_id
                FROM order_items oi
                JOIN menu_items mi ON oi.menu_item_id = mi.id
                WHERE oi.order_id IN ({placeholders})
            ''', tuple(order_ids))
            
            order_items_raw = c.fetchall()
            
            items_by_order = {}
            for row in order_items_raw:
                order_id = row[0]
                item_details = {'quantity': row[1], 'price': row[2], 'name': row[3], 'id': row[4]}
                if order_id not in items_by_order: items_by_order[order_id] = []
                items_by_order[order_id].append(item_details)

            final_orders = []
            for order in orders:
                order_id = order[0]
                final_orders.append({
                    'id': order_id,
                    'user_id': order[1],
                    'username': order[2],
                    'total_price': order[3],
                    'order_type': order[4],
                    'status': order[5],
                    'created_at': order[6],
                    'ready_at': order[7],
                    'table_type': order[8],
                    'booking_date': order[9],
                    'booking_time': order[10],
                    'items': items_by_order.get(order_id, [])
                })
            
            return final_orders
        except Exception as e:
            logger.exception("Ошибка при получении всех заказов")
            return []
        finally:
            conn.close()

    @staticmethod
    def update_order_status(order_id, status):
        """(АДМИН) Обновляет статус конкретного заказа."""
        conn = get_db_connection()
        try:
            c = conn.cursor()
            c.execute('UPDATE food_orders SET status = ? WHERE id = ?', (status, order_id))
            conn.commit()
            return c.rowcount > 0
        except Exception as e:
            logger.exception("Ошибка при обновлении статуса заказа %s", order_id)
            return False
        finally:
            conn.close()
            
    # --- ЛОГИКА БРОНИРОВАНИЯ ---
    
    @staticmethod
    def cancel_booking(booking_id, user_id):
        """Отменяет бронирование по ID, если оно еще не прошло."""
        conn = get_db_connection()
        try:
            c = conn.cursor()
            
            # Проверяем, что бронь принадлежит пользователю, подтверждена
            c.execute('''
                SELECT booking_date, booking_time 
                FROM table_bookings 
                WHERE id = ? AND user_id = ? AND status = 'confirmed' 
            ''', (booking_id, user_id))
            
            booking_to_cancel = c.fetchone()
            
            if not booking_to_cancel:
                return False, "Бронирование не найдено, не принадлежит вам, или уже отменено."

            booking_date_str, booking_time_str = booking_to_cancel
            
            # Создаем DATETIME объект из даты и времени бронирования
            booking_datetime = datetime.strptime(f"{booking_date_str} {booking_time_str}", '%Y-%m-%d %H:%M')
            now = datetime.now()
            
            # Проверка, что бронь строго в будущем (даем 5 минут толерантности, чтобы избежать ошибок округления)
            if booking_datetime <= now - timedelta(minutes=5):
                return False, "Нельзя отменить бронирование, которое уже началось или прошло."
            
            # Отменяем бронь
            c.execute('UPDATE table_bookings SET status = ? WHERE id = ?', ('cancelled', booking_id))
            conn.commit()
            return True, "Бронирование успешно отменено."
        except Exception as e:
            logger.exception("Ошибка при отмене бронирования %s", booking_id)
            return False, "Ошибка при отмене бронирования."
        finally:
            conn.close()

    @staticmethod
    def get_active_booking(user_id):
        """Получить активное бронирование пользователя на сегодня или в будущем."""
        conn = get_db_connection()
        try:
            c = conn.cursor()
            now = datetime.now()
            
            c.execute('''
                SELECT id, booking_date, booking_time, guests, table_type
                FROM table_bookings 
                WHERE user_id = ? AND status = 'confirmed' 
                AND datetime(booking_date || ' ' || booking_time) >= datetime(?)
                ORDER BY datetime(booking_date || ' ' || booking_time) ASC
                LIMIT 1
            ''', (user_id, now.strftime('%Y-%m-%d %H:%M:%S')))
            
            result = c.fetchone()
            if result:
                return {
                    'id': result[0],
                    'booking_date': result[1],
                    'booking_time': result[2],
                    'guests': result[3],
                    'table_type': result[4]
                }
            return None
        except Exception as e:
            logger.exception("Ошибка при получении активного бронирования пользователя %s", user_id)
            return None
        finally:
            conn.close()

    @staticmethod
    def get_user_bookings(user_id):
        """Получает все бронирования пользователя, включая прошедшие и отмененные."""
        conn = get_db_connection()
        try:
            c = conn.cursor()
            c.execute('''
                SELECT id, booking_date, booking_time, guests, table_type, status, created_at
                FROM table_bookings 
                WHERE user_id = ? 
                ORDER BY booking_date DESC, booking_time DESC
            ''', (user_id,))
            
            bookings = []
            for row in c.fetchall():
                bookings.append({
                    'id': row[0],
                    'booking_date': row[1],
                    'booking_time': row[2],
                    'guests': row[3],
                    'table_type': row[4],
                    'status': row[5],
                    'created_at': row[6]
                })
            
            return bookings
        except Exception as e:
            logger.exception("Ошибка при получении бронирований пользователя %s", user_id)
            return []
        finally:
            conn.close()

    @staticmethod
    def get_all_bookings():
        """(АДМИН) Получает все бронирования из базы данных."""
        conn = get_db_connection()
        try:
            c = conn.cursor()
            c.execute('''
                SELECT tb.id, tb.user_id, u.username, tb.booking_date, tb.booking_time, 
                       tb.guests, tb.table_type, tb.status, tb.created_at
                FROM table_bookings tb
                JOIN users u ON tb.user_id = u.id
                ORDER BY tb.booking_date DESC, tb.booking_time DESC
            ''')
            
            bookings = []
            for row in c.fetchall():
                bookings.append({
                    'id': row[0],
                    'user_id': row[1],
                    'username': row[2],
                    'booking_date': row[3],
                    'booking_time': row[4],
                    'guests': row[5],
                    'table_type': row[6],
                    'status': row[7],
                    'created_at': row[8]
                })
            
            return bookings
        except Exception as e:
            logger.exception("Ошибка при получении всех бронирований")
            return []
        finally:
            conn.close()

    @staticmethod
    def check_table_availability(date, time_str, table_type, booking_duration_hours=4.5):
        """
        Проверяет доступность столика с учетом:
        - Бронирований (занимают столик на booking_duration_hours)
        - Заказов кофе без брони (dine_in, занимают столик на booking_duration_hours)
        
        Args:
            date: Дата бронирования (строка 'YYYY-MM-DD')
            time_str: Время начала (строка 'HH:MM')
            table_type: Тип столика
            booking_duration_hours: Продолжительность бронирования в часах (по умолчанию 4.5 = среднее между 3-6)
        
        Returns:
            tuple: (is_available, reason) где reason - причина недоступности или None
        """
        conn = get_db_connection()
        try:
            c = conn.cursor()
            
            # Преобразуем дату и время в datetime
            booking_start = datetime.strptime(f"{date} {time_str}", '%Y-%m-%d %H:%M')
            booking_end = booking_start + timedelta(hours=booking_duration_hours)
            
            # 1. Проверяем пересечения с существующими бронированиями
            c.execute('''
                SELECT id, booking_date, booking_time 
                FROM table_bookings 
                WHERE booking_date = ? AND table_type = ? AND status = 'confirmed'
            ''', (date, table_type))
            
            existing_bookings = c.fetchall()
            for booking in existing_bookings:
                booking_id, booking_date_str, booking_time_str = booking
                existing_start = datetime.strptime(f"{booking_date_str} {booking_time_str}", '%Y-%m-%d %H:%M')
                existing_end = existing_start + timedelta(hours=booking_duration_hours)
                
                # Проверяем пересечение временных интервалов
                if not (booking_end <= existing_start or booking_start >= existing_end):
                    return False, f"Столик уже забронирован на это время"
            
            # 2. Проверяем пересечения с заказами кофе без брони (dine_in)
            # Заказы кофе занимают столик с момента создания заказа (created_at) на booking_duration_hours
            # Для заказов кофе без брони мы не знаем конкретный тип столика, поэтому проверяем все
            # Это консервативный подход - считаем, что любой заказ кофе может занять любой столик
            c.execute('''
                SELECT fo.id, fo.created_at
                FROM food_orders fo
                WHERE fo.order_type = 'dine_in' 
                AND fo.table_booking_id IS NULL
                AND fo.status NOT IN ('cancelled', 'served')
                AND date(fo.created_at) = date(?)
            ''', (date,))
            
            dine_in_orders = c.fetchall()
            for order in dine_in_orders:
                order_id, created_at_str = order
                
                # Время начала занятия столика = created_at (когда заказ был сделан)
                # Парсим created_at (может быть в формате 'YYYY-MM-DD HH:MM:SS' или 'YYYY-MM-DD HH:MM:SS.ssssss')
                try:
                    if '.' in created_at_str:
                        order_start = datetime.strptime(created_at_str.split('.')[0], '%Y-%m-%d %H:%M:%S')
                    else:
                        order_start = datetime.strptime(created_at_str, '%Y-%m-%d %H:%M:%S')
                except ValueError:
                    # Пробуем другой формат
                    order_start = datetime.strptime(created_at_str[:19], '%Y-%m-%d %H:%M:%S')
                
                order_end = order_start + timedelta(hours=booking_duration_hours)
                
                # Проверяем пересечение временных интервалов
                # Учитываем, что заказ кофе может быть сделан в любое время дня
                if not (booking_end <= order_start or booking_start >= order_end):
                    return False, f"Столик занят заказом кофе на это время"
            
            return True, None
            
        except Exception as e:
            logger.exception("Ошибка при проверке доступности столика")
            return False, "Ошибка при проверке доступности"
        finally:
            conn.close()
    
    @staticmethod
    def create_table_booking(user_id, date, time, guests, table_type, duration_hours=4.5):
        """
        Создает бронирование столика.
        
        Returns:
            tuple: (booking_id, error_message) где booking_id - ID бронирования или None, 
                   error_message - сообщение об ошибке или None
        """
        conn = get_db_connection()
        try:
            c = conn.cursor()
            
            # Проверка доступности столика с учетом продолжительности и заказов кофе
            is_available, reason = Order.check_table_availability(date, time, table_type, duration_hours)
            if not is_available:
                logger.warning(f"Столик недоступен: {reason}")
                return None, reason or "Столик недоступен на это время"
            
            c.execute('''
                INSERT INTO table_bookings (user_id, booking_date, booking_time, guests, table_type, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (user_id, date, time, guests, table_type, 'confirmed', datetime.now()))
            
            booking_id = c.lastrowid
            conn.commit()
            return booking_id, None
            
        except Exception as e:
            logger.exception("Ошибка при создании бронирования")
            return None, "Ошибка при создании бронирования"
        finally:
            conn.close()

    @staticmethod
    def can_book_for_today(time_str):
        """Проверяем, можно ли бронировать на сегодня в указанное время (минимум через 1 час)."""
        try:
            booking_time_obj = datetime.strptime(time_str, '%H:%M').time()
            current_time = datetime.now()
            
            one_hour_later = current_time + timedelta(hours=1)
            one_hour_later_time = one_hour_later.time()
            
            if booking_time_obj > one_hour_later_time:
                return True, None
            else:
                return False, f"Бронирование на сегодня возможно только на время позже {one_hour_later.strftime('%H:%M')}"
                
        except ValueError:
            return False, "Неверный формат времени"
