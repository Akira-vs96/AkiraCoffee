FROM python:3.9-slim

WORKDIR /load-testing

# Установка зависимостей
RUN pip install --no-cache-dir locust

# Копирование сценария тестирования
COPY locustfile.py .

# Запуск Locust
# По умолчанию слушает на порту 8089 (веб-интерфейс)
ENTRYPOINT ["locust", "-f", "locustfile.py"]
