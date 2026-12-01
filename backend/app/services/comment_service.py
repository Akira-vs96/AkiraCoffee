"""
Сервис для работы с комментариями.
Содержит всю бизнес-логику, связанную с комментариями.
"""
import logging

from app.models.comment import Comment
from app.utils.translations import get_message

logger = logging.getLogger(__name__)


class CommentService:
    """Сервис для бизнес-логики комментариев"""
    
    @staticmethod
    def get_comments(limit=None, filter_by='all'):
        """Получает все одобренные комментарии"""
        return Comment.get_all(limit, filter_by)
    
    @staticmethod
    def get_comment_stats():
        """Получает статистику комментариев"""
        return Comment.get_stats()
    
    @staticmethod
    def validate_comment_data(data, lang='kk'):
        """
        Валидирует данные комментария.
        
        Returns:
            tuple: (is_valid, error_key_or_None, validated_data_or_None)
        """
        if not isinstance(data, dict):
            return False, 'comment_text_required', None

        text = data.get('text', '')
        if not isinstance(text, str):
            return False, 'comment_text_required', None
        text = text.strip()
        rating = data.get('rating', 5)
        
        if not text:
            return False, 'comment_text_required', None
        
        if len(text) < 10:
            return False, 'comment_min_length', None
        
        try:
            rating = int(rating)
            if rating < 1 or rating > 5:
                return False, 'rating_error', None
        except (ValueError, TypeError):
            return False, 'rating_error', None
        
        return True, None, {'text': text, 'rating': rating}
    
    @staticmethod
    def create_comment(user_id, username, text, rating):
        """Создает новый комментарий"""
        return Comment.create(user_id, username, text, rating)
    
    @staticmethod
    def get_pending_comments():
        """Получает комментарии, ожидающие модерации"""
        return Comment.get_pending()
    
    @staticmethod
    def get_all_comments_for_admin(limit=50):
        """Получает все комментарии для админ-панели"""
        return Comment.get_all(limit)
    
    @staticmethod
    def approve_comment(comment_id):
        """Одобряет комментарий"""
        return Comment.update_status(comment_id, 'approved')
    
    @staticmethod
    def reject_comment(comment_id):
        """Отклоняет комментарий"""
        return Comment.update_status(comment_id, 'rejected')
    
    @staticmethod
    def delete_comment(comment_id):
        """Удаляет комментарий"""
        return Comment.delete(comment_id)

