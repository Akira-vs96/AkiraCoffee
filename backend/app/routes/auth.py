import logging

from flask import Blueprint, request, session, jsonify

from app.services.auth_service import AuthService
from app.utils.language import get_language_from_request
from app.utils.translations import get_message

auth_bp = Blueprint('auth', __name__)
logger = logging.getLogger(__name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    lang = get_language_from_request(request)
    data = request.get_json(silent=True) or {}
    
    # Валидация данных регистрации через сервис
    is_valid, error_key, validated_data = AuthService.validate_registration_data(data)
    if not is_valid:
        # error_key может быть ключом перевода или уже готовым сообщением
        if error_key and isinstance(error_key, str) and error_key not in ['all_fields_required', 'passwords_mismatch', 'user_exists']:
            # Это уже готовое сообщение об ошибке валидации пароля
            return jsonify({'success': False, 'message': error_key}), 400
        return jsonify({'success': False, 'message': get_message(error_key, lang)}), 400
    
    # Регистрация пользователя через сервис
    masked_email = AuthService.mask_email(validated_data['email'])
    success, error_message = AuthService.register_user(
        validated_data['username'],
        validated_data['email'],
        validated_data['password']
    )
    
    if success:
        logger.info("Регистрация пользователя '%s' с email '%s' успешна", validated_data['username'], masked_email)
        return jsonify({'success': True, 'message': get_message('registration_success', lang)}), 201

    logger.info("Регистрация пользователя '%s' с email '%s' отклонена: %s", validated_data['username'], masked_email, error_message)
    
    # Определяем статус код на основе сообщения об ошибке
    is_user_exists_error = error_message and ('существует' in error_message or 'exists' in error_message.lower())
    status_code = 409 if is_user_exists_error else 500
    
    # Если ошибка о существующем пользователе, переводим её
    if is_user_exists_error:
        error_message = get_message('user_exists', lang)
    
    return jsonify({'success': False, 'message': error_message}), status_code

@auth_bp.route('/login', methods=['POST'])
def login():
    lang = get_language_from_request(request)
    data = request.get_json(silent=True) or {}
    
    # Валидация данных входа через сервис
    is_valid, error_key, validated_data = AuthService.validate_login_data(data)
    if not is_valid:
        return jsonify({'success': False, 'message': get_message(error_key, lang)}), 400
    
    # Аутентификация пользователя через сервис
    masked_identifier = AuthService.mask_identifier(validated_data['username'])
    user_data, error_key = AuthService.authenticate_user(
        validated_data['username'],
        validated_data['password']
    )
    
    if user_data:
        # Создание сессии через сервис
        session_data = AuthService.create_session(user_data)
        
        session['user_id'] = user_data['id']
        session['username'] = user_data['username']
        session['role'] = session_data.get('role', 'USER')
        session['token'] = session_data['token']
        
        logger.info("Успешный вход пользователя '%s' (ID: %s)", user_data['username'], user_data['id'])
        return jsonify({
            'success': True, 
            'message': get_message('login_success', lang),
            'token': session_data['token'],
            'user': session_data
        })

    logger.info("Неудачная попытка входа с идентификатором '%s'", masked_identifier)
    return jsonify({'success': False, 'message': get_message(error_key, lang)}), 401

@auth_bp.route('/logout', methods=['POST'])
def logout():
    lang = get_language_from_request(request)
    session.clear()
    return jsonify({'success': True, 'message': get_message('logout_success', lang)})

@auth_bp.route('/user')
def get_user():
    if 'user_id' in session:
        user_data = AuthService.get_user_by_id(session['user_id'])
        if user_data:
            return jsonify({
                'success': True,
                'user': user_data
            })
        # Если не удалось получить из БД, используем данные сессии
        user_data = {'id': session['user_id'], 'username': session.get('username')}
        user_data['role'] = session.get('role', AuthService.get_user_role(user_data['username']))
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
