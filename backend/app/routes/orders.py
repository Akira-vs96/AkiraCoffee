import logging
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify, session

from app.models.order import Order

orders_bp = Blueprint('orders', __name__)

logger = logging.getLogger(__name__)

# --- МАРШРУТЫ ПОЛЬЗОВАТЕЛЯ ---

@orders_bp.route('/menu', methods=['GET'])
def get_menu():
    """Возвращает все товары из таблицы menu_items."""
    try:
        menu_items = Order.get_all_menu_items()
        return jsonify({'success': True, 'items': menu_items, 'menu': menu_items})
    except Exception:
        logger.exception("Error in get_menu")
        return jsonify({'success': False, 'message': 'Ошибка при получении меню'}), 500

@orders_bp.route('/food/order', methods=['POST'])
def create_food_order():
    """Создает заказ в food_orders и order_items."""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    
    data = request.get_json(silent=True) or {}
    user_id = session['user_id']
    
    # Поддержка двух форматов: новый формат { menuItemId, quantity } и старый { items, total_price }
    menu_item_id = data.get('menuItemId')
    quantity = data.get('quantity', 1)
    
    items_raw = data.get('items', [])
    total_price = data.get('total_price', 0)
    table_booking_id = data.get('table_booking_id')
    order_type = data.get('order_type', 'dine_in')
    
    # Если передан menuItemId, создаем заказ с одним товаром
    if menu_item_id:
        from app.models.menu_item import MenuItem
        menu_item = MenuItem.get_by_id(menu_item_id)
        if not menu_item:
            return jsonify({'success': False, 'message': 'Товар не найден'}), 404
        
        item_price = float(menu_item['price'])
        total_price = item_price * quantity
        validated_items = [{'id': menu_item_id, 'price': item_price, 'quantity': quantity}]
    elif items_raw:
        # Старый формат с массивом items
        validated_items = []
        for item in items_raw:
            try:
                item_id = int(item['id'])
                item_price = float(item['price'])
                qty = int(item.get('quantity', 1)) 
                if qty <= 0: continue
                validated_items.append({'id': item_id, 'price': item_price, 'quantity': qty})
            except (TypeError, ValueError, KeyError):
                return jsonify({'success': False, 'message': 'Неверный формат данных в корзине'}), 400
        
        # Если total_price не передан, вычисляем его
        if total_price == 0:
            total_price = sum(item['price'] * item['quantity'] for item in validated_items)
    else:
        return jsonify({'success': False, 'message': 'Выберите товары для заказа'}), 400
            
    success = Order.create_food_order(user_id, validated_items, total_price, table_booking_id, order_type)
    
    if success:
        message = 'Заказ успешно создан!'
        if order_type == 'takeaway':
            message += ' Заказ будет приготовлен для самовывоза.'
        elif table_booking_id:
            message += ' Заказ будет готов к вашему столику.'
        else:
            message += ' Заказ будет приготовлен для вас в зале.'
        return jsonify({'success': True, 'message': message}), 201

    return jsonify({'success': False, 'message': 'Ошибка при создании заказа в базе данных'}), 500

@orders_bp.route('/table/book', methods=['POST'])
def book_table():
    """Создает бронирование столика."""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    
    data = request.get_json(silent=True) or {}
    date = data.get('date')
    time = data.get('time')
    guests = data.get('guests', 1)
    table_type = data.get('table_type', 'standard')
    
    # Преобразуем guests в int если это строка
    try:
        guests = int(guests) if guests else 1
    except (ValueError, TypeError):
        guests = 1
    
    if not date or not time:
        return jsonify({'success': False, 'message': 'Заполните дату и время'}), 400
    
    try:
        booking_date = datetime.strptime(date, '%Y-%m-%d').date()
        today = datetime.now().date()
        max_date = today + timedelta(days=8)
        
        if booking_date < today:
            return jsonify({'success': False, 'message': 'Нельзя забронировать столик на прошедшую дату'}), 400
        
        if booking_date > max_date:
            return jsonify({'success': False, 'message': 'Можно забронировать столик максимум на 8 дней вперед'}), 400
            
        if booking_date == today:
            can_book, time_message = Order.can_book_for_today(time)
            if not can_book:
                return jsonify({'success': False, 'message': time_message}), 400
                
    except ValueError:
        return jsonify({'success': False, 'message': 'Неверный формат даты. Используйте ГГГГ-ММ-ДД'}), 400
    
    try:
        booking_time = datetime.strptime(time, '%H:%M').time()
        if booking_time < datetime.strptime('08:00', '%H:%M').time() or booking_time > datetime.strptime('22:00', '%H:%M').time():
            return jsonify({'success': False, 'message': 'Время бронирования должно быть с 08:00 до 22:00'}), 400
    except ValueError:
        return jsonify({'success': False, 'message': 'Неверный формат времени. Используйте ЧЧ:ММ'}), 400
    
    if not isinstance(guests, int) or guests < 1 or guests > 12:
        return jsonify({'success': False, 'message': 'Количество гостей должно быть от 1 до 12'}), 400
    
    booking_id = Order.create_table_booking(session['user_id'], date, time, guests, table_type)
    
    if booking_id:
        return jsonify({
            'success': True, 
            'message': f'Столик успешно забронирован на {date} в {time} для {guests} гостей!',
            'booking_id': booking_id
        }), 201

    return jsonify({'success': False, 'message': 'Ошибка при бронировании столика. Возможно, столик на это время уже занят.'}), 409

@orders_bp.route('/active-booking', methods=['GET'])
def get_active_booking():
    """Получает активное (будущее или текущее) бронирование пользователя."""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    
    booking = Order.get_active_booking(session['user_id'])
    
    if booking:
        return jsonify({
            'success': True,
            'booking': {
                'id': booking['id'],
                'date': booking['booking_date'],
                'time': booking['booking_time'],
                'guests': booking['guests'],
                'table_type': booking['table_type']
            }
        })
    else:
        return jsonify({'success': True, 'booking': None})

@orders_bp.route('/my-orders', methods=['GET'])
def get_my_orders():
    """Получает все заказы и бронирования пользователя."""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    
    try:
        orders = Order.get_user_orders(session['user_id'])
        bookings = Order.get_user_bookings(session['user_id'])
        
        return jsonify({
            'success': True, 
            'food_orders': orders,
            'orders': orders,
            'table_bookings': bookings,
            'bookings': bookings
        })
    except Exception:
        logger.exception("Ошибка в get_my_orders")
        return jsonify({
            'success': False, 
            'message': 'Ошибка при получении заказов'
        }), 500

@orders_bp.route('/orders/<int:order_id>/cancel', methods=['POST'])
def cancel_order(order_id):
    """Отменяет заказ пользователя."""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    
    success = Order.update_order_status(order_id, 'cancelled')
    
    if success:
        return jsonify({'success': True, 'message': 'Заказ отменен'})
    return jsonify({'success': False, 'message': 'Ошибка при отмене заказа'}), 500

@orders_bp.route('/table/cancel/<int:booking_id>', methods=['POST'])
def cancel_booking(booking_id):
    """Отменяет бронирование пользователя."""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    
    success, message = Order.cancel_booking(booking_id, session['user_id'])
    
    status_code = 200 if success else 400
    return jsonify({'success': success, 'message': message}), status_code

# --- МАРШРУТЫ АДМИНИСТРАТОРА (Akira) ---

@orders_bp.route('/admin/orders', methods=['GET'])
def get_admin_orders():
    """Получает все заказы для админ-панели."""
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'}), 403
        
    try:
        all_orders = Order.get_all_orders()
        
        # Статистика по статусам
        stats = {}
        for order in all_orders:
            stats[order['status']] = stats.get(order['status'], 0) + 1
            
        return jsonify({
            'success': True,
            'items': all_orders,
            'orders': all_orders,
            'stats': stats
        })
    except Exception:
        logger.exception("Ошибка в get_admin_orders")
        return jsonify({'success': False, 'message': 'Ошибка при получении всех заказов'}), 500

@orders_bp.route('/admin/orders/<int:order_id>/status', methods=['POST'])
def update_order_status(order_id):
    """Обновляет статус заказа вручную."""
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'}), 403
    
    data = request.get_json(silent=True) or {}
    new_status = data.get('status')
    
    if new_status not in ['pending', 'in_progress', 'served', 'cancelled']:
        return jsonify({'success': False, 'message': 'Неверный статус'}), 400
        
    success = Order.update_order_status(order_id, new_status)
    
    if success:
        return jsonify({'success': True, 'message': f'Статус заказа #{order_id} обновлен до "{new_status}"'})
    return jsonify({'success': False, 'message': f'Ошибка при обновлении статуса заказа #{order_id}'}), 500

@orders_bp.route('/admin/bookings', methods=['GET'])
def get_admin_bookings():
    """Получает все бронирования для админ-панели."""
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'}), 403
        
    try:
        all_bookings = Order.get_all_bookings()
        return jsonify({
            'success': True,
            'items': all_bookings,
            'bookings': all_bookings
        })
    except Exception:
        logger.exception("Ошибка в get_admin_bookings")
        return jsonify({'success': False, 'message': 'Ошибка при получении бронирований'}), 500

@orders_bp.route('/admin/stats', methods=['GET'])
def get_admin_stats():
    """Получает статистику для админ-панели."""
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'}), 403
        
    try:
        all_orders = Order.get_all_orders()
        all_bookings = Order.get_all_bookings()
        menu_items = Order.get_all_menu_items()
        
        from app.models.comment import Comment
        all_comments = Comment.get_all(limit=1000)
        
        stats = {
            'orders': len(all_orders),
            'bookings': len(all_bookings),
            'comments': len(all_comments),
            'menu': len(menu_items)
        }
        
        return jsonify({
            'success': True,
            'stats': stats
        })
    except Exception:
        logger.exception("Ошибка в get_admin_stats")
        return jsonify({'success': False, 'message': 'Ошибка при получении статистики'}), 500

@orders_bp.route('/admin/menu', methods=['POST'])
def create_menu_item():
    """Создает новую позицию меню."""
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'}), 403
    
    data = request.get_json(silent=True) or {}
    name = data.get('name')
    price = data.get('price')
    description = data.get('description', '')
    category = data.get('category', 'drinks')
    image_url = data.get('imageUrl') or data.get('image_url')
    
    if not name or price is None:
        return jsonify({'success': False, 'message': 'Название и цена обязательны'}), 400
    
    from app.models.menu_item import MenuItem
    new_item = MenuItem.create(name, price, description, category, image_url)
    
    if new_item:
        return jsonify({'success': True, 'item': new_item}), 201
    return jsonify({'success': False, 'message': 'Ошибка при создании позиции меню'}), 500

@orders_bp.route('/admin/menu/<int:item_id>', methods=['PUT'])
def update_menu_item(item_id):
    """Обновляет позицию меню."""
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'}), 403
    
    data = request.get_json(silent=True) or {}
    
    from app.models.menu_item import MenuItem
    updated_item = MenuItem.update(
        item_id,
        name=data.get('name'),
        price=data.get('price'),
        description=data.get('description'),
        category=data.get('category'),
        image_url=data.get('imageUrl') or data.get('image_url')
    )
    
    if updated_item:
        return jsonify({'success': True, 'item': updated_item})
    return jsonify({'success': False, 'message': 'Ошибка при обновлении позиции меню'}), 500

@orders_bp.route('/admin/menu/<int:item_id>', methods=['DELETE'])
def delete_menu_item(item_id):
    """Удаляет позицию меню."""
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'}), 403
    
    from app.models.menu_item import MenuItem
    success = MenuItem.delete(item_id)
    
    if success:
        return jsonify({'success': True, 'message': 'Позиция меню удалена'})
    return jsonify({'success': False, 'message': 'Ошибка при удалении позиции меню'}), 500