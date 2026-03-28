from flask import Flask, Response, jsonify
from flask_cors import CORS
import os
import time
import threading
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST
import graphyte

# Prometheus metrics
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP Requests', ['method', 'endpoint', 'http_status'])
REQUEST_LATENCY = Histogram('http_request_latency_seconds', 'HTTP Request Latency', ['method', 'endpoint'])

def create_app():
    app = Flask(__name__)
    app.secret_key = 'akira_coffee_secret_key_2024'
    
    CORS(app, supports_credentials=True)

    # Graphite setup
    GRAPHITE_HOST = os.getenv('GRAPHITE_HOST', 'graphite')
    try:
        graphyte.init(GRAPHITE_HOST, prefix='akira.backend')
    except Exception as e:
        app.logger.error(f"Failed to initialize Graphite: {e}")

    @app.before_request
    def start_timer():
        app.start_time = time.time()

    @app.after_request
    def record_metrics(response):
        # Skip metrics for /metrics endpoint
        if app.request.path == '/metrics':
            return response
            
        latency = time.time() - app.start_time
        REQUEST_COUNT.labels(method=app.request.method, endpoint=app.request.path, http_status=response.status_code).inc()
        REQUEST_LATENCY.labels(method=app.request.method, endpoint=app.request.path).observe(latency)
        
        # Send to Graphite (Push model)
        try:
            import graphyte
            graphyte.send('http.requests.count', 1)
            graphyte.send('http.requests.latency', latency)
        except Exception as e:
            app.logger.error(f"Failed to send metrics to Graphite: {e}")
            
        return response

    @app.route('/health')
    def health():
        return jsonify({'status': 'ok', 'time': time.time()})

    @app.route('/metrics')
    def metrics():
        return Response(generate_latest(), mimetype=CONTENT_TYPE_LATEST)
    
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