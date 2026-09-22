import logging
import sqlite3
from contextlib import closing

from app.utils.database import get_db_connection
from app.utils.security import hash_password


logger = logging.getLogger(__name__)

class User:
    @staticmethod
    def create(username, email, password):
        hashed_password = hash_password(password)
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                    (username, email, hashed_password)
                )
                conn.commit()
            return True, None
        except sqlite3.IntegrityError as exc:
            logger.info("Attempt to create duplicate user '%s': %s", username, exc)
            return False, 'Пользователь с таким именем или email уже существует'
        except Exception:
            logger.exception("Unexpected error during user creation for '%s'", username)
            return False, 'Не удалось создать пользователя из-за ошибки сервера'

    @staticmethod
    def validate_credentials(username_or_email, password):
        """Проверяет учетные данные. Поддерживает вход по username или email."""
        username_or_email = username_or_email.strip() if isinstance(username_or_email, str) else username_or_email
        hashed_password = hash_password(password)
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                # Пробуем сначала по username, потом по email
                cursor.execute(
                    'SELECT id, username FROM users WHERE (username = ? OR email = ?) AND password = ?',
                    (username_or_email, username_or_email, hashed_password)
                )
                row = cursor.fetchone()
                if not row:
                    return None
                return {'id': row['id'], 'username': row['username']}
        except Exception:
            logger.exception("Ошибка при проверке учетных данных для '%s'", username_or_email)
            return None

    @staticmethod
    def get_by_id(user_id):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'SELECT id, username FROM users WHERE id = ?',
                    (user_id,)
                )
                row = cursor.fetchone()
                if not row:
                    return None
                return {'id': row['id'], 'username': row['username']}
        except Exception:
            logger.exception("Ошибка при получении пользователя с id=%s", user_id)
            return None