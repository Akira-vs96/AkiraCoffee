from flask import Blueprint, jsonify, session

from app.utils.database import get_db_connection

notifications_bp = Blueprint('notifications', __name__)


@notifications_bp.get('/notifications')
def get_notifications():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            '''SELECT id, type, title, body, read_at, created_at
               FROM notifications WHERE user_id = %s ORDER BY created_at DESC LIMIT 100''',
            (session['user_id'],),
        )
        items = [dict(row) for row in cursor.fetchall()]
        return jsonify({'success': True, 'items': items, 'unread': sum(1 for item in items if item['read_at'] is None)})
    finally:
        connection.close()


@notifications_bp.post('/notifications/<int:notification_id>/read')
def mark_notification_read(notification_id):
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'}), 401
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            'UPDATE notifications SET read_at = NOW() WHERE id = %s AND user_id = %s',
            (notification_id, session['user_id']),
        )
        connection.commit()
        return jsonify({'success': cursor.rowcount > 0})
    except Exception:
        connection.rollback()
        return jsonify({'success': False, 'message': 'Не удалось обновить уведомление'}), 500
    finally:
        connection.close()
