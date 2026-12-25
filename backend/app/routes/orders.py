import logging

from flask import Blueprint, request, jsonify, session

from app.services.order_service import OrderService
from app.utils.language import get_language_from_request
from app.utils.translations import get_message

orders_bp = Blueprint('orders', __name__)

logger = logging.getLogger(__name__)

# --- МАРШРУТЫ ПОЛЬЗОВАТЕЛЯ ---

@orders_bp.route('/menu', methods=['GET'])
def get_menu():
    """Возвращает все товары из таблицы menu_items."""
    try:
        lang = get_language_from_request(request)
        logger.info("Getting menu items for language: %s", lang)
        menu_items = OrderService.get_menu_items(lang)
        logger.info("Found %d menu items", len(menu_items))
        if not menu_items:
            logger.warning("Menu items list is empty!")
        return jsonify({'success': True, 'items': menu_items, 'menu': menu_items})
    except Exception as e:
        logger.exception("Error in get_menu: %s", e)
        lang = get_language_from_request(request)
        return jsonify({'success': False, 'message': get_message('menu_error', lang)}), 500

@orders_bp.route('/payment/process', methods=['POST'])
def process_payment():
    """Имитация обработки платежа банковской картой."""
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)}), 401
    
    data = request.get_json(silent=True) or {}
    
    # Валидация данных платежа через сервис
    is_valid, error_key = OrderService.validate_payment_data(data)
    if not is_valid:
        return jsonify({'success': False, 'message': get_message(error_key, lang)}), 400
    
    # Обработка платежа через сервис
    success, result = OrderService.process_payment(data)
    
    if not success:
        error_key = result.get('error_key', 'payment_error')
        return jsonify({'success': False, 'message': get_message(error_key, lang)}), 400
    
    logger.info(f"Payment processed successfully: transaction_id={result['transaction_id']}, amount={result['amount']}, user_id={session['user_id']}")
    
    return jsonify({
        'success': True,
        'message': get_message('payment_success', lang),
        'transaction_id': result['transaction_id'],
        'amount': result['amount']
    }), 200

@orders_bp.route('/food/order', methods=['POST'])
def create_food_order():
    """Создает заказ в food_orders и order_items."""
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)}), 401
    
    data = request.get_json(silent=True) or {}
    user_id = session['user_id']
    
    # Валидация и подготовка данных заказа через сервис
    is_valid, result = OrderService.validate_and_prepare_order_items(data, lang)
    if not is_valid:
        return jsonify({'success': False, 'message': get_message(result, lang)}), 400
    
    validated_items, total_price = result
    table_booking_id = data.get('table_booking_id')
    order_type = data.get('order_type', 'dine_in')
    
    # Создание заказа через сервис
    success = OrderService.create_food_order(user_id, validated_items, total_price, table_booking_id, order_type)
    
    if success:
        message = OrderService.get_order_success_message(order_type, table_booking_id, lang)
        return jsonify({'success': True, 'message': message}), 201

    return jsonify({'success': False, 'message': get_message('order_error', lang)}), 500

@orders_bp.route('/table/book', methods=['POST'])
def book_table():
    """Создает бронирование столика."""
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)}), 401
    
    data = request.get_json(silent=True) or {}
    
    # Валидация данных бронирования через сервис
    is_valid, error_key, validated_data = OrderService.validate_booking_data(data)
    if not is_valid:
        # error_key может быть как ключом перевода, так и готовым сообщением
        if isinstance(error_key, str) and error_key.startswith('Бронирование'):
            # Готовое сообщение из can_book_for_today
            return jsonify({'success': False, 'message': error_key}), 400
        return jsonify({'success': False, 'message': get_message(error_key, lang)}), 400
    
    # Создание бронирования через сервис
    booking_id, error_message = OrderService.create_table_booking(
        session['user_id'],
        validated_data['date'],
        validated_data['time'],
        validated_data['guests'],
        validated_data['table_type'],
        validated_data.get('duration_hours', 4.5)
    )
    
    if booking_id:
        return jsonify({
            'success': True, 
            'message': get_message('booking_created', lang, date=validated_data['date'], time=validated_data['time'], guests=validated_data['guests']),
            'booking_id': booking_id
        }), 201

    # Возвращаем конкретное сообщение об ошибке или общее
    error_msg = error_message if error_message else get_message('booking_error', lang)
    return jsonify({'success': False, 'message': error_msg}), 409

@orders_bp.route('/table/availability', methods=['GET'])
def table_availability():
    """Возвращает занятые столики для выбранной даты и времени."""
    date = request.args.get('date')
    time_str = request.args.get('time')
    if not date or not time_str:
        return jsonify({'success': True, 'occupied_table_types': []})
    try:
        occupied = OrderService.get_occupied_table_types(date, time_str)
        # Старые брони создавались без конкретного номера стола. В таком случае
        # показываем все столы занятыми, чтобы не обещать место, которого мы
        # достоверно не можем выбрать.
        if 'standard' in occupied:
            occupied = [f'table-{number}' for number in range(1, 11)]
        return jsonify({'success': True, 'occupied_table_types': occupied})
    except ValueError:
        return jsonify({'success': False, 'message': 'Некорректные дата или время'}), 400

@orders_bp.route('/table/layout', methods=['GET'])
def table_layout():
    """Возвращает расположение столов из нормализованной схемы БД."""
    from app.utils.database import get_db_connection
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute('''SELECT rt.code, rt.seats, rt.position_x, rt.position_y, rt.shape,
                                 tz.code AS zone
                          FROM restaurant_tables rt JOIN table_zones tz ON tz.id = rt.zone_id
                          WHERE rt.active = TRUE ORDER BY rt.id''')
        tables = [
            {**dict(row), 'position_x': float(row['position_x']), 'position_y': float(row['position_y'])}
            for row in cursor.fetchall()
        ]
        return jsonify({'success': True, 'tables': tables})
    finally:
        connection.close()

@orders_bp.route('/active-booking', methods=['GET'])
def get_active_booking():
    """Получает активное (будущее или текущее) бронирование пользователя."""
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)}), 401
    
    booking = OrderService.get_active_booking(session['user_id'])
    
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
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)}), 401
    
    try:
        orders = OrderService.get_user_orders(session['user_id'])
        bookings = OrderService.get_user_bookings(session['user_id'])
        
        return jsonify({
            'success': True, 
            'food_orders': orders,
            'orders': orders,
            'table_bookings': bookings,
            'bookings': bookings
        })
    except Exception:
        logger.exception("Ошибка в get_my_orders")
        lang = get_language_from_request(request)
        return jsonify({
            'success': False, 
            'message': get_message('orders_error', lang)
        }), 500

@orders_bp.route('/orders/<int:order_id>/cancel', methods=['POST'])
def cancel_order(order_id):
    """Отменяет заказ пользователя."""
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)}), 401
    
    success = OrderService.cancel_order(
        order_id,
        user_id=session['user_id'],
        is_admin=(session.get('role') == 'ADMIN'),
    )
    
    if success:
        return jsonify({'success': True, 'message': get_message('order_cancelled', lang)})
    return jsonify({'success': False, 'message': get_message('order_cancel_error', lang)}), 404

@orders_bp.route('/table/cancel/<int:booking_id>', methods=['POST'])
def cancel_booking(booking_id):
    """Отменяет бронирование пользователя."""
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)}), 401
    
    success, _ = OrderService.cancel_booking(booking_id, session['user_id'])
    
    if success:
        message = get_message('booking_cancelled', lang)
    else:
        message = get_message('booking_cancel_error', lang)
    
    status_code = 200 if success else 400
    return jsonify({'success': success, 'message': message}), status_code

# --- МАРШРУТЫ АДМИНИСТРАТОРА (Akira) ---

@orders_bp.route('/admin/orders', methods=['GET'])
def get_admin_orders():
    """Получает все заказы для админ-панели."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
        
    try:
        all_orders = OrderService.get_all_orders()
        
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
        lang = get_language_from_request(request)
        return jsonify({'success': False, 'message': get_message('orders_error', lang)}), 500

@orders_bp.route('/admin/orders/<int:order_id>/status', methods=['POST'])
def update_order_status(order_id):
    """Обновляет статус заказа вручную."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    
    data = request.get_json(silent=True) or {}
    new_status = data.get('status')
    
    if new_status not in ['pending', 'in_progress', 'served', 'cancelled']:
        return jsonify({'success': False, 'message': get_message('invalid_status', lang)}), 400
        
    success = OrderService.update_order_status(order_id, new_status)
    
    if success:
        return jsonify({'success': True, 'message': get_message('order_status_updated', lang, id=order_id, status=new_status)})
    return jsonify({'success': False, 'message': get_message('order_error', lang)}), 500

@orders_bp.route('/admin/bookings', methods=['GET'])
def get_admin_bookings():
    """Получает все бронирования для админ-панели."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
        
    try:
        all_bookings = OrderService.get_all_bookings()
        return jsonify({
            'success': True,
            'items': all_bookings,
            'bookings': all_bookings
        })
    except Exception:
        logger.exception("Ошибка в get_admin_bookings")
        lang = get_language_from_request(request)
        return jsonify({'success': False, 'message': get_message('bookings_error', lang)}), 500

@orders_bp.route('/admin/stats', methods=['GET'])
def get_admin_stats():
    """Получает статистику для админ-панели."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
        
    try:
        lang = get_language_from_request(request)
        stats = OrderService.get_admin_stats(lang)
        
        return jsonify({
            'success': True,
            'stats': stats
        })
    except Exception:
        logger.exception("Ошибка в get_admin_stats")
        lang = get_language_from_request(request)
        return jsonify({'success': False, 'message': get_message('stats_error', lang)}), 500

@orders_bp.route('/admin/analytics', methods=['GET'])
def get_admin_analytics():
    """Расширенная аналитика для будущего dashboard."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    from app.utils.database import get_db_connection
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute("SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS revenue, COALESCE(AVG(total_amount), 0) AS average_order FROM orders WHERE status_code <> 'cancelled'")
        orders = dict(cursor.fetchone())
        cursor.execute("SELECT status_code, COUNT(*) AS count FROM orders GROUP BY status_code ORDER BY status_code")
        order_statuses = [dict(row) for row in cursor.fetchall()]
        cursor.execute("SELECT EXTRACT(HOUR FROM starts_at)::int AS hour, COUNT(*) AS count FROM bookings WHERE status_code = 'confirmed' GROUP BY hour ORDER BY hour")
        bookings_by_hour = [dict(row) for row in cursor.fetchall()]
        cursor.execute("SELECT mc.code AS category, COUNT(*) AS count FROM order_items oi JOIN menu_items mi ON mi.id = oi.menu_item_id JOIN menu_categories mc ON mc.id = mi.category_id GROUP BY mc.code ORDER BY count DESC")
        categories = [dict(row) for row in cursor.fetchall()]
        return jsonify({'success': True, 'analytics': {
            'orders': {**orders, 'revenue': float(orders['revenue']), 'average_order': float(orders['average_order'])},
            'order_statuses': order_statuses,
            'bookings_by_hour': bookings_by_hour,
            'categories': categories,
        }})
    finally:
        connection.close()

@orders_bp.route('/admin/menu', methods=['POST'])
def create_menu_item():
    """Создает новую позицию меню."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Валидация данных позиции меню через сервис
    is_valid, error_key, validated_data = OrderService.validate_menu_item_data(data, lang)
    if not is_valid:
        return jsonify({'success': False, 'message': get_message(error_key, lang)}), 400
    
    # Создание позиции меню через сервис
    new_item = OrderService.create_menu_item(
        validated_data['name'],
        validated_data['price'],
        validated_data['description'],
        validated_data['category'],
        validated_data['name_kk'],
        validated_data['name_ru'],
        validated_data['description_kk'],
        validated_data['description_ru'],
        lang
    )
    
    if new_item:
        return jsonify({'success': True, 'item': new_item}), 201
    return jsonify({'success': False, 'message': get_message('menu_item_error', lang)}), 500

@orders_bp.route('/admin/menu/<int:item_id>', methods=['PUT'])
def update_menu_item(item_id):
    """Обновляет позицию меню."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    
    data = request.get_json(silent=True) or {}
    
    # Обновление позиции меню через сервис
    updated_item = OrderService.update_menu_item(
        item_id,
        name=data.get('name'),
        price=data.get('price'),
        description=data.get('description'),
        category=data.get('category'),
        name_kk=data.get('name_kk'),
        name_ru=data.get('name_ru'),
        description_kk=data.get('description_kk'),
        description_ru=data.get('description_ru'),
        lang=lang
    )
    
    if updated_item:
        return jsonify({'success': True, 'item': updated_item})
    return jsonify({'success': False, 'message': get_message('menu_item_update_error', lang)}), 500

@orders_bp.route('/admin/menu/<int:item_id>', methods=['DELETE'])
def delete_menu_item(item_id):
    """Удаляет позицию меню."""
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('role') != 'ADMIN':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    
    # Удаление позиции меню через сервис
    success = OrderService.delete_menu_item(item_id)
    
    if success:
        return jsonify({'success': True, 'message': get_message('menu_item_deleted', lang)})
    return jsonify({'success': False, 'message': get_message('menu_item_delete_error', lang)}), 500
