"""Audit hardening tests: password hashing, session tokens, IDOR, pricing, health probes, and headers."""
import hashlib
import os
from unittest.mock import patch

import pytest

from app import create_app
from app.services.auth_service import AuthService
from app.services.order_service import OrderService
from app.utils.database import get_db_connection
from app.utils.security import hash_password, verify_password


def test_password_hashing_and_legacy_sha256_migration():
    modern = hash_password('StrongPass1!')
    assert modern != 'StrongPass1!'
    assert verify_password(modern, 'StrongPass1!') == (True, False)
    assert verify_password(modern, 'WrongPass1!') == (False, False)

    legacy = hashlib.sha256(b'LegacyPass1!').hexdigest()
    assert verify_password(legacy, 'LegacyPass1!') == (True, True)
    assert verify_password(legacy, 'WrongPass1!') == (False, False)


def test_create_session_generates_random_unpredictable_tokens():
    s1 = AuthService.create_session({'id': 1, 'username': 'guest', 'role': 'USER'})
    s2 = AuthService.create_session({'id': 1, 'username': 'guest', 'role': 'USER'})
    assert s1['token'] != s2['token']
    assert len(s1['token']) >= 32


@pytest.mark.parametrize(
    'payload',
    [
        {'menuItemId': 1, 'quantity': 0},
        {'menuItemId': 1, 'quantity': 101},
        {'menuItemId': 1, 'quantity': True},
        {'menuItemId': 1, 'quantity': 'abc'},
        {'items': [{'id': 1, 'quantity': 0}]},
        {'items': [{'id': 1, 'quantity': 101}]},
        {'items': [{'id': 1, 'quantity': False}]},
        {'items': 'not-a-list'},
    ],
)
def test_validate_order_items_rejects_invalid_quantities(payload):
    valid, err = OrderService.validate_and_prepare_order_items(payload, 'ru')
    assert valid is False
    assert err == 'invalid_cart_format'


@pytest.fixture
def client():
    if not os.getenv('DATABASE_URL'):
        pytest.skip('DATABASE_URL is required for PostgreSQL integration tests')
    app = create_app()
    app.config['TESTING'] = True
    with app.test_client() as test_client:
        yield test_client


def _create_user(username, email, password='UserPass1!'):
    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute('SELECT id FROM users WHERE username = %s', (username,))
        row = cur.fetchone()
        if row:
            return row['id']
        cur.execute(
            'INSERT INTO users (username, email, password) VALUES (%s, %s, %s) RETURNING id',
            (username, email, hash_password(password)),
        )
        uid = cur.fetchone()['id']
        cur.execute(
            "INSERT INTO user_roles (user_id, role_id) VALUES (%s, (SELECT id FROM roles WHERE code = 'USER'))",
            (uid,),
        )
        conn.commit()
        return uid
    finally:
        conn.close()


def test_health_probes_security_and_cache_headers(client):
    res = client.get('/health')
    assert res.status_code == 200
    assert res.get_json()['status'] == 'ok'
    assert res.headers['Cache-Control'] == 'no-store'
    assert res.headers['X-Content-Type-Options'] == 'nosniff'
    assert res.headers['X-Frame-Options'] == 'DENY'
    assert res.headers['Referrer-Policy'] == 'strict-origin-when-cross-origin'
    assert res.headers['Permissions-Policy'] == 'camera=(), microphone=(), geolocation=()'

    ready = client.get('/health/ready')
    assert ready.status_code == 200
    assert ready.get_json()['database'] == 'ok'
    assert ready.headers['Cache-Control'] == 'no-store'

    with patch('app.utils.database.get_db_connection', side_effect=RuntimeError('db down')):
        fail = client.get('/health/ready')
        assert fail.status_code == 503
        assert fail.get_json()['status'] == 'not_ready'

    menu = client.get('/api/menu')
    assert menu.status_code == 200
    assert menu.headers['Cache-Control'] == 'public, max-age=60, stale-while-revalidate=120'


def test_comments_require_auth_with_401(client):
    res = client.post('/api/comments', json={'text': 'Отличный кофе в центре!', 'rating': 5})
    assert res.status_code == 401


def test_order_pricing_is_authoritative_and_cancel_enforces_ownership(client):
    user_a = _create_user('audit_user_a', 'audit_a@example.com')
    user_b = _create_user('audit_user_b', 'audit_b@example.com')

    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            '''SELECT mi.id, mip.amount FROM menu_items mi
               JOIN menu_item_prices mip ON mip.menu_item_id = mi.id AND mip.valid_to IS NULL
               WHERE mi.available = TRUE LIMIT 1'''
        )
        item = cur.fetchone()
    finally:
        conn.close()

    with client.session_transaction() as sess:
        sess['user_id'] = user_a
        sess['username'] = 'audit_user_a'
        sess['role'] = 'USER'

    created = client.post(
        '/api/food/order',
        json={
            'items': [{'id': item['id'], 'price': 1, 'quantity': 2}],
            'total_price': 1,
        },
    )
    assert created.status_code == 201

    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            'SELECT id, total_amount FROM orders WHERE user_id = %s ORDER BY id DESC LIMIT 1',
            (user_a,),
        )
        order = cur.fetchone()
        assert float(order['total_amount']) == pytest.approx(float(item['amount']) * 2)
    finally:
        conn.close()

    # User B cannot cancel User A's order (IDOR blocked)
    with client.session_transaction() as sess:
        sess['user_id'] = user_b
        sess['username'] = 'audit_user_b'
        sess['role'] = 'USER'

    forbidden_cancel = client.post(f"/api/orders/{order['id']}/cancel")
    assert forbidden_cancel.status_code == 404

    # User A can cancel their own pending order
    with client.session_transaction() as sess:
        sess['user_id'] = user_a
        sess['username'] = 'audit_user_a'
        sess['role'] = 'USER'

    own_cancel = client.post(f"/api/orders/{order['id']}/cancel")
    assert own_cancel.status_code == 200

    # Admin stats work via single aggregate query
    with client.session_transaction() as sess:
        sess['user_id'] = user_a
        sess['username'] = 'Akira'
        sess['role'] = 'ADMIN'

    stats = client.get('/api/admin/stats')
    assert stats.status_code == 200
    body = stats.get_json()['stats']
    assert body['orders'] >= 1
    assert body['menu'] >= 1
