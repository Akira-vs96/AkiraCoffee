#!/usr/bin/env bash

set -e

PROJECT_NAME="Akira Coffee"
ENV_FILE=".env"
COMPOSE_FILE="docker-compose.yml"

REBUILD=false
FORCE_RECREATE=false
LOGS=false
STATUS=false
STOP=false
RESTART=false

for arg in "$@"; do
  case "$arg" in
    --rebuild|-r)
      REBUILD=true
      ;;
    --force-recreate|-f)
      FORCE_RECREATE=true
      ;;
    --logs|-l)
      LOGS=true
      ;;
    --status|-s)
      STATUS=true
      ;;
    --stop)
      STOP=true
      ;;
    --restart)
      RESTART=true
      ;;
    --help|-h)
      echo ""
      echo "🚀 $PROJECT_NAME — запуск проекта под Debian/Linux"
      echo ""
      echo "Использование:"
      echo "  ./start.sh                     обычный запуск"
      echo "  ./start.sh --rebuild            запуск с пересборкой образов"
      echo "  ./start.sh --force-recreate     пересоздать контейнеры"
      echo "  ./start.sh --restart            перезапустить проект"
      echo "  ./start.sh --status             показать статус контейнеров"
      echo "  ./start.sh --logs               показать логи"
      echo "  ./start.sh --stop               остановить проект"
      echo ""
      exit 0
      ;;
    *)
      echo "❌ Неизвестный аргумент: $arg"
      echo "Используй: ./start.sh --help"
      exit 1
      ;;
  esac
done

echo ""
echo "🚀 $PROJECT_NAME — Docker запуск под Debian/Linux"
echo ""

if [ ! -f "$COMPOSE_FILE" ]; then
  echo "❌ Файл $COMPOSE_FILE не найден."
  echo "Запусти скрипт из корня проекта."
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "❌ Docker не установлен."
  echo "Установи Docker и Docker Compose plugin."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "❌ Docker Compose plugin не найден."
  echo "Проверь команду: docker compose version"
  exit 1
fi

echo "🔎 Проверка Docker..."

if ! docker info >/dev/null 2>&1; then
  echo "❌ Docker не запущен или нет прав доступа."
  echo ""
  echo "Попробуй:"
  echo "  sudo systemctl start docker"
  echo ""
  echo "Если Docker требует sudo:"
  echo "  sudo usermod -aG docker \$USER"
  echo "  newgrp docker"
  echo ""
  exit 1
fi

echo "✅ Docker доступен."

if [ -f "$ENV_FILE" ]; then
  echo "✅ Файл $ENV_FILE найден."
else
  echo "⚠️  Файл $ENV_FILE не найден."
  echo "Если monitoring-bot использует env_file, он может запуститься некорректно."
fi

if [ "$STOP" = true ]; then
  echo ""
  echo "🛑 Остановка проекта..."
  docker compose down
  echo "✅ Проект остановлен."
  exit 0
fi

if [ "$STATUS" = true ]; then
  echo ""
  echo "📦 Статус контейнеров:"
  docker compose ps
  exit 0
fi

if [ "$RESTART" = true ]; then
  echo ""
  echo "🔄 Перезапуск проекта..."
  docker compose down
fi

ARGS=("up" "-d")

if [ "$REBUILD" = true ]; then
  ARGS+=("--build")
fi

if [ "$FORCE_RECREATE" = true ]; then
  ARGS+=("--force-recreate")
fi

echo ""
echo "📦 Запуск контейнеров..."
docker compose "${ARGS[@]}"

echo ""
echo "🔄 Обновление сервисов, использующих $ENV_FILE..."

if docker compose config --services | grep -q "^monitoring-bot$"; then
  docker compose up -d --force-recreate monitoring-bot
  echo "✅ monitoring-bot пересоздан и получил актуальный $ENV_FILE."
else
  echo "⚠️  Сервис monitoring-bot не найден в docker-compose.yml."
fi

echo ""
echo "📦 Текущий статус контейнеров:"
docker compose ps

echo ""
echo "🌐 Полезные ссылки:"
echo "Frontend:       http://localhost:3001"
echo "Backend API:    http://localhost:5000"
echo "Grafana:        http://localhost:3000"
echo "Prometheus:     http://localhost:9090"
echo "Alertmanager:   http://localhost:9093"
echo "Portainer:      http://localhost:9000"
echo "Locust:         http://localhost:8089"
echo "Graphite:       http://localhost:8080"
echo "Zabbix:         http://localhost:8081"
echo "Nagios:         http://localhost:8082"
echo "cAdvisor:       http://localhost:8083"

echo ""
echo "🛠️ Полезные команды:"
echo "./start.sh                     обычный запуск"
echo "./start.sh --rebuild            запуск с пересборкой образов"
echo "./start.sh --force-recreate     пересоздать контейнеры"
echo "./start.sh --restart            полный перезапуск"
echo "./start.sh --status             статус контейнеров"
echo "./start.sh --logs               логи контейнеров"
echo "./start.sh --stop               остановить проект"

if [ "$LOGS" = true ]; then
  echo ""
  echo "📜 Логи контейнеров:"
  docker compose logs -f --tail=100
fi
