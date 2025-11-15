import logging
import hashlib

from flask import Blueprint, request, session, jsonify

from app.models.user import User
from app.utils.security import validate_password

auth_bp = Blueprint('auth', __name__)
logger = logging.getLogger(__name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    # Поддержка как name, так и username
    username = data.get('username') or data.get('name')
    email = data.get('email')
    password = data.get('password')
    confirm_password = data.get('confirm_password') or data.get('confirmPassword')
    
    # Маскируем email для логов
    masked_email = email[:2] + '***' + email.split('@')[1] if email and '@' in email else email
    
    if not all([username, email, password, confirm_password]):
        return jsonify({'success': False, 'message': 'Все поля обязательны для заполнения'}), 400
    
    if password != confirm_password:
        return jsonify({'success': False, 'message': 'Пароли не совпадают'}), 400
    
    is_valid, message = validate_password(password)
    if not is_valid:
        return jsonify({'success': False, 'message': message}), 400
    
    created, error_message = User.create(username, email, password)
    if created:
        logger.info("Регистрация пользователя '%s' с email '%s' успешна", username, masked_email)
        return jsonify({'success': True, 'message': 'Регистрация успешна!'}), 201

    logger.info("Регистрация пользователя '%s' с email '%s' отклонена: %s", username, masked_email, error_message)
    return jsonify({'success': False, 'message': error_message}), 409 if 'существует' in error_message else 500

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    # Поддержка как email, так и username
    username = data.get('username') or data.get('email')
    password = data.get('password')
    
    # Маскируем username/email для логов
    masked_identifier = username[:2] + '***' if username and len(username) > 2 else username
    if '@' in username:
        masked_identifier = username[:2] + '***' + username.split('@')[1] if username else username
    
    if not all([username, password]):
        return jsonify({'success': False, 'message': 'Все поля обязательны для заполнения'}), 400
    
    user_data = User.validate_credentials(username, password)
    if user_data:
        session['user_id'] = user_data['id']
        session['username'] = user_data['username']
        # Генерируем простой токен на основе user_id и username
        token = hashlib.sha256(f"{user_data['id']}{user_data['username']}".encode()).hexdigest()
        session['token'] = token
        # Определяем роль пользователя (админ если username = 'Akira')
        user_data['role'] = 'ADMIN' if user_data['username'] == 'Akira' else 'USER'
        logger.info("Успешный вход пользователя '%s' (ID: %s)", user_data['username'], user_data['id'])
        return jsonify({
            'success': True, 
            'message': 'Вход выполнен успешно!',
            'token': token,
            'user': user_data
        })

    logger.info("Неудачная попытка входа с идентификатором '%s'", masked_identifier)
    return jsonify({'success': False, 'message': 'Неверное имя пользователя или пароль'}), 401

@auth_bp.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True, 'message': 'Выход выполнен успешно'})

@auth_bp.route('/user')
def get_user():
    if 'user_id' in session:
        user_data = User.get_by_id(session['user_id'])
        if user_data:
            # Определяем роль пользователя (админ если username = 'Akira')
            user_data['role'] = 'ADMIN' if user_data['username'] == 'Akira' else 'USER'
            return jsonify({
                'success': True,
                'user': user_data
            })
        user_data = {'id': session['user_id'], 'username': session.get('username')}
        user_data['role'] = 'ADMIN' if user_data['username'] == 'Akira' else 'USER'
        return jsonify({
            'success': True,
            'user': user_data
        })
    return jsonify({'success': False, 'error': 'Not logged in'})

@auth_bp.route('/check-auth')
def check_auth():
    if 'user_id' in session:
        return jsonify({'authenticated': True})
    return jsonify({'authenticated': False})