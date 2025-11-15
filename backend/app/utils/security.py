import hashlib
import re

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def validate_password(password):
    if len(password) < 8:
        return False, "Пароль должен содержать минимум 8 символов"
    
    if not re.search(r"[0-9]", password):
        return False, "Пароль должен содержать минимум 1 цифру"
    
    if not re.search(r"[@#$%^&+=!]", password):
        return False, "Пароль должен содержать минимум 1 специальный символ"
    
    return True, "Пароль valid"