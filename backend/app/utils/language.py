"""
Утилита для определения языка из запроса
Поддерживаемые языки: казахский (kk) и русский (ru)
По умолчанию: казахский (kk)
"""

def get_language_from_request(request):
    """
    Определяет язык из запроса.
    Проверяет в следующем порядке:
    1. Параметр запроса 'lang'
    2. Заголовок 'Accept-Language'
    3. По умолчанию возвращает 'kk'
    
    Args:
        request: Flask request объект
    
    Returns:
        str: Код языка ('kk' или 'ru')
    """
    # Проверяем параметр запроса
    lang_param = request.args.get('lang')
    if not lang_param and request.is_json:
        try:
            lang_param = request.json.get('lang') if request.json else None
        except (AttributeError, TypeError):
            lang_param = None
    if lang_param in ['kk', 'ru']:
        return lang_param
    
    # Проверяем заголовок Accept-Language
    accept_language = request.headers.get('Accept-Language', '')
    if accept_language:
        # Парсим заголовок (формат: "kk,ru;q=0.9" или "ru-KZ,ru;q=0.9")
        languages = accept_language.split(',')
        for lang in languages:
            lang_code = lang.split(';')[0].strip().lower()
            # Проверяем полный код (kk, ru) или начало (kk-KZ -> kk)
            if lang_code.startswith('kk'):
                return 'kk'
            elif lang_code.startswith('ru'):
                return 'ru'
    
    # По умолчанию возвращаем казахский
    return 'kk'

