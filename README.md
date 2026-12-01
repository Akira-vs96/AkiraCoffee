# Akira Coffee

Веб-приложение specialty-кофейни **Akira Coffee**: онлайн-меню с корзиной и избранным, бронирование столиков с интерактивной картой зала, отзывы гостей, личный кабинет заказов, админ-панель и стек мониторинга.

## Архитектура проекта

```text
AkiraCoffee/
├── frontend/                   # React 18 + Vite + MUI 6 + Tailwind CSS
│   └── src/
│       ├── api/                # HTTP-клиент (Axios) и модули API (auth, menu, bookings, orders, comments, notifications, stats)
│       ├── components/         # Переиспользуемые UI-компоненты (Navbar, Footer, MenuItemCard, CartModal, AuthModal, PaymentModal)
│       ├── constants/          # Локализация (KZ / RU) и ключи хранилища
│       ├── context/            # React Context (Auth, Cart, Language, Notification)
│       ├── layouts/            # Общий layout-каркас (MainLayout)
│       ├── pages/              # Страницы (HomePage, MenuPage, BookingPage, CommentsPage, UserOrdersPage, AdminDashboard, NotFoundPage)
│       ├── theme/              # Кастомная тема MUI (Playfair Display + Plus Jakarta Sans)
│       └── utils/              # Форматирование цен/дат, маппинг изображений, toast-уведомления
├── backend/                    # Python + Flask REST API + PostgreSQL
│   ├── app/
│   │   ├── models/             # Модели данных
│   │   ├── routes/             # Blueprints (auth, menu, bookings, orders, comments, notifications, stats, health)
│   │   ├── services/           # Бизнес-логика
│   │   └── utils/              # Пул подключений PostgreSQL (psycopg2), 3NF-схема, безопасность, переводы
│   ├── scripts/                # Скрипт миграции SQLite -> PostgreSQL
│   └── tests/                  # Unit-тесты (pytest)
├── db/                         # Dockerfile для PostgreSQL 16
├── monitoring/                 # Prometheus, Grafana, Alertmanager, cAdvisor, Zabbix, Nagios, Telegram-бот
├── load-testing/               # Нагрузочное тестирование (Locust)
└── docker-compose.yml          # Оркестрация сервисов
```

### Поток данных

```text
Browser (React + Vite)
   │  REST API (/api/*)
   ▼
Flask Backend (Python) ──► Prometheus / Grafana / Graphite
   │  psycopg2 ThreadedConnectionPool
   ▼
PostgreSQL 16 (3NF schema)
```

## Быстрый старт

### 1. Через Docker Compose (рекомендуется)

```bash
cp .env.example .env
docker compose up --build -d
```

- **Frontend:** `http://localhost:3001`
- **Backend API:** `http://localhost:5000`
- **Grafana:** `http://localhost:3000`
- **Prometheus:** `http://localhost:9090`

### 2. Локальная разработка

**Frontend:**
```bash
cd frontend
npm install
npm run dev
# Откроется на http://localhost:3000 (проксирует /api -> http://127.0.0.1:5000)
```

**Backend:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL="postgresql://akira:akira_password@localhost:5432/akira_coffee"
python run.py
```

## Тестирование

```bash
# Backend unit-тесты
cd backend
PYTHONPATH=. .venv/bin/pytest -q

# Production-сборка фронтенда
cd frontend
npm run build
```

## Управление задачами (Kanban)

- GitHub Project: [AkiraCoffee Kanban](https://github.com/users/Akira-vs96/projects/3)
