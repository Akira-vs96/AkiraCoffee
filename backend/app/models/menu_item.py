import logging
from contextlib import closing

from app.utils.database import get_db_connection


logger = logging.getLogger(__name__)


class MenuItem:
    @staticmethod
    def _serialize(row, lang='kk'):
        """
        Сериализует строку из БД в словарь с учетом языка
        
        Args:
            row: Строка из БД (sqlite3.Row или dict)
            lang: Язык ('kk' или 'ru'), по умолчанию 'kk'
        """
        # Преобразуем row в словарь, если это sqlite3.Row
        if hasattr(row, 'keys'):
            row_dict = dict(row)
        else:
            row_dict = row
        
        # Определяем поля для названия и описания в зависимости от языка
        name_field = f'name_{lang}' if lang in ['kk', 'ru'] else 'name_kk'
        desc_field = f'description_{lang}' if lang in ['kk', 'ru'] else 'description_kk'
        
        # Получаем переводы, если они есть, иначе используем оригинальные поля
        # Правильный порядок fallback: language-specific → main field → other language (last resort)
        # Проверяем на None и пустые строки
        
        def get_value(field):
            """Получает значение поля, удаляя пробелы, или возвращает None если пусто"""
            value = row_dict.get(field)
            if value is None:
                return None
            stripped = str(value).strip()
            return stripped if stripped else None
        
        # Определяем поле для другого языка (fallback последний резерв)
        other_lang = 'ru' if lang == 'kk' else 'kk'
        other_name_field = f'name_{other_lang}'
        other_desc_field = f'description_{other_lang}'
        
        # Fallback для name: language-specific → main → other language
        name = get_value(name_field) or \
               get_value('name') or \
               get_value(other_name_field) or \
               ''
        
        # Fallback для description: language-specific → main → other language
        description = get_value(desc_field) or \
                     get_value('description') or \
                     get_value(other_desc_field) or \
                     ''
        
        # Получаем оригинальное название из БД для маппинга изображений (основное поле name из БД)
        original_name = get_value('name') or get_value('name_kk') or get_value('name_ru') or name
        
        return {
            'id': row_dict.get('id'),
            'name': name,
            'originalName': original_name,  # Оригинальное название для маппинга изображений
            'price': float(row_dict.get('price', 0)),
            'description': description,
            'category': row_dict.get('category', ''),
            'available': bool(row_dict.get('available', 0))
        }

    @staticmethod
    def get_all(lang='kk'):
        """
        Получает все доступные позиции меню
        
        Args:
            lang: Язык ('kk' или 'ru'), по умолчанию 'kk'
        """
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''
                    SELECT id, name, name_kk, name_ru, price, description, description_kk, description_ru, category, available 
                    FROM menu_items 
                    WHERE available = 1
                    ORDER BY category, name
                    '''
                )
                rows = cursor.fetchall()
                logger.info("Fetched %d rows from database for language %s", len(rows), lang)
                if rows:
                    logger.info("First row sample: %s", dict(rows[0]) if hasattr(rows[0], 'keys') else rows[0])
                result = [MenuItem._serialize(row, lang) for row in rows]
                logger.info("Serialized %d menu items for language %s", len(result), lang)
                if result:
                    logger.info("First item sample: %s", result[0])
                return result
        except Exception as exc:
            logger.exception("Error getting menu items: %s", exc)
            return []

    @staticmethod
    def get_by_id(item_id, lang='kk'):
        """
        Получает позицию меню по ID
        
        Args:
            item_id: ID позиции меню
            lang: Язык ('kk' или 'ru'), по умолчанию 'kk'
        """
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''
                    SELECT id, name, name_kk, name_ru, price, description, description_kk, description_ru, category, available 
                    FROM menu_items 
                    WHERE id = ? AND available = 1
                    ''',
                    (item_id,)
                )
                row = cursor.fetchone()
                return MenuItem._serialize(row, lang) if row else None
        except Exception as exc:
            logger.exception("Error getting menu item %s: %s", item_id, exc)
            return None

    @staticmethod
    def create(name, price, description, category, name_kk=None, name_ru=None, description_kk=None, description_ru=None):
        """
        Создает новую позицию меню.
        
        Args:
            name: Название (используется как основное, если переводы не указаны)
            price: Цена
            description: Описание (основное)
            category: Категория
            name_kk: Название на казахском (опционально)
            name_ru: Название на русском (опционально)
            description_kk: Описание на казахском (опционально)
            description_ru: Описание на русском (опционально)
        """
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                # Если переводы не указаны, используем основное название/описание для обоих языков
                name_kk = name_kk or name
                name_ru = name_ru or name
                description_kk = description_kk or description or ''
                description_ru = description_ru or description or ''
                
                cursor.execute(
                    '''
                    INSERT INTO menu_items (name, name_kk, name_ru, price, description, description_kk, description_ru, category, available)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
                    ''',
                    (name, name_kk, name_ru, price, description, description_kk, description_ru, category)
                )
                conn.commit()
                item_id = cursor.lastrowid
                return MenuItem.get_by_id(item_id)
        except Exception as exc:
            logger.exception("Error creating menu item: %s", exc)
            return None

    @staticmethod
    def update(item_id, name=None, price=None, description=None, category=None, available=None, 
               name_kk=None, name_ru=None, description_kk=None, description_ru=None):
        """
        Обновляет позицию меню.
        
        Args:
            item_id: ID позиции меню
            name: Название (основное)
            price: Цена
            description: Описание (основное)
            category: Категория
            available: Доступность
            name_kk: Название на казахском
            name_ru: Название на русском
            description_kk: Описание на казахском
            description_ru: Описание на русском
        """
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                updates = []
                params = []
                
                if name is not None:
                    updates.append('name = ?')
                    params.append(name)
                if name_kk is not None:
                    updates.append('name_kk = ?')
                    params.append(name_kk)
                if name_ru is not None:
                    updates.append('name_ru = ?')
                    params.append(name_ru)
                if price is not None:
                    updates.append('price = ?')
                    params.append(price)
                if description is not None:
                    updates.append('description = ?')
                    params.append(description)
                if description_kk is not None:
                    updates.append('description_kk = ?')
                    params.append(description_kk)
                if description_ru is not None:
                    updates.append('description_ru = ?')
                    params.append(description_ru)
                if category is not None:
                    updates.append('category = ?')
                    params.append(category)
                if available is not None:
                    updates.append('available = ?')
                    params.append(1 if available else 0)
                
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