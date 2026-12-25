FROM python:3.11-slim

WORKDIR /app

# Копируем requirements и устанавливаем зависимости
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Копируем код приложения
COPY . .

# Копируем entrypoint скрипт и делаем его исполняемым
COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh && \
    useradd --create-home --shell /bin/sh appuser && \
    chown -R appuser:appuser /app

USER appuser

# Открываем порт
EXPOSE 5000

# Используем entrypoint скрипт для копирования БД при первом запуске
ENTRYPOINT ["/app/entrypoint.sh"]



