import logging

from flask import Blueprint, request, jsonify, session

from app.services.comment_service import CommentService
from app.utils.language import get_language_from_request
from app.utils.translations import get_message

comments_bp = Blueprint('comments', __name__)
logger = logging.getLogger(__name__)

# Получить комментарии
@comments_bp.route('/comments', methods=['GET'])
def get_comments():
    try:
        limit = request.args.get('limit', type=int)
        filter_by = request.args.get('filter', 'all')

        # Получаем комментарии через сервис
        comments = CommentService.get_comments(limit, filter_by)
        stats = CommentService.get_comment_stats()

        return jsonify({
            'success': True,
            'items': comments,
            'comments': comments,
            'stats': stats
        })
    except Exception:
        logger.exception("Error in get_comments")
        lang = get_language_from_request(request)
        return jsonify({'success': False, 'message': get_message('comments_error', lang)}), 500

# Добавить комментарий
@comments_bp.route('/comments', methods=['POST'])
def add_comment():
    lang = get_language_from_request(request)
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': get_message('auth_required', lang)})
    
    data = request.get_json(silent=True) or {}
    
    # Валидация данных комментария через сервис
    is_valid, error_key, validated_data = CommentService.validate_comment_data(data, lang)
    if not is_valid:
        return jsonify({'success': False, 'message': get_message(error_key, lang)}), 400
    
    # Создание комментария через сервис
    success = CommentService.create_comment(
        session['user_id'], 
        session['username'], 
        validated_data['text'], 
        validated_data['rating']
    )
    
    if success:
        return jsonify({'success': True, 'message': get_message('comment_added', lang)})
    return jsonify({'success': False, 'message': get_message('comment_error', lang)}), 500

# Админские endpoints
@comments_bp.route('/admin/comments', methods=['GET'])
def get_admin_comments():
    lang = get_language_from_request(request)
    # Проверяем, что пользователь - админ
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    
    try:
        # Получаем комментарии через сервис
        pending_comments = CommentService.get_pending_comments()
        all_comments = CommentService.get_all_comments_for_admin(limit=50)
        stats = CommentService.get_comment_stats()
        
        return jsonify({
            'success': True,
            'items': all_comments,
            'pending_comments': pending_comments,
            'all_comments': all_comments,
            'stats': stats
        })
    except Exception:
        logger.exception("Error in get_admin_comments")
        lang = get_language_from_request(request)
        return jsonify({'success': False, 'message': get_message('comments_error', lang)}), 500

@comments_bp.route('/admin/comments/<int:comment_id>/approve', methods=['POST'])
def approve_comment(comment_id):
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    
    # Одобрение комментария через сервис
    success = CommentService.approve_comment(comment_id)
    
    if success:
        return jsonify({'success': True, 'message': get_message('comment_approved', lang)})
    return jsonify({'success': False, 'message': get_message('comment_error', lang)}), 500

@comments_bp.route('/admin/comments/<int:comment_id>/reject', methods=['POST'])
def reject_comment(comment_id):
    lang = get_language_from_request(request)
    if 'user_id' not in session or session.get('username') != 'Akira':
        return jsonify({'success': False, 'message': get_message('access_denied', lang)}), 403
    
    # Отклонение комментария через сервис
    success = CommentService.reject_comment(comment_id)
    
    if success:
        return jsonify({'success': True, 'message': get_message('comment_rejected', lang)})
    return jsonify({'success': False, 'message': get_message('comment_error', lang)}), 500
