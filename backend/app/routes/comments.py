import logging

from flask import Blueprint, request, jsonify, session

from app.models.comment import Comment

comments_bp = Blueprint('comments', __name__)
logger = logging.getLogger(__name__)

# Получить комментарии
@comments_bp.route('/comments', methods=['GET'])
def get_comments():
    try:
        limit = request.args.get('limit', type=int)
        filter_by = request.args.get('filter', 'all')

        # Показываем все комментарии (approved), так как они сразу публикуются
        comments = Comment.get_all(limit, filter_by)
        stats = Comment.get_stats()

        return jsonify({
            'success': True,
            'items': comments,
            'comments': comments,
            'stats': stats
        })
    except Exception:
        logger.exception("Error in get_comments")
        return jsonify({'success': False, 'message': 'Ошибка при получении комментариев'}), 500

# Добавить комментарий
@comments_bp.route('/comments', methods=['POST'])
def add_comment():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Требуется авторизация'})
    
    data = request.get_json(silent=True) or {}
    text = data.get('text', '').strip()
    rating = data.get('rating', 5)
    
    if not text:
        return jsonify({'success': False, 'message': 'Введите текст комментария'}), 400
    
    if len(text) < 10:
        return jsonify({'success': False, 'message': 'Комментарий должен содержать минимум 10 символов'}), 400
    
    if rating < 1 or rating > 5:
        return jsonify({'success': False, 'message': 'Рейтинг должен быть от 1 до 5'}), 400
    
    success = Comment.create(session['user_id'], session['username'], text, rating)
    
    if success:
        return jsonify({'success': True, 'message': 'Комментарий успешно добавлен!'})
    return jsonify({'success': False, 'message': 'Ошибка при добавлении комментария'}), 500

# Админские endpoints
@comments_bp.route('/admin/comments', methods=['GET'])
def get_admin_comments():
    # Проверяем, что пользователь - админ
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'})
    
    try:
        pending_comments = Comment.get_pending()
        all_comments = Comment.get_all(limit=50)
        stats = Comment.get_stats()
        
        return jsonify({
            'success': True,
            'items': all_comments,
            'pending_comments': pending_comments,
            'all_comments': all_comments,
            'stats': stats
        })
    except Exception:
        logger.exception("Error in get_admin_comments")
        return jsonify({'success': False, 'message': 'Ошибка при получении комментариев'}), 500

@comments_bp.route('/admin/comments/<int:comment_id>/approve', methods=['POST'])
def approve_comment(comment_id):
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'})
    
    success = Comment.update_status(comment_id, 'approved')
    
    if success:
        return jsonify({'success': True, 'message': 'Комментарий одобрен'})
    return jsonify({'success': False, 'message': 'Ошибка при одобрении комментария'}), 500

@comments_bp.route('/admin/comments/<int:comment_id>/reject', methods=['POST'])
def reject_comment(comment_id):
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'})
    
    success = Comment.update_status(comment_id, 'rejected')
    
    if success:
        return jsonify({'success': True, 'message': 'Комментарий отклонен'})
    return jsonify({'success': False, 'message': 'Ошибка при отклонении комментария'}), 500

@comments_bp.route('/admin/comments/<int:comment_id>', methods=['DELETE'])
def delete_comment(comment_id):
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': 'Доступ запрещен'})
    
    success = Comment.delete(comment_id)
    
    if success:
        return jsonify({'success': True, 'message': 'Комментарий удален'})
    return jsonify({'success': False, 'message': 'Ошибка при удалении комментария'}), 500