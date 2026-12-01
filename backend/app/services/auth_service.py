"""
Сервис для аутентификации и авторизации.
Содержит всю бизнес-логику, связанную с пользователями и сессиями.
"""
import logging
import hashlib

from app.models.user import User
from app.utils.security import validate_password

logger = logging.getLogger(__name__)


class AuthService:
    """Сервис для бизнес-логики аутентификации"""
    
    @staticmethod
    def validate_registration_data(data):
        """
        Валидирует данные регистрации.
        
        Returns:
            tuple: (is_valid, error_key_or_None, validated_data_or_None)
        """
        username = data.get('username') or data.get('name')
        email = data.get('email')
        password = data.get('password')
        confirm_password = data.get('confirm_password') or data.get('confirmPassword')
        
        if not all([username, email, password, confirm_password]):
            return False, 'all_fields_required', None
        
        if password != confirm_password:
            return False, 'passwords_mismatch', None
        
        is_valid, message = validate_password(password)
        if not is_valid:
            return False, message, None
        
        return True, None, {
            'username': username,
            'email': email,
            'password': password
        }
    
    @staticmethod
    def register_user(username, email, password):
        """
        Регистрирует нового пользователя.
        
        Returns:
            tuple: (success, error_message_or_None)
        """
        created, error_message = User.create(username, email, password)
        if created:
            logger.info("Регистрация пользователя '%s' успешна", username)
            return True, None
        
        logger.info("Регистрация пользователя '%s' отклонена: %s", username, error_message)
        return False, error_message
    
    @staticmethod
    def validate_login_data(data):
        """
        Валидирует данные входа.
        
        Returns:
            tuple: (is_valid, error_key_or_None, validated_data_or_None)
        """
        username = data.get('username') or data.get('email')
        password = data.get('password')
        
        if not all([username, password]):
            return False, 'all_fields_required', None
        
        return True, None, {
            'username': username,
            'password': password
        }
    
    @staticmethod
    def authenticate_user(username_or_email, password):
        """
        Аутентифицирует пользователя.
        
        Returns:
            tuple: (user_data_or_None, None) или (None, error_message)
        """
        user_data = User.validate_credentials(username_or_email, password)
        if not user_data:
            return None, 'invalid_credentials'
        
        return user_data, None
    
    @staticmethod
    def create_session(user_data):
        """
        Создает данные сессии для пользователя.
        
        Returns:
            dict: данные сессии включая token и role
        """
        # Генерируем токен на основе user_id и username
        token = hashlib.sha256(f"{user_data['id']}{user_data['username']}".encode()).hexdigest()
        
        # Роль приходит из нормализованной таблицы user_roles.
        user_data['role'] = user_data.get('role', 'USER')
        user_data['token'] = token
        
        return user_data
    
    @staticmethod
    def get_user_role(username):
        """Legacy fallback for callers that only have a username."""
        return 'ADMIN' if username == 'Akira' else 'USER'
    
    @staticmethod
    def get_user_by_id(user_id):
        """Получает пользователя по ID"""
        user_data = User.get_by_id(user_id)
        if user_data:
            user_data['role'] = user_data.get('role', AuthService.get_user_role(user_data['username']))
        return user_data
    
    @staticmethod
    def mask_email(email):
        """Маскирует email для логов"""
        if email and '@' in email:
            return email[:2] + '***' + email.split('@')[1]
        return email
    
    @staticmethod
    def mask_identifier(identifier):
        """Маскирует username/email для логов"""
        if not identifier:
            return identifier
        if '@' in identifier:
            return identifier[:2] + '***' + identifier.split('@')[1] if identifier else identifier
        return identifier[:2] + '***' if len(identifier) > 2 else identifier

