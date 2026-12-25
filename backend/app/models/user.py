import logging
from contextlib import closing

from psycopg2 import IntegrityError

from app.utils.database import get_db_connection
from app.utils.security import hash_password, verify_password

logger = logging.getLogger(__name__)


class User:
    @staticmethod
    def create(username, email, password):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'INSERT INTO users (username, email, password) VALUES (%s, %s, %s) RETURNING id',
                    (username, email, hash_password(password)),
                )
                user_id = cursor.fetchone()['id']
                cursor.execute("SELECT id FROM roles WHERE code = 'USER'")
                role_id = cursor.fetchone()['id']
                cursor.execute(
                    'INSERT INTO user_roles (user_id, role_id) VALUES (%s, %s)',
                    (user_id, role_id),
                )
                conn.commit()
            return True, None
        except IntegrityError as exc:
            logger.info("Attempt to create duplicate user '%s': %s", username, exc)
            return False, 'Пользователь с таким именем или email уже существует'
        except Exception:
            logger.exception("Unexpected error during user creation for '%s'", username)
            return False, 'Не удалось создать пользователя из-за ошибки сервера'

    @staticmethod
    def validate_credentials(username_or_email, password):
        identifier = username_or_email.strip() if isinstance(username_or_email, str) else username_or_email
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''SELECT u.id, u.username, u.password,
                              COALESCE((SELECT r.code FROM roles r JOIN user_roles ur ON ur.role_id = r.id
                                        WHERE ur.user_id = u.id ORDER BY r.code = 'ADMIN' DESC LIMIT 1), 'USER') AS role
                       FROM users u WHERE (u.username = %s OR u.email = %s)''',
                    (identifier, identifier),
                )
                row = cursor.fetchone()
                if not row:
                    return None
                valid, needs_rehash = verify_password(row['password'], password)
                if not valid:
                    return None
                if needs_rehash:
                    cursor.execute(
                        'UPDATE users SET password = %s WHERE id = %s',
                        (hash_password(password), row['id']),
                    )
                    conn.commit()
                return {'id': row['id'], 'username': row['username'], 'role': row['role']}
        except Exception:
            logger.exception("Ошибка при проверке учетных данных для '%s'", identifier)
            return None

    @staticmethod
    def get_by_id(user_id):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''SELECT u.id, u.username,
                              COALESCE((SELECT r.code FROM roles r JOIN user_roles ur ON ur.role_id = r.id
                                        WHERE ur.user_id = u.id ORDER BY r.code = 'ADMIN' DESC LIMIT 1), 'USER') AS role
                       FROM users u WHERE u.id = %s''',
                    (user_id,),
                )
                row = cursor.fetchone()
                if not row:
                    return None
                return {'id': row['id'], 'username': row['username'], 'role': row['role']}
        except Exception:
            logger.exception("Ошибка при получении пользователя с id=%s", user_id)
            return None
