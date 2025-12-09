from app import create_app
import sqlite3
import os
import traceback

def debug_database():
    """Проверка состояния базы данных"""
    print("🔍 Проверка базы данных...")
    
    # Определяем путь к базе данных
    from app.utils.database import DB_PATH
    
    # Проверяем существует ли файл базы данных
    if not os.path.exists(DB_PATH):
        print(f"❌ Файл {DB_PATH} не существует - будет создан автоматически")
        return
    
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    
    try:
        # Проверяем таблицы
        c.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = c.fetchall()
        print("📊 Таблицы в базе:", [table[0] for table in tables])
        
        # Проверяем пользователей
        c.execute("SELECT id, username FROM users")
        users = c.fetchall()
        print("👥 Пользователи в базе:", users)
        
        # Проверяем заказы (если таблица существует)
        if 'food_orders' in [table[0] for table in tables]:
            c.execute("SELECT * FROM food_orders")
            orders = c.fetchall()
            print("🛒 Заказы в базе:", len(orders))
        else:
            print("❌ Таблица food_orders не существует")
            
        # Проверяем бронирования (если таблица существует)
        if 'table_bookings' in [table[0] for table in tables]:
            c.execute("SELECT * FROM table_bookings")
            bookings = c.fetchall()
            print("🪑 Бронирования в базе:", len(bookings))
        else:
            print("❌ Таблица table_bookings не существует")
            
        # Проверяем комментарии (если таблица существует)
        if 'comments' in [table[0] for table in tables]:
            c.execute("SELECT * FROM comments")
            comments = c.fetchall()
            print("💬 Комментарии в базе:", len(comments))
        else:
            print("❌ Таблица comments не существует")
            
    except Exception as e:
        print(f"❌ Ошибка при проверке базы: {e}")
    finally:
        conn.close()

if __name__ == '__main__':
    print("Запуск Akira Coffee (Режим Веб-сайта)...")
    
    # Проверяем базу данных перед запуском
    debug_database()
    
    # Создаем и запускаем Flask-приложение
    try:
        app = create_app()
        # Запускаем на 0.0.0.0 чтобы сервер был доступен из локальной сети
        # (для доступа только с этого компьютера можно использовать '127.0.0.1')
        # debug=False оставляем, как в вашем оригинальном коде (для 'production')
        # Для разработки можно поставить debug=True
        app.run(host='0.0.0.0', port=5000, debug=False)
        print("✅ Сервер запущен на http://0.0.0.0:5000")
        
    except Exception as e:
        print(f"❌ Ошибка при запуске Flask: {e}")
        traceback.print_exc()