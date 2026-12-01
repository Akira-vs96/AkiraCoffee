from app import create_app
import traceback

def debug_database():
    """Проверяет подключение к PostgreSQL и базовые таблицы."""
    from app.utils.database import get_db_connection
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute('SELECT COUNT(*) AS count FROM users')
        print(f"👥 Пользователей в PostgreSQL: {cursor.fetchone()['count']}")
        cursor.execute('SELECT COUNT(*) AS count FROM menu_items')
        print(f"☕ Позиций меню: {cursor.fetchone()['count']}")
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
