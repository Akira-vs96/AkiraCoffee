from flask import Flask, Response, g, jsonify, request
from flask_cors import CORS
import ipaddress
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
    app.config['SESSION_COOKIE_HTTPONLY'] = True
    app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
    app.config['SESSION_COOKIE_SECURE'] = os.getenv('SESSION_COOKIE_SECURE', 'false').lower() == 'true'
    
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

    def _client_ip():
        remote = request.remote_addr or ''
        if remote:
            try:
                addr = ipaddress.ip_address(remote)
                if addr.is_loopback or addr.is_private:
                    forwarded = request.headers.get('X-Forwarded-For', '').split(',')[0].strip()
                    if forwarded and len(forwarded) <= 64:
                        return forwarded
            except ValueError:
                pass
        return remote or 'unknown'

    @app.before_request
    def start_timer():
        g.start_time = time.perf_counter()
        if request.path.startswith('/api/auth/') and request.method == 'POST':
            now = time.time()
            client = _client_ip()
            with auth_lock:
                if len(auth_attempts) > 5000:
                    stale = [k for k, v in auth_attempts.items() if not v or now - v[-1] > 60]
                    for k in stale:
                        del auth_attempts[k]
                attempts = auth_attempts[client]
                while attempts and now - attempts[0] > 60:
                    attempts.popleft()
                if len(attempts) >= 12:
                    return jsonify({'success': False, 'message': 'Слишком много попыток. Повторите позже.'}), 429
                attempts.append(now)

    @app.after_request
    def record_metrics(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'

        # Cache-Control policy
        path = request.path
        if path in {'/health', '/health/ready', '/metrics', '/api/my-orders', '/api/notifications', '/api/active-booking'} or path.startswith(('/api/auth/', '/api/admin/')):
            response.headers['Cache-Control'] = 'no-store'
        elif (
            request.method == 'GET'
            and response.status_code == 200
            and 'Cache-Control' not in response.headers
            and path in {'/api/menu', '/api/table/layout'}
        ):
            response.headers['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=120'

        # Skip metrics for /metrics endpoint
        if path == '/metrics':
            return response

        start = getattr(g, 'start_time', None)
        latency = (time.perf_counter() - start) if start is not None else 0.0
        endpoint = request.url_rule.rule if request.url_rule else 'unmatched'
        REQUEST_COUNT.labels(method=request.method, endpoint=endpoint, http_status=response.status_code).inc()
        REQUEST_LATENCY.labels(method=request.method, endpoint=endpoint).observe(latency)
        
        # Send to Graphite (Push model)
        try:
            graphyte.send('http.requests.count', 1)
            graphyte.send('http.requests.latency', latency)
        except Exception as e:
            app.logger.error(f"Failed to send metrics to Graphite: {e}")
        return response

    @app.route('/health')
    def health():
        return jsonify({'status': 'ok', 'time': time.time()})

    @app.route('/health/ready')
    def readiness():
        connection = None
        try:
            from app.utils.database import get_db_connection
            connection = get_db_connection()
            cursor = connection.cursor()
            cursor.execute('SELECT 1')
            return jsonify({'status': 'ready', 'database': 'ok'})
        except Exception:
            app.logger.exception('Readiness check failed')
            return jsonify({'status': 'not_ready', 'database': 'unavailable'}), 503
        finally:
            if connection is not None:
                connection.close()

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
