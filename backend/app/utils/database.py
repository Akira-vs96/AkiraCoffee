import os
import sqlite3
import logging

from app.utils.security import hash_password


LOGGER = logging.getLogger(__name__)

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# В Docker используем /app/data для хранения БД, иначе локальную директорию
DATA_DIR = os.environ.get('DB_DATA_DIR', os.path.join(BASE_DIR, 'data'))
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, 'users.db')


def get_db_connection():
    conn = sqlite3.connect(
        DB_PATH,
        detect_types=sqlite3.PARSE_DECLTYPES | sqlite3.PARSE_COLNAMES
    )
    conn.row_factory = sqlite3.Row
    return conn

def _ensure_column(cursor, table_name, column_name, column_definition):
    cursor.execute(f"PRAGMA table_info({table_name})")
    existing_columns = {row[1] for row in cursor.fetchall()}
    if column_name not in existing_columns:
        cursor.execute(
            f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_definition}"
        )
        LOGGER.info("Добавлен столбец %s в таблицу %s", column_name, table_name)


def init_db():
    conn = get_db_connection()
    c = conn.cursor()
    
    # 1. Таблица пользователей
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 2. Таблица бронирования столиков
    c.execute('''
        CREATE TABLE IF NOT EXISTS table_bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            booking_date DATE NOT NULL,
            booking_time TIME NOT NULL,
            guests INTEGER NOT NULL,
            table_type TEXT NOT NULL,
            status TEXT DEFAULT 'confirmed', -- 'confirmed', 'cancelled', 'completed'
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # 3. Таблица товаров меню (с поддержкой многоязычности)
    c.execute('''
        CREATE TABLE IF NOT EXISTS menu_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            name_kk TEXT,
            name_ru TEXT,
            price REAL NOT NULL,
            description TEXT,
            description_kk TEXT,
            description_ru TEXT,
            category TEXT NOT NULL,
            available INTEGER NOT NULL DEFAULT 1
        )
    ''')
    
    # 4. Таблица заказов еды/кофе (Обновлена: удалено items, добавлено ready_at)
    c.execute('''
        CREATE TABLE IF NOT EXISTS food_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            total_price REAL NOT NULL,
            table_booking_id INTEGER,
            order_type TEXT DEFAULT 'dine_in', -- 'dine_in', 'takeaway'
            status TEXT DEFAULT 'pending', -- 'pending', 'in_progress', 'served', 'cancelled'
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            ready_at DATETIME, -- Время, к которому заказ должен быть готов
            FOREIGN KEY (user_id) REFERENCES users (id),
            FOREIGN KEY (table_booking_id) REFERENCES table_bookings (id)
        )
    ''')
    
    # 5. Таблица элементов заказа (НОВАЯ)
    c.execute('''
        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            menu_item_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            item_price REAL NOT NULL, -- Цена на момент заказа
            FOREIGN KEY (order_id) REFERENCES food_orders (id),
            FOREIGN KEY (menu_item_id) REFERENCES menu_items (id)
        )
    ''')

    # 6. Таблица комментариев
    c.execute('''
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            username TEXT NOT NULL,
            text TEXT NOT NULL,
            rating INTEGER NOT NULL,
            status TEXT DEFAULT 'approved',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')

    # Убеждаемся, что в menu_items есть все необходимые колонки для старых схем
    _ensure_column(c, 'menu_items', 'available', 'INTEGER NOT NULL DEFAULT 1')
    _ensure_column(c, 'menu_items', 'name_kk', 'TEXT')
    _ensure_column(c, 'menu_items', 'name_ru', 'TEXT')
    _ensure_column(c, 'menu_items', 'description_kk', 'TEXT')
    _ensure_column(c, 'menu_items', 'description_ru', 'TEXT')
    c.execute("UPDATE menu_items SET available = 1 WHERE available IS NULL")
    
    # Мигрируем существующие данные: заполняем переводы для ВСЕХ существующих записей
    try:
        from app.utils.translations import MENU_TRANSLATIONS
        # Получаем ВСЕ записи меню для заполнения переводов
        c.execute("SELECT id, name, description FROM menu_items")
        rows = c.fetchall()
        updated_count = 0
        for row in rows:
            item_id, name = row['id'], row['name']
            description = row['description'] if row['description'] else ''
            
            # Проверяем текущие значения переводов
            c.execute('SELECT name_kk, name_ru, description_kk, description_ru FROM menu_items WHERE id = ?', (item_id,))
            check_row = c.fetchone()
            needs_update = False
            
            if check_row:
                name_kk_current = check_row[0] if check_row[0] else ''
                name_ru_current = check_row[1] if check_row[1] else ''
                desc_kk_current = check_row[2] if check_row[2] else ''
                desc_ru_current = check_row[3] if check_row[3] else ''
                
                # Обновляем, если хотя бы одно поле пустое
                if not name_kk_current or not name_ru_current or not desc_kk_current or not desc_ru_current:
                    needs_update = True
            else:
                needs_update = True
            
            if needs_update:
                if name in MENU_TRANSLATIONS:
                    trans = MENU_TRANSLATIONS[name]
                    name_kk = trans.get('kk', name)
                    name_ru = trans.get('ru', name)
                    desc_kk = trans.get('description_kk', description or '')
                    desc_ru = trans.get('description_ru', description or '')
                else:
                    # Если перевода нет, используем оригинальные значения
                    name_kk = name
                    name_ru = name
                    desc_kk = description or ''
                    desc_ru = description or ''
                
                c.execute('''
                    UPDATE menu_items 
                    SET name_kk = ?, name_ru = ?, description_kk = ?, description_ru = ?
                    WHERE id = ?
                ''', (name_kk, name_ru, desc_kk, desc_ru))
                updated_count += 1
                LOGGER.info("  Обновлены переводы для: %s (ID: %d) - kk: %s, ru: %s", name, item_id, name_kk, name_ru)
        
        if updated_count > 0:
            conn.commit()
            LOGGER.info("✅ Миграция переводов для %d существующих записей меню выполнена.", updated_count)
        else:
            LOGGER.info("ℹ️ Все переводы уже заполнены.")
    except Exception as e:
        LOGGER.warning("⚠️ Ошибка при миграции переводов: %s. Продолжаем работу...", e)
        import traceback
        LOGGER.error(traceback.format_exc())

    # Вставляем начальные данные в menu_items, если таблица пуста
    c.execute("SELECT COUNT(*) FROM menu_items")
    if c.fetchone()[0] == 0:
        try:
            # Начальные данные с явными переводами
            menu_data = [
                # Кофе (реалистичные цены для Казахстана в тенге)
                {
                    'name': 'Эспрессо',
                        'name_kk': 'Эспрессо',
                        'name_ru': 'Эспрессо',
                        'price': 850,
                        'description': 'Классический крепкий кофе',
                        'description_kk': 'Классикалық күшті кофе',
                        'description_ru': 'Классический крепкий кофе',
                        'category': 'coffee',
                        'available': 1
                },
                {
                    'name': 'Капучино',
                        'name_kk': 'Капучино',
                        'name_ru': 'Капучино',
                        'price': 1200,
                        'description': 'Кофе с молочной пенкой',
                        'description_kk': 'Сүтті көбікпен кофе',
                        'description_ru': 'Кофе с молочной пенкой',
                        'category': 'coffee',
                        'available': 1
                },
                {
                    'name': 'Латте',
                    'name_kk': 'Латте',
                    'name_ru': 'Латте',
                    'price': 1300,
                    'description': 'Нежный кофе с молоком',
                    'description_kk': 'Сүтпен жұмсақ кофе',
                    'description_ru': 'Нежный кофе с молоком',
                    'category': 'coffee',
                    'available': 1
                },
                {
                    'name': 'Американо',
                    'name_kk': 'Американо',
                    'name_ru': 'Американо',
                    'price': 900,
                    'description': 'Черный кофе по-американски',
                    'description_kk': 'Америкалық стильдегі қара кофе',
                    'description_ru': 'Черный кофе по-американски',
                    'category': 'coffee',
                    'available': 1
                },
                {
                    'name': 'Мокка',
                    'name_kk': 'Мокка',
                    'name_ru': 'Мокка',
                    'price': 1400,
                    'description': 'Кофе с шоколадом',
                    'description_kk': 'Шоколадпен кофе',
                    'description_ru': 'Кофе с шоколадом',
                    'category': 'coffee',
                    'available': 1
                },
                {
                    'name': 'Раф',
                    'name_kk': 'Раф',
                    'name_ru': 'Раф',
                    'price': 1500,
                    'description': 'Нежный сливочный кофе',
                    'description_kk': 'Жұмсақ кремді кофе',
                    'description_ru': 'Нежный сливочный кофе',
                    'category': 'coffee',
                    'available': 1
                },
                # Десерты (реалистичные цены для Казахстана в тенге)
                {
                    'name': 'Чизкейк Нью-Йорк',
                    'name_kk': 'Чизкейк Нью-Йорк',
                    'name_ru': 'Чизкейк Нью-Йорк',
                    'price': 2200,
                    'description': 'Классический чизкейк',
                    'description_kk': 'Классикалық чизкейк',
                    'description_ru': 'Классический чизкейк',
                    'category': 'desserts',
                    'available': 1
                },
                {
                    'name': 'Тирамису',
                    'name_kk': 'Тирамису',
                    'name_ru': 'Тирамису',
                    'price': 2400,
                    'description': 'Итальянский десерт с кофе',
                    'description_kk': 'Кофелі итальяндық десерт',
                    'description_ru': 'Итальянский десерт с кофе',
                    'category': 'desserts',
                    'available': 1
                },
                {
                    'name': 'Круассан',
                    'name_kk': 'Круассан',
                    'name_ru': 'Круассан',
                    'price': 800,
                    'description': 'Свежий французский круассан',
                    'description_kk': 'Жаңа француз круассаны',
                    'description_ru': 'Свежий французский круассан',
                    'category': 'desserts',
                    'available': 1
                },
                {
                    'name': 'Макарун',
                    'name_kk': 'Макарун',
                    'name_ru': 'Макарун',
                    'price': 600,
                    'description': 'Нежное французское печенье (1 шт)',
                    'description_kk': 'Жұмсақ француз печеньесі (1 дана)',
                    'description_ru': 'Нежное французское печенье (1 шт)',
                    'category': 'desserts',
                    'available': 1
                },
                # Еда (реалистичные цены для Казахстана в тенге)
                {
                    'name': 'Сэндвич с лососем',
                    'name_kk': 'Лососьмен сэндвич',
                    'name_ru': 'Сэндвич с лососем',
                    'price': 2800,
                    'description': 'С лососем и сливочным сыром',
                    'description_kk': 'Лосось және кремді ірімшікпен',
                    'description_ru': 'С лососем и сливочным сыром',
                    'category': 'food',
                    'available': 1
                },
                {
                    'name': 'Клаб-сэндвич',
                    'name_kk': 'Клаб-сэндвич',
                    'name_ru': 'Клаб-сэндвич',
                    'price': 2400,
                    'description': 'Курица, бекон, салат',
                    'description_kk': 'Тауық еті, бекон, салат',
                    'description_ru': 'Курица, бекон, салат',
                    'category': 'food',
                    'available': 1
                },
                {
                    'name': 'Авокадо-тост',
                    'name_kk': 'Авокадо-тост',
                    'name_ru': 'Авокадо-тост',
                    'price': 2000,
                    'description': 'Тост с авокадо и яйцом',
                    'description_kk': 'Авокадо және жұмыртқамен тост',
                    'description_ru': 'Тост с авокадо и яйцом',
                    'category': 'food',
                    'available': 1
                },
                {
                    'name': 'Сырная тарелка',
                    'name_kk': 'Ірімшік табағы',
                    'name_ru': 'Сырная тарелка',
                    'price': 3500,
                    'description': 'Ассорти сыров с орехами',
                    'description_kk': 'Жиһаз ірімшіктері және жаңғақтар',
                    'description_ru': 'Ассорти сыров с орехами',
                    'category': 'food',
                    'available': 1
                },
            ]
        
            for item in menu_data:
                c.execute('''
                    INSERT INTO menu_items (name, name_kk, name_ru, price, description, description_kk, description_ru, category, available) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', (
                    item['name'],
                    item['name_kk'],
                    item['name_ru'],
                    item['price'],
                    item['description'],
                    item['description_kk'],
                    item['description_ru'],
                    item['category'],
                    item['available']
                ))
                LOGGER.info("  ✅ Добавлено: %s (kk: %s, ru: %s)", item['name'], item['name_kk'], item['name_ru'])
            
            conn.commit()
            LOGGER.info("✅ Таблица menu_items заполнена начальными данными с переводами (всего %d позиций).", len(menu_data))
        except Exception as e:
            LOGGER.error("❌ Ошибка при заполнении начальных данных меню: %s", e)
            import traceback
            LOGGER.error(traceback.format_exc())
            conn.rollback()
    else:
        # Обновляем цены и переводы для существующих позиций меню
        try:
            from app.utils.translations import MENU_TRANSLATIONS
        except ImportError:
            MENU_TRANSLATIONS = {}
            LOGGER.warning("⚠️ Не удалось импортировать MENU_TRANSLATIONS")
        
        price_updates = [
            ('Эспрессо', 850),
            ('Капучино', 1200),
            ('Латте', 1300),
            ('Американо', 900),
            ('Мокка', 1400),
            ('Раф', 1500),
            ('Чизкейк Нью-Йорк', 2200),
            ('Тирамису', 2400),
            ('Круассан', 800),
            ('Макарун', 600),
            ('Сэндвич с лососем', 2800),
            ('Клаб-сэндвич', 2400),
            ('Авокадо-тост', 2000),
            ('Сырная тарелка', 3500),
        ]
        translations_updated = 0
        try:
            for name, price in price_updates:
                # Обновляем цену
                c.execute('''
                    UPDATE menu_items 
                    SET price = ? 
                    WHERE name = ?
                ''', (price, name))
                
                # Проверяем и обновляем переводы, если они не заполнены
                c.execute('SELECT id, description FROM menu_items WHERE name = ?', (name,))
                row = c.fetchone()
                if row:
                    item_id = row[0]
                    description = row[1] if row[1] else ''
                    
                    # Проверяем текущие значения переводов
                    c.execute('SELECT name_kk, name_ru, description_kk, description_ru FROM menu_items WHERE id = ?', (item_id,))
                    trans_row = c.fetchone()
                    needs_update = False
                    
                    if trans_row:
                        name_kk_current = trans_row[0] if trans_row[0] else ''
                        name_ru_current = trans_row[1] if trans_row[1] else ''
                        desc_kk_current = trans_row[2] if trans_row[2] else ''
                        desc_ru_current = trans_row[3] if trans_row[3] else ''
                        
                        if not name_kk_current or not name_ru_current or not desc_kk_current or not desc_ru_current:
                            needs_update = True
                    else:
                        needs_update = True
                    
                    if needs_update:
                        # Заполняем переводы
                        if name in MENU_TRANSLATIONS:
                            trans = MENU_TRANSLATIONS[name]
                            name_kk = trans.get('kk', name)
                            name_ru = trans.get('ru', name)
                            desc_kk = trans.get('description_kk', description or '')
                            desc_ru = trans.get('description_ru', description or '')
                        else:
                            # Если перевода нет, используем оригинальные значения
                            name_kk = name
                            name_ru = name
                            desc_kk = description or ''
                            desc_ru = description or ''
                        
                        c.execute('''
                            UPDATE menu_items 
                            SET name_kk = ?, name_ru = ?, description_kk = ?, description_ru = ?
                            WHERE id = ?
                        ''', (name_kk, name_ru, desc_kk, desc_ru))
                        translations_updated += 1
            
            conn.commit()
            LOGGER.info("✅ Цены в menu_items обновлены до актуальных цен для Казахстана.")
            if translations_updated > 0:
                LOGGER.info("✅ Переводы обновлены для %d позиций меню.", translations_updated)
        except Exception as e:
            LOGGER.error("❌ Ошибка при обновлении цен и переводов: %s", e)
            import traceback
            LOGGER.error(traceback.format_exc())
            conn.rollback()
        
    # Создаем админа, если его нет
    c.execute("SELECT id FROM users WHERE username = 'Akira'")
    if c.fetchone() is None:
        c.execute('''
            INSERT INTO users (username, email, password) 
            VALUES (?, ?, ?)
        ''', ('Akira', 'admin@akira.com', hash_password('Admin@2024'))) # Пароль: Admin@2024
        LOGGER.info("👤 Создан администратор Akira.")
    
    conn.commit()
    conn.close()
    LOGGER.info("✅ База данных инициализирована и нормализована. Расположение: %s", DB_PATH)
