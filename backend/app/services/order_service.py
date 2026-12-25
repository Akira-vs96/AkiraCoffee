"""
Сервис для работы с заказами, бронированиями и платежами.
Содержит всю бизнес-логику, связанную с заказами.
"""
import logging
import random
from datetime import datetime, timedelta

from app.models.order import Order
from app.models.menu_item import MenuItem
from app.utils.translations import get_message

logger = logging.getLogger(__name__)


class OrderService:
    """Сервис для бизнес-логики заказов и бронирований"""
    
    @staticmethod
    def get_menu_items(lang='kk'):
        """Получает все товары меню"""
        return Order.get_all_menu_items(lang)
    
    @staticmethod
    def validate_payment_data(data):
        """
        Валидирует данные платежа.
        
        Returns:
            tuple: (is_valid, error_message)
        """
        card_number = data.get('cardNumber', '').replace(' ', '')
        card_name = data.get('cardName', '')
        expiry_month = data.get('expiryMonth', '')
        expiry_year = data.get('expiryYear', '')
        cvv = data.get('cvv', '')
        amount = data.get('amount', 0)
        
        # Валидация номера карты
        if not card_number or len(card_number) != 16 or not card_number.isdigit():
            return False, 'payment_card_invalid'
        
        # Валидация имени на карте
        if not card_name or len(card_name) < 3:
            return False, 'payment_card_name_invalid'
        
        # Валидация месяца
        if not expiry_month or len(expiry_month) != 2:
            return False, 'payment_expiry_invalid'
        
        # Валидация года
        if not expiry_year or len(expiry_year) != 2:
            return False, 'payment_expiry_invalid'
        
        # Валидация CVV
        if not cvv or len(cvv) != 3 or not cvv.isdigit():
            return False, 'payment_cvv_invalid'
        
        # Валидация суммы
        if not amount or amount <= 0:
            return False, 'payment_amount_invalid'
        
        # Проверка срока действия карты
        current_year = datetime.now().year % 100
        current_month = datetime.now().month
        try:
            expiry_year_num = int(expiry_year)
            expiry_month_num = int(expiry_month)
            
            if expiry_month_num < 1 or expiry_month_num > 12:
                return False, 'payment_expiry_invalid'
            
            if expiry_year_num < current_year or (expiry_year_num == current_year and expiry_month_num < current_month):
                return False, 'payment_card_expired'
        except (ValueError, TypeError):
            return False, 'payment_expiry_invalid'
        
        return True, None
    
    @staticmethod
    def process_payment(data):
        """
        Обрабатывает платеж.
        
        Returns:
            tuple: (success, result_dict) где result_dict содержит либо данные успеха, либо ошибку
        """
        card_number = data.get('cardNumber', '').replace(' ', '')
        amount = data.get('amount', 0)
        
        # Имитация отклонения карт, заканчивающихся на 0000
        if card_number.endswith('0000'):
            logger.warning(f"Payment rejected for card ending in 0000 (simulated failure)")
            return False, {'error_key': 'payment_declined'}
        
        # Имитация успешного платежа
        transaction_id = f"TXN{datetime.now().strftime('%Y%m%d%H%M%S')}{random.randint(1000, 9999)}"
        
        logger.info(f"Payment processed successfully: transaction_id={transaction_id}, amount={amount}")
        
        return True, {
            'transaction_id': transaction_id,
            'amount': amount
        }
    
    @staticmethod
    def validate_and_prepare_order_items(data, lang='kk'):
        """
        Валидирует и подготавливает данные заказа из запроса.
        
        Returns:
            tuple: (success, result) где result - это либо validated_items и total_price, либо error_key
        """
        menu_item_id = data.get('menuItemId')
        quantity = data.get('quantity', 1)
        
        items_raw = data.get('items', [])
        total_price = data.get('total_price', 0)
        
        # Если передан menuItemId, создаем заказ с одним товаром
        if menu_item_id:
            if isinstance(quantity, bool):
                return False, 'invalid_cart_format'
            try:
                qty = int(quantity)
            except (TypeError, ValueError):
                return False, 'invalid_cart_format'
            if qty < 1 or qty > 100:
                return False, 'invalid_cart_format'
            menu_item = MenuItem.get_by_id(menu_item_id, lang)
            if not menu_item:
                return False, 'item_not_found'
            
            item_price = float(menu_item['price'])
            total_price = item_price * qty
            validated_items = [{'id': int(menu_item_id), 'price': item_price, 'quantity': qty}]
            return True, (validated_items, total_price)
        
        # Старый формат с массивом items
        elif items_raw:
            if not isinstance(items_raw, list):
                return False, 'invalid_cart_format'
            validated_items = []
            for item in items_raw:
                try:
                    raw_qty = item.get('quantity', 1)
                    if isinstance(raw_qty, bool):
                        return False, 'invalid_cart_format'
                    item_id = int(item['id'])
                    qty = int(raw_qty)
                    if qty < 1 or qty > 100:
                        return False, 'invalid_cart_format'
                    validated_items.append({'id': item_id, 'quantity': qty})
                except (TypeError, ValueError, KeyError, AttributeError):
                    return False, 'invalid_cart_format'
            
            if not validated_items:
                return False, 'select_items'
            
            # Preview total only; Order.create_food_order always recomputes from DB prices.
            total_price = 0.0
            return True, (validated_items, total_price)
        else:
            return False, 'select_items'
    
    @staticmethod
    def create_food_order(user_id, validated_items, total_price, table_booking_id=None, order_type='dine_in'):
        """Создает заказ еды через модель"""
        return Order.create_food_order(user_id, validated_items, total_price, table_booking_id, order_type)
    
    @staticmethod
    def get_order_success_message(order_type, table_booking_id, lang='kk'):
        """Получает сообщение об успешном создании заказа в зависимости от типа"""
        if order_type == 'takeaway':
            return get_message('order_created_takeaway', lang)
        elif table_booking_id:
            return get_message('order_created_table', lang)
        else:
            return get_message('order_created_hall', lang)
    
    @staticmethod
    def validate_booking_data(data):
        """
        Валидирует данные бронирования столика.
        
        Returns:
            tuple: (is_valid, error_key_or_None, validated_data_or_None)
        """
        date = data.get('date')
        time_str = data.get('time')
        guests = data.get('guests', 1)
        table_type = data.get('table_type', 'standard')
        duration_hours = data.get('duration_hours', 4.5)  # По умолчанию 4.5 часа (среднее между 3-6)
        
        # Преобразуем guests в int если это строка
        try:
            guests = int(guests) if guests else 1
        except (ValueError, TypeError):
            guests = 1
        
        # Валидация продолжительности бронирования (3-6 часов)
        try:
            duration_hours = float(duration_hours) if duration_hours else 4.5
            if duration_hours < 3 or duration_hours > 6:
                duration_hours = 4.5  # Используем значение по умолчанию если вне диапазона
        except (ValueError, TypeError):
            duration_hours = 4.5
        
        if not date or not time_str:
            return False, 'fill_date_time', None
        
        # Валидация даты
        try:
            booking_date = datetime.strptime(date, '%Y-%m-%d').date()
            today = datetime.now().date()
            max_date = today + timedelta(days=8)
            
            if booking_date < today:
                return False, 'past_date_error', None
            
            if booking_date > max_date:
                return False, 'future_date_error', None
            
            # Проверка возможности бронирования на сегодня
            if booking_date == today:
                can_book, time_message = Order.can_book_for_today(time_str)
                if not can_book:
                    # time_message уже переведено в can_book_for_today
                    return False, time_message, None
        except ValueError:
            return False, 'invalid_date_format', None
        
        # Валидация времени
        try:
            booking_time = datetime.strptime(time_str, '%H:%M').time()
            if booking_time < datetime.strptime('08:00', '%H:%M').time() or \
               booking_time > datetime.strptime('22:00', '%H:%M').time():
                return False, 'time_error', None
        except ValueError:
            return False, 'invalid_time_format', None
        
        # Валидация количества гостей
        if not isinstance(guests, int) or guests < 1 or guests > 12:
            return False, 'guests_error', None
        
        return True, None, {
            'date': date,
            'time': time_str,
            'guests': guests,
            'table_type': table_type,
            'duration_hours': duration_hours
        }
    
    @staticmethod
    def create_table_booking(user_id, date, time_str, guests, table_type, duration_hours=4.5):
        """
        Создает бронирование столика через модель.
        
        Returns:
            tuple: (booking_id, error_message) где booking_id - ID бронирования или None,
                   error_message - сообщение об ошибке или None
        """
        return Order.create_table_booking(user_id, date, time_str, guests, table_type, duration_hours)

    @staticmethod
    def get_occupied_table_types(date, time_str, duration_hours=4.5):
        return Order.get_occupied_table_types(date, time_str, duration_hours)
    
    @staticmethod
    def get_user_orders(user_id):
        """Получает заказы пользователя"""
        return Order.get_user_orders(user_id)
    
    @staticmethod
    def get_user_bookings(user_id):
        """Получает бронирования пользователя"""
        return Order.get_user_bookings(user_id)
    
    @staticmethod
    def get_active_booking(user_id):
        """Получает активное бронирование пользователя"""
        return Order.get_active_booking(user_id)
    
    @staticmethod
    def cancel_order(order_id, user_id=None, is_admin=False):
        """Отменяет заказ с проверкой владельца (или администратора)"""
        return Order.cancel_order(order_id, user_id=user_id, is_admin=is_admin)
    
    @staticmethod
    def cancel_booking(booking_id, user_id):
        """Отменяет бронирование"""
        return Order.cancel_booking(booking_id, user_id)
    
    @staticmethod
    def get_all_orders():
        """Получает все заказы (для админа)"""
        return Order.get_all_orders()
    
    @staticmethod
    def update_order_status(order_id, status):
        """Обновляет статус заказа"""
        return Order.update_order_status(order_id, status)
    
    @staticmethod
    def get_all_bookings():
        """Получает все бронирования (для админа)"""
        return Order.get_all_bookings()
    
    @staticmethod
    def get_admin_stats(lang='kk'):
        """Получает статистику для админ-панели одним агрегирующим SQL-запросом"""
        from app.utils.database import get_db_connection
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute('''
                SELECT
                    (SELECT COUNT(*) FROM orders) AS orders,
                    (SELECT COUNT(*) FROM bookings) AS bookings,
                    (SELECT COUNT(*) FROM comments WHERE status_code = 'approved') AS comments,
                    (SELECT COUNT(*) FROM menu_items WHERE available = TRUE) AS menu
            ''')
            row = cursor.fetchone() or {}
            return {
                'orders': int(row.get('orders', 0)),
                'bookings': int(row.get('bookings', 0)),
                'comments': int(row.get('comments', 0)),
                'menu': int(row.get('menu', 0)),
            }
        finally:
            conn.close()
    
    # --- МЕТОДЫ ДЛЯ РАБОТЫ С МЕНЮ (CRUD) ---
    
    @staticmethod
    def validate_menu_item_data(data, lang='kk'):
        """
        Валидирует данные позиции меню.
        
        Returns:
            tuple: (is_valid, error_key_or_None, validated_data_or_None)
        """
        name = data.get('name')
        price = data.get('price')
        
        if not name or not price:
            return False, 'name_price_required', None
        
        try:
            price = float(price)
            if price <= 0:
                return False, 'price_invalid', None
        except (ValueError, TypeError):
            return False, 'price_invalid', None
        
        return True, None, {
            'name': name,
            'price': price,
            'description': data.get('description', ''),
            'category': data.get('category', 'drinks'),
            'name_kk': data.get('name_kk'),
            'name_ru': data.get('name_ru'),
            'description_kk': data.get('description_kk'),
            'description_ru': data.get('description_ru')
        }
    
    @staticmethod
    def create_menu_item(name, price, description, category, name_kk=None, name_ru=None, 
                        description_kk=None, description_ru=None, lang='kk'):
        """Создает новую позицию меню"""
        new_item = MenuItem.create(name, price, description, category, name_kk, name_ru, 
                                  description_kk, description_ru)
        if new_item:
            return MenuItem.get_by_id(new_item['id'], lang)
        return None
    
    @staticmethod
    def update_menu_item(item_id, name=None, price=None, description=None, category=None,
                        name_kk=None, name_ru=None, description_kk=None, description_ru=None, lang='kk'):
        """Обновляет позицию меню"""
        updated_item = MenuItem.update(
            item_id,
            name=name,
            price=price,
            description=description,
            category=category,
            name_kk=name_kk,
            name_ru=name_ru,
            description_kk=description_kk,
            description_ru=description_ru
        )
        if updated_item:
            return MenuItem.get_by_id(item_id, lang)
        return None
    
    @staticmethod
    def delete_menu_item(item_id):
        """Удаляет позицию меню"""
        return MenuItem.delete(item_id)

