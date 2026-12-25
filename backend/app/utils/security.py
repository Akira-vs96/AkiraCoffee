import hashlib
import hmac
import re

from werkzeug.security import check_password_hash, generate_password_hash

_HEX_CHARS = frozenset("0123456789abcdef")


def hash_password(password: str) -> str:
    return generate_password_hash(password)


def verify_password(stored_hash: str, password: str) -> tuple[bool, bool]:
    """Return (is_valid, needs_rehash). Transparently supports legacy SHA-256 hashes."""
    if not stored_hash or not isinstance(stored_hash, str) or not isinstance(password, str):
        return False, False
    if len(stored_hash) == 64 and ":" not in stored_hash and all(ch in _HEX_CHARS for ch in stored_hash.lower()):
        legacy_digest = hashlib.sha256(password.encode()).hexdigest()
        valid = hmac.compare_digest(legacy_digest, stored_hash.lower())
        return valid, valid
    return check_password_hash(stored_hash, password), False


def validate_password(password: str) -> tuple[bool, str]:
    if len(password) < 8:
        return False, "Пароль должен содержать минимум 8 символов"

    if not re.search(r"[0-9]", password):
        return False, "Пароль должен содержать минимум 1 цифру"

    if not re.search(r"[@#$%^&+=!]", password):
        return False, "Пароль должен содержать минимум 1 специальный символ"

    return True, "Пароль valid"
