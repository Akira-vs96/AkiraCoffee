from flask import Flask
from flask_cors import CORS
import os

def create_app():
    app = Flask(__name__)
    app.secret_key = 'akira_coffee_secret_key_2024'
    
    CORS(app, supports_credentials=True)
    
    # Регистрация blueprint'ов
    from app.routes.auth import auth_bp
    from app.routes.main import main_bp
    from app.routes.orders import orders_bp
    from app.routes.comments import comments_bp  # Добавляем
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(main_bp)
    app.register_blueprint(orders_bp, url_prefix='/api')
    app.register_blueprint(comments_bp, url_prefix='/api')  # Регистрируем
    
    # Инициализируем БД
    from app.utils.database import init_db
    print("🔄 Инициализация базы данных...")
    init_db()
    
    return app