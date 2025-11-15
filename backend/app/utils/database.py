import os
import sqlite3
import logging

from app.utils.security import hash_password


LOGGER = logging.getLogger(__name__)

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DB_PATH = os.path.join(BASE_DIR, 'users.db')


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
    
    # 3. Таблица товаров меню (НОВАЯ)
    c.execute('''
        CREATE TABLE IF NOT EXISTS menu_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            price REAL NOT NULL,
            description TEXT,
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

    # Убеждаемся, что в menu_items есть колонка available для старых схем
    _ensure_column(c, 'menu_items', 'available', 'INTEGER NOT NULL DEFAULT 1')
    c.execute("UPDATE menu_items SET available = 1 WHERE available IS NULL")

    # Вставляем начальные данные в menu_items, если таблица пуста
    c.execute("SELECT COUNT(*) FROM menu_items")
    if c.fetchone()[0] == 0:
        menu_data = [
            # Кофе (реалистичные цены для Казахстана в тенге)
            ('Эспрессо', 850, 'Классический крепкий кофе', 'coffee', 1),
            ('Капучино', 1200, 'Кофе с молочной пенкой', 'coffee', 1),
            ('Латте', 1300, 'Нежный кофе с молоком', 'coffee', 1),
            ('Американо', 900, 'Черный кофе по-американски', 'coffee', 1),
            ('Мокка', 1400, 'Кофе с шоколадом', 'coffee', 1),
            ('Раф', 1500, 'Нежный сливочный кофе', 'coffee', 1),
            # Десерты (реалистичные цены для Казахстана в тенге)
            ('Чизкейк Нью-Йорк', 2200, 'Классический чизкейк', 'desserts', 1),
            ('Тирамису', 2400, 'Итальянский десерт с кофе', 'desserts', 1),
            ('Круассан', 800, 'Свежий французский круассан', 'desserts', 1),
            ('Макарун', 600, 'Нежное французское печенье (1 шт)', 'desserts', 1),
            # Еда (реалистичные цены для Казахстана в тенге)
            ('Сэндвич с лососем', 2800, 'С лососем и сливочным сыром', 'food', 1),
            ('Клаб-сэндвич', 2400, 'Курица, бекон, салат', 'food', 1),
            ('Авокадо-тост', 2000, 'Тост с авокадо и яйцом', 'food', 1),
            ('Сырная тарелка', 3500, 'Ассорти сыров с орехами', 'food', 1),
        ]
        c.executemany('''
            INSERT INTO menu_items (name, price, description, category, available) 
            VALUES (?, ?, ?, ?, ?)
        ''', menu_data)
        LOGGER.info("✅ Таблица menu_items заполнена начальными данными.")
    else:
        # Обновляем цены для существующих позиций меню (актуальные цены для Казахстана)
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
        for name, price in price_updates:
            c.execute('''
                UPDATE menu_items 
                SET price = ? 
                WHERE name = ?
            ''', (price, name))
        conn.commit()
        LOGGER.info("✅ Цены в menu_items обновлены до актуальных цен для Казахстана.")
        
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
