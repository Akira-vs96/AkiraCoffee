from flask import Flask, Response, jsonify, request
from flask_cors import CORS
import os
import time
import threading
from collections import defaultdict, deque
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST
import graphyte

# Prometheus metrics
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP Requests', ['method', 'endpoint', 'http_status'])
REQUEST_LATENCY = Histogram('http_request_latency_seconds', 'HTTP Request Latency', ['method', 'endpoint'])

def create_app():
    app = Flask(__name__)
    app.secret_key = os.getenv('SECRET_KEY', 'dev-only-change-this-secret')
    app.config['MAX_CONTENT_LENGTH'] = 2 * 1024 * 1024
    
    allowed_origins = os.getenv('CORS_ORIGINS', 'http://localhost:3001,http://localhost:5173').split(',')
    CORS(app, origins=[origin.strip() for origin in allowed_origins if origin.strip()], supports_credentials=True)
    auth_attempts = defaultdict(deque)
    auth_lock = threading.Lock()

    # Graphite setup
    GRAPHITE_HOST = os.getenv('GRAPHITE_HOST', 'graphite')
    try:
        graphyte.init(GRAPHITE_HOST, prefix='akira.backend')
    except Exception as e:
        app.logger.error(f"Failed to initialize Graphite: {e}")

    @app.before_request
    def start_timer():
        app.start_time = time.time()
        if request.path.startswith('/api/auth/') and request.method == 'POST':
            now = time.time()
            client = request.headers.get('X-Forwarded-For', request.remote_addr or 'unknown').split(',')[0].strip()
            with auth_lock:
                attempts = auth_attempts[client]
                while attempts and now - attempts[0] > 60:
                    attempts.popleft()
                if len(attempts) >= 12:
                    from flask import jsonify as flask_jsonify
                    return flask_jsonify({'success': False, 'message': 'Слишком много попыток. Повторите позже.'}), 429
                attempts.append(now)

    @app.after_request
    def record_metrics(response):
        # Skip metrics for /metrics endpoint
        if request.path == '/metrics':
            return response
            
        latency = time.time() - app.start_time
        REQUEST_COUNT.labels(method=request.method, endpoint=request.path, http_status=response.status_code).inc()
        REQUEST_LATENCY.labels(method=request.method, endpoint=request.path).observe(latency)
        
        # Send to Graphite (Push model)
        try:
            import graphyte
            graphyte.send('http.requests.count', 1)
            graphyte.send('http.requests.latency', latency)
        except Exception as e:
            app.logger.error(f"Failed to send metrics to Graphite: {e}")
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
        return response

    @app.route('/health')
    def health():
        return jsonify({'status': 'ok', 'time': time.time()})

    @app.route('/health/ready')
    def readiness():
        try:
            from app.utils.database import get_db_connection
            connection = get_db_connection()
            cursor = connection.cursor()
            cursor.execute('SELECT 1')
            connection.close()
            return jsonify({'status': 'ready', 'database': 'ok'})
        except Exception:
            app.logger.exception('Readiness check failed')
            return jsonify({'status': 'not_ready', 'database': 'unavailable'}), 503

    @app.route('/metrics')
    def metrics():
        return Response(generate_latest(), mimetype=CONTENT_TYPE_LATEST)
    
    # Регистрация blueprint'ов
    from app.routes.auth import auth_bp
    from app.routes.main import main_bp
    from app.routes.orders import orders_bp
    from app.routes.comments import comments_bp  # Добавляем
    from app.routes.notifications import notifications_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(main_bp)
    app.register_blueprint(orders_bp, url_prefix='/api')
    app.register_blueprint(comments_bp, url_prefix='/api')  # Регистрируем
    app.register_blueprint(notifications_bp, url_prefix='/api')
    
    # Инициализируем БД
    from app.utils.database import init_db
    print("🔄 Инициализация базы данных...")
    init_db()
    
    return app
