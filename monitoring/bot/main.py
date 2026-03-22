import os
import telebot
import requests
import time
import docker
import subprocess
from telebot import types
from datetime import datetime

# Переменные окружения (нужно будет задать пользователю)
BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN', '')
CHAT_ID = os.getenv('TELEGRAM_CHAT_ID', '')
GRAFANA_URL = os.getenv('GRAFANA_URL', 'http://grafana:3000')
PROMETHEUS_URL = os.getenv('PROMETHEUS_URL', 'http://prometheus:9090')
DASHBOARD_UID = os.getenv('GRAFANA_DASHBOARD_UID', '000000001')

bot = telebot.TeleBot(BOT_TOKEN)

def get_cpu_load():
    try:
        query = 'avg(node_load1) * 100'
        response = requests.get(f'{PROMETHEUS_URL}/api/v1/query', params={'query': query})
        data = response.json()
        if data['status'] == 'success' and data['data']['result']:
            load = float(data['data']['result'][0]['value'][1])
            return f"📊 Средняя нагрузка на CPU (1 мин): {load:.2f}%"
        return "⚠️ Не удалось получить данные от Prometheus"
    except Exception as e:
        return f"❌ Ошибка: {str(e)}"

def get_mem_usage():
    try:
        query = '(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100'
        response = requests.get(f'{PROMETHEUS_URL}/api/v1/query', params={'query': query})
        data = response.json()
        if data['status'] == 'success' and data['data']['result']:
            usage = float(data['data']['result'][0]['value'][1])
            return f"📈 Использование памяти: {usage:.2f}%"
        return "⚠️ Не удалось получить данные от Prometheus"
    except Exception as e:
        return f"❌ Ошибка: {str(e)}"

def get_grafana_render(panel_id, dashboard_uid=None):
    if dashboard_uid is None:
        dashboard_uid = DASHBOARD_UID
    # dashboard_uid - это ID вашего дашборда (можно найти в URL Grafana)
    try:
        # dashboard_uid - это ID вашего дашборда (можно найти в URL Grafana)
        # Для 1860 URL обычно /render/d-solo/000000001/node-exporter-full
        render_url = f"{GRAFANA_URL}/render/d-solo/{dashboard_uid}/node-exporter-full"
        params = {
            'orgId': 1,
            'panelId': panel_id,
            'width': 1000,
            'height': 500,
            'tz': 'UTC',
            'from': 'now-1h',
            'to': 'now'
        }
        # Если в Grafana включена анонимная авторизация, заголовок не нужен
        # Иначе нужен API Key: headers = {'Authorization': 'Bearer YOUR_GRAFANA_API_KEY'}
        response = requests.get(render_url, params=params, timeout=15)
        if response.status_code == 200:
            return response.content
        return None
    except Exception as e:
        print(f"Render error: {e}")
        return None

# Инициализация Docker клиента
docker_client = docker.from_env()

def get_containers_list():
    try:
        containers = docker_client.containers.list(all=True)
        if not containers:
            return "📭 Список контейнеров пуст."
        
        res = "🐳 **Список контейнеров:**\n\n"
        for c in containers:
            status_emoji = "🟢" if c.status == "running" else "🔴"
            res += f"{status_emoji} `{c.name}` - {c.status}\n"
        return res
    except Exception as e:
        return f"❌ Ошибка Docker: {str(e)}"

def get_container_logs(container_name, lines=20):
    try:
        container = docker_client.containers.get(container_name)
        logs = container.logs(tail=lines).decode('utf-8')
        return f"📜 **Последние {lines} строк логов {container_name}:**\n\n`{logs}`"
    except Exception as e:
        return f"❌ Ошибка получения логов: {str(e)}"

def ping_service(host):
    try:
        # Внутри Docker контейнера обычно есть ping, если образ на базе debian/ubuntu
        # Для alpine нужно устанавливать iputils-ping
        process = subprocess.Popen(['ping', '-c', '1', host], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        stdout, stderr = process.communicate()
        if process.returncode == 0:
            return f"✅ `{host}` доступен."
        else:
            return f"❌ `{host}` недоступен."
    except Exception as e:
        return f"❌ Ошибка пинга: {str(e)}"

def set_bot_commands():
    commands = [
        types.BotCommand("status", "Общий статус системы"),
        types.BotCommand("containers", "Список контейнеров"),
        types.BotCommand("logs", "Логи контейнера (по умолчанию backend)"),
        types.BotCommand("ping", "Проверить доступность сервисов"),
        types.BotCommand("cpu", "Нагрузка на CPU"),
        types.BotCommand("mem", "Использование памяти"),
        types.BotCommand("help", "Помощь")
    ]
    bot.set_my_commands(commands)

@bot.message_handler(commands=['start', 'help'])
def send_welcome(message):
    help_text = (
        "👋 Привет! Я мониторинг-бот Akira Coffee.\n\n"
        "Доступные команды:\n"
        "/status - Общий статус системы + График\n"
        "/containers - Список всех контейнеров\n"
        "/logs [имя] - Логи контейнера\n"
        "/ping - Проверка доступности сервисов\n"
        "/cpu - Текущая нагрузка на CPU\n"
        "/mem - Использование оперативной памяти\n"
        "/grafana - Ссылка на дашборд Grafana"
    )
    bot.reply_to(message, help_text, parse_mode='Markdown')

@bot.message_handler(commands=['containers'])
def send_containers(message):
    bot.reply_to(message, get_containers_list(), parse_mode='Markdown')

@bot.message_handler(commands=['logs'])
def send_logs(message):
    args = message.text.split()
    container_name = args[1] if len(args) > 1 else "akira-coffee-backend"
    bot.reply_to(message, get_container_logs(container_name), parse_mode='Markdown')

@bot.message_handler(commands=['ping'])
def send_ping(message):
    hosts = ['db', 'backend', 'frontend', 'prometheus', 'grafana']
    res = "🛰 **Результаты пинга:**\n\n"
    for host in hosts:
        res += ping_service(host) + "\n"
    bot.reply_to(message, res, parse_mode='Markdown')

@bot.message_handler(commands=['status'])
def send_status(message):
    status = f"✅ Система Akira Coffee в норме\n🕒 {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n"
    status += get_cpu_load() + "\n"
    status += get_mem_usage()
    
    # Пытаемся отправить график (Panel ID 3 - CPU в дашборде 1860)
    image_data = get_grafana_render(panel_id=3)
    if image_data:
        bot.send_photo(message.chat.id, image_data, caption=status)
    else:
        bot.reply_to(message, status + "\n\n⚠️ Не удалось сгенерировать график.")

@bot.message_handler(commands=['cpu'])
def send_cpu(message):
    text = get_cpu_load()
    image_data = get_grafana_render(panel_id=3) # ID панели с CPU в 1860
    if image_data:
        bot.send_photo(message.chat.id, image_data, caption=text)
    else:
        bot.reply_to(message, text)

@bot.message_handler(commands=['mem'])
def send_mem(message):
    text = get_mem_usage()
    image_data = get_grafana_render(panel_id=24) # ID панели с Memory Stack в 1860
    if image_data:
        bot.send_photo(message.chat.id, image_data, caption=text)
    else:
        bot.reply_to(message, text)

@bot.message_handler(commands=['grafana'])
def send_grafana_link(message):
    bot.reply_to(message, f"🔗 Ваша Grafana: http://localhost:3002")

if __name__ == "__main__":
    if not BOT_TOKEN:
        print("❌ ОШИБКА: TELEGRAM_BOT_TOKEN не задан!")
    else:
        print("🚀 Бот запущен...")
        set_bot_commands()
        bot.infinity_polling()
