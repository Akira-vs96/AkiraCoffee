import logging
from contextlib import closing

from app.utils.database import get_db_connection

logger = logging.getLogger(__name__)


class MenuItem:
    @staticmethod
    def _serialize(row, lang='kk'):
        return {
            'id': row['id'],
            'name': row['name'] or row['canonical_name'],
            'originalName': row['canonical_name'],
            'price': float(row['price'] or 0),
            'description': row['description'] or '',
            'category': row['category'],
            'available': bool(row['available']),
        }

    @staticmethod
    def _query(lang='kk', where='TRUE', params=()):
        return f'''
            SELECT mi.id, mi.canonical_name, mi.available, mc.code AS category,
                   mit.name, mit.description, mip.amount AS price
            FROM menu_items mi
            JOIN menu_categories mc ON mc.id = mi.category_id
            LEFT JOIN menu_item_translations mit
              ON mit.menu_item_id = mi.id AND mit.language_code = %s
            LEFT JOIN menu_item_prices mip
              ON mip.menu_item_id = mi.id AND mip.valid_to IS NULL
            WHERE {where}
            ORDER BY mc.code, COALESCE(mit.name, mi.canonical_name)
        ''', (lang, *params)

    @staticmethod
    def get_all(lang='kk'):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                query, params = MenuItem._query(lang, 'mi.available = TRUE')
                cursor.execute(query, params)
                return [MenuItem._serialize(row, lang) for row in cursor.fetchall()]
        except Exception:
            logger.exception('Error getting menu items')
            return []

    @staticmethod
    def get_by_id(item_id, lang='kk'):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                query, params = MenuItem._query(lang, 'mi.id = %s AND mi.available = TRUE', (item_id,))
                cursor.execute(query, params)
                row = cursor.fetchone()
                return MenuItem._serialize(row, lang) if row else None
        except Exception:
            logger.exception('Error getting menu item %s', item_id)
            return None

    @staticmethod
    def create(name, price, description, category, name_kk=None, name_ru=None,
               description_kk=None, description_ru=None):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    'INSERT INTO menu_categories (code, name) VALUES (%s, %s) ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name RETURNING id',
                    (category, category),
                )
                category_id = cursor.fetchone()['id']
                cursor.execute(
                    'INSERT INTO menu_items (category_id, canonical_name) VALUES (%s, %s) RETURNING id',
                    (category_id, name),
                )
                item_id = cursor.fetchone()['id']
                translations = [('kk', name_kk or name, description_kk or description or ''),
                                ('ru', name_ru or name, description_ru or description or '')]
                cursor.executemany(
                    'INSERT INTO menu_item_translations (menu_item_id, language_code, name, description) VALUES (%s, %s, %s, %s)',
                    [(item_id, language, translated_name, translated_description)
                     for language, translated_name, translated_description in translations],
                )
                cursor.execute('INSERT INTO menu_item_prices (menu_item_id, amount) VALUES (%s, %s)', (item_id, price))
                conn.commit()
                return MenuItem.get_by_id(item_id)
        except Exception:
            logger.exception('Error creating menu item')
            return None

    @staticmethod
    def update(item_id, name=None, price=None, description=None, category=None, available=None,
               name_kk=None, name_ru=None, description_kk=None, description_ru=None):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                if category is not None:
                    cursor.execute('SELECT id FROM menu_categories WHERE code = %s', (category,))
                    category_row = cursor.fetchone()
                    if not category_row:
                        cursor.execute('INSERT INTO menu_categories (code, name) VALUES (%s, %s) RETURNING id', (category, category))
                        category_row = cursor.fetchone()
                    cursor.execute('UPDATE menu_items SET category_id = %s WHERE id = %s', (category_row['id'], item_id))
                if name is not None:
                    cursor.execute('UPDATE menu_items SET canonical_name = %s WHERE id = %s', (name, item_id))
                if available is not None:
                    cursor.execute('UPDATE menu_items SET available = %s WHERE id = %s', (bool(available), item_id))
                translations = [('kk', name_kk, description_kk), ('ru', name_ru, description_ru)]
                for language, translated_name, translated_description in translations:
                    if translated_name is not None or translated_description is not None or description is not None:
                        cursor.execute(
                            '''INSERT INTO menu_item_translations (menu_item_id, language_code, name, description)
                               VALUES (%s, %s, COALESCE(%s, %s), COALESCE(%s, ''))
                               ON CONFLICT (menu_item_id, language_code) DO UPDATE SET
                                 name = COALESCE(EXCLUDED.name, menu_item_translations.name),
                                 description = COALESCE(%s, menu_item_translations.description)''',
                            (item_id, language, translated_name, name or '', translated_description or description or '', translated_description or description),
                        )
                if price is not None:
                    cursor.execute('UPDATE menu_item_prices SET valid_to = NOW() WHERE menu_item_id = %s AND valid_to IS NULL', (item_id,))
                    cursor.execute('INSERT INTO menu_item_prices (menu_item_id, amount) VALUES (%s, %s)', (item_id, price))
                conn.commit()
                return MenuItem.get_by_id(item_id)
        except Exception:
            logger.exception('Error updating menu item %s', item_id)
            return None

    @staticmethod
    def delete(item_id):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute('UPDATE menu_items SET available = FALSE WHERE id = %s', (item_id,))
                conn.commit()
                return cursor.rowcount > 0
        except Exception:
            logger.exception('Error deleting menu item %s', item_id)
            return False
