#!/bin/bash
set -e

# Копируем users.db в /app/data, если его там нет, но он есть в корне проекта
if [ ! -f /app/data/users.db ] && [ -f /app/users.db ]; then
    echo "📦 Копирование users.db в /app/data..."
    cp /app/users.db /app/data/users.db
    chmod 666 /app/data/users.db
    echo "✅ База данных скопирована в /app/data"
elif [ -f /app/data/users.db ]; then
    echo "ℹ️  База данных уже существует в /app/data"
else
    echo "ℹ️  База данных будет создана автоматически при первом запуске"
fi

# Запускаем приложение
exec python run.py

