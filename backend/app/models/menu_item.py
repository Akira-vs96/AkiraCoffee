import logging
from contextlib import closing

from app.utils.database import get_db_connection


logger = logging.getLogger(__name__)


class MenuItem:
    @staticmethod
    def _serialize(row):
        return {
            'id': row['id'],
            'name': row['name'],
            'price': row['price'],
            'description': row['description'],
            'category': row['category'],
            'available': bool(row['available'])
        }

    @staticmethod
    def get_all():
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''
                    SELECT id, name, price, description, category, available 
                    FROM menu_items 
                    WHERE available = 1
                    ORDER BY category, name
                    '''
                )
                return [MenuItem._serialize(row) for row in cursor.fetchall()]
        except Exception as exc:
            logger.exception("Error getting menu items: %s", exc)
            return []

    @staticmethod
    def get_by_id(item_id):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''
                    SELECT id, name, price, description, category, available 
                    FROM menu_items 
                    WHERE id = ? AND available = 1
                    ''',
                    (item_id,)
                )
                row = cursor.fetchone()
                return MenuItem._serialize(row) if row else None
        except Exception as exc:
            logger.exception("Error getting menu item %s: %s", item_id, exc)
            return None

    @staticmethod
    def create(name, price, description, category, image_url=None):
        """Создает новую позицию меню."""
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''
                    INSERT INTO menu_items (name, price, description, category, available, image_url)
                    VALUES (?, ?, ?, ?, 1, ?)
                    ''',
                    (name, price, description, category, image_url)
                )
                conn.commit()
                item_id = cursor.lastrowid
                return MenuItem.get_by_id(item_id)
        except Exception as exc:
            logger.exception("Error creating menu item: %s", exc)
            return None

    @staticmethod
    def update(item_id, name=None, price=None, description=None, category=None, available=None, image_url=None):
        """Обновляет позицию меню."""
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                updates = []
                params = []
                
                if name is not None:
                    updates.append('name = ?')
                    params.append(name)
                if price is not None:
                    updates.append('price = ?')
                    params.append(price)
                if description is not None:
                    updates.append('description = ?')
                    params.append(description)
                if category is not None:
                    updates.append('category = ?')
                    params.append(category)
                if available is not None:
                    updates.append('available = ?')
                    params.append(1 if available else 0)
                if image_url is not None:
                    updates.append('image_url = ?')
                    params.append(image_url)
                
                if not updates:
                    return MenuItem.get_by_id(item_id)
                
                params.append(item_id)
                query = f'UPDATE menu_items SET {", ".join(updates)} WHERE id = ?'
                cursor.execute(query, params)
                conn.commit()
                return MenuItem.get_by_id(item_id)
        except Exception as exc:
            logger.exception("Error updating menu item %s: %s", item_id, exc)
            return None

    @staticmethod
    def delete(item_id):
        """Удаляет позицию меню (помечает как недоступную)."""
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'UPDATE menu_items SET available = 0 WHERE id = ?',
                    (item_id,)
                )
                conn.commit()
                return cursor.rowcount > 0
        except Exception as exc:
            logger.exception("Error deleting menu item %s: %s", item_id, exc)
            return False