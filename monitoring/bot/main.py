import os
import telebot
import requests
import time
import docker
import json
import subprocess
from telebot import types
from datetime import datetime, timedelta, timezone

# Переменные окружения (нужно будет задать пользователю)
BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN', '')
CHAT_ID = os.getenv('TELEGRAM_CHAT_ID', '')
GRAFANA_URL = os.getenv('GRAFANA_URL', 'http://grafana:3000')
PROMETHEUS_URL = os.getenv('PROMETHEUS_URL', 'http://prometheus:9090')
DASHBOARD_UID = os.getenv('GRAFANA_DASHBOARD_UID', '000000001')
LANG_FILE = '/app/user_languages.json'

# Инициализация бота будет выполнена позже
bot = None

# Локализация
TRANSLATIONS = {
    'ru': {
        'welcome': "👋 Привет! Я мониторинг-бот Akira Coffee.\n\nДоступные команды:\n/status - Полный отчет (Текст + Графики)\n/metrics - Только текстовые показатели\n/charts - Только графики\n/containers - Список всех контейнеров\n/logs [имя] - Логи контейнера\n/ping - Проверка доступности сервисов\n/language - Сменить язык",
        'status_title': "✅ Полный статус системы Akira Coffee",
        'metrics_title': "📊 Текущие показатели системы",
        'charts_title': "📈 Графики мониторинга",
        'uptime': "⏱ Время работы:",
        'cpu_load': "💻 Нагрузка на CPU (1 мин):",
        'mem_usage': "🧠 Использование памяти:",
        'sys_load': "⚖️ Средняя нагрузка (Sys Load):",
        'containers_list': "🐳 **Список контейнеров:**",
        'empty_containers': "📭 Список контейнеров пуст.",
        'container_logs': "📜 **Последние {lines} строк логов {name}:**",
        'ping_results': "🛰 **Результаты доступности сервисов:**",
        'available': "доступен",
        'unavailable': "недоступен",
        'health_healthy': "исправен",
        'health_unhealthy': "неисправен",
        'health_starting': "запуск",
        'error_prometheus': "⚠️ Ошибка данных Prometheus",
        'error_docker': "❌ Ошибка Docker:",
        'error_logs': "❌ Ошибка получения логов:",
        'error_ping': "❌ Ошибка пинга",
        'error_grafana': "⚠️ Ошибка генерации графика.",
        'loading_graph': "Загрузка графиков за {range}...",
        'period': "Период:",
        'lang_selected': "Язык изменен на Русский 🇷🇺",
        'choose_lang': "Выберите язык / Тілді таңдаңыз / Choose language:",
        'btn_5m': '5м', 'btn_15m': '15m', 'btn_30m': '30m', 'btn_3h': '3ч', 'btn_6h': '6ч', 'btn_24h': '24ч'
    },
    'kk': {
        'welcome': "👋 Сәлем! Мен Akira Coffee мониторинг ботымын.\n\nҚолжетімді командалар:\n/status - Толық есеп (Мәтін + Графиктер)\n/metrics - Тек мәтіндік көрсеткіштер\n/charts - Тек графиктер\n/containers - Барлық контейнерлер тізімі\n/logs [аты] - Контейнер логтары\n/ping - Сервистердің қолжетімділігін тексеру\n/language - Тілді өзгерту",
        'status_title': "✅ Akira Coffee жүйесінің толық күйі",
        'metrics_title': "📊 Жүйенің ағымдағы көрсеткіштері",
        'charts_title': "📈 Мониторинг графиктері",
        'uptime': "⏱ Жұмыс уақыты:",
        'cpu_load': "💻 CPU жүктемесі (1 мин):",
        'mem_usage': "🧠 Жадты пайдалану:",
        'sys_load': "⚖️ Орташа жүктеме (Sys Load):",
        'containers_list': "🐳 **Контейнерлер тізімі:**",
        'empty_containers': "📭 Контейнерлер тізімі бос.",
        'container_logs': "📜 **{name} контейнерінің соңғы {lines} жол логтары:**",
        'ping_results': "🛰 **Сервистердің қолжетімділік нәтижелері:**",
        'available': "қолжетімді",
        'unavailable': "қолжетімсіз",
        'health_healthy': "сау",
        'health_unhealthy': "ақаулы",
        'health_starting': "іске қосылуда",
        'error_prometheus': "⚠️ Prometheus деректер қатесі",
        'error_docker': "❌ Docker қатесі:",
        'error_logs': "❌ Логтарды алу қатесі:",
        'error_ping': "❌ Пинг қатесі",
        'error_grafana': "⚠️ Графикті құрастыру мүмкін болмады.",
        'loading_graph': "{range} үшін графиктер жүктелуде...",
        'period': "Кезең:",
        'lang_selected': "Тіл Қазақшаға 🇰🇿 өзгертілді",
        'choose_lang': "Выберите язык / Тілді таңдаңыз / Choose language:",
        'btn_5m': '5м', 'btn_15m': '15м', 'btn_30m': '30м', 'btn_3h': '3с', 'btn_6h': '6с', 'btn_24h': '24с'
    },
    'en': {
        'welcome': "👋 Hello! I am the Akira Coffee monitoring bot.\n\nAvailable commands:\n/status - Full report (Text + Graphs)\n/metrics - Text metrics only\n/charts - Graphs only\n/containers - List all containers\n/logs [name] - Container logs\n/ping - Check service availability\n/language - Change language",
        'status_title': "✅ Akira Coffee Full System Status",
        'metrics_title': "📊 Current System Metrics",
        'charts_title': "📈 Monitoring Charts",
        'uptime': "⏱ Uptime:",
        'cpu_load': "💻 CPU Load (1 min):",
        'mem_usage': "🧠 Memory Usage:",
        'sys_load': "⚖️ System Load (Sys Load):",
        'containers_list': "🐳 **List of containers:**",
        'empty_containers': "📭 Container list is empty.",
        'container_logs': "📜 **Last {lines} lines of logs for {name}:**",
        'ping_results': "🛰 **Service availability results:**",
        'available': "available",
        'unavailable': "unavailable",
        'error_prometheus': "⚠️ Prometheus data error",
        'error_docker': "❌ Docker error:",
        'error_logs': "❌ Error getting logs:",
        'error_ping': "❌ Ping error",
        'error_grafana': "⚠️ Failed to generate graph.",
        'loading_graph': "Loading charts for {range}...",
        'period': "Period:",
        'lang_selected': "Language changed to English 🇺🇸",
        'choose_lang': "Выберите язык / Тілді таңдаңыз / Choose language:",
        'btn_5m': '5m', 'btn_15m': '15m', 'btn_30m': '30m', 'btn_3h': '3h', 'btn_6h': '6h', 'btn_24h': '24h'
    }
}

user_langs = {}

def load_langs():
    global user_langs
    if os.path.exists(LANG_FILE):
        try:
            with open(LANG_FILE, 'r') as f:
                user_langs = json.load(f)
        except:
            user_langs = {}

def save_langs():
    try:
        with open(LANG_FILE, 'w') as f:
            json.dump(user_langs, f)
    except:
        pass

def get_lang(chat_id):
    return user_langs.get(str(chat_id), 'ru')

def t(chat_id, key, **kwargs):
    lang = get_lang(chat_id)
    text = TRANSLATIONS.get(lang, TRANSLATIONS['ru']).get(key, TRANSLATIONS['ru'].get(key, key))
    return text.format(**kwargs)

load_langs()

def get_kazakhstan_time():
    # UTC+5 для Казахстана
    return datetime.now(timezone(timedelta(hours=5)))

def get_uptime(chat_id):
    try:
        query = 'node_time_seconds - node_boot_time_seconds'
        response = requests.get(f'{PROMETHEUS_URL}/api/v1/query', params={'query': query})
        data = response.json()
        if data['status'] == 'success' and data['data']['result']:
            uptime_seconds = float(data['data']['result'][0]['value'][1])
            days = int(uptime_seconds // 86400)
            hours = int((uptime_seconds % 86400) // 3600)
            minutes = int((uptime_seconds % 3600) // 60)
            return f"{t(chat_id, 'uptime')} {days}d {hours}h {minutes}m"
        return f"{t(chat_id, 'uptime')} {t(chat_id, 'error_prometheus')}"
    except Exception as e:
        return f"❌ {t(chat_id, 'uptime')} {str(e)}"

def get_sys_load(chat_id):
    try:
        query = 'node_load1'
        response = requests.get(f'{PROMETHEUS_URL}/api/v1/query', params={'query': query})
        data = response.json()
        if data['status'] == 'success' and data['data']['result']:
            load = float(data['data']['result'][0]['value'][1])
            return f"{t(chat_id, 'sys_load')} {load:.2f}"
        return f"{t(chat_id, 'sys_load')} {t(chat_id, 'error_prometheus')}"
    except Exception as e:
        return f"❌ {t(chat_id, 'sys_load')} {str(e)}"

def get_all_metrics_text(chat_id):
    uptime = get_uptime(chat_id)
    cpu = get_cpu_load(chat_id)
    mem = get_mem_usage(chat_id)
    load = get_sys_load(chat_id)
    
    res = f"{uptime}\n{cpu}\n{mem}\n{load}"
    return res

def get_cpu_load(chat_id):
    try:
        # Улучшенный запрос: средняя нагрузка за 1 мин в процентах
        # (1 - avg(irate(node_cpu_seconds_total{mode="idle"}[1m]))) * 100
        query = '(1 - avg(irate(node_cpu_seconds_total{mode="idle"}[1m])) by (instance)) * 100'
        response = requests.get(f'{PROMETHEUS_URL}/api/v1/query', params={'query': query})
        data = response.json()
        if data['status'] == 'success' and data['data']['result']:
            load = float(data['data']['result'][0]['value'][1])
            return f"{t(chat_id, 'cpu_load')} {load:.2f}%"
        return f"{t(chat_id, 'cpu_load')} {t(chat_id, 'error_prometheus')}"
    except Exception as e:
        return f"❌ {str(e)}"

def get_mem_usage(chat_id):
    try:
        query = '(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100'
        response = requests.get(f'{PROMETHEUS_URL}/api/v1/query', params={'query': query})
        data = response.json()
        if data['status'] == 'success' and data['data']['result']:
            usage = float(data['data']['result'][0]['value'][1])
            return f"{t(chat_id, 'mem_usage')} {usage:.2f}%"
        return f"{t(chat_id, 'mem_usage')} {t(chat_id, 'error_prometheus')}"
    except Exception as e:
        return f"❌ {t(chat_id, 'mem_usage')} {str(e)}"

def get_grafana_render(panel_id, time_range='1h', dashboard_uid=None):
    if dashboard_uid is None:
        dashboard_uid = DASHBOARD_UID
    try:
        # Для d-solo UID обычно используется в URL, slug (node-exporter-full) опционален или должен быть точным.
        # В новых Grafana d-solo/{uid} достаточно.
        render_url = f"{GRAFANA_URL}/render/d-solo/{dashboard_uid}"
        params = {
            'orgId': 1,
            'panelId': panel_id,
            'width': 1000,
            'height': 500,
            'tz': 'Asia/Almaty',
            'from': f'now-{time_range}',
            'to': 'now',
            'var-node': 'node-exporter:9100',
            'var-job': 'node-exporter',
            'theme': 'light'
        }
        response = requests.get(render_url, params=params, timeout=30)
        # Если рендер вернул 404 или 500, возможно неверный URL/UID
        if response.status_code != 200:
            print(f"Render error: Status {response.status_code}, URL: {response.url}")
            return None
        return response.content
    except Exception as e:
        print(f"Render error exception: {e}")
        return None

# Инициализация Docker клиента
try:
    docker_client = docker.from_env()
    # Проверка доступности сокета
    docker_client.ping()
    print("✅ Docker клиент успешно инициализирован.")
except Exception as e:
    print(f"⚠️ ОШИБКА: Не удалось инициализировать Docker клиент: {e}")
    print("   Некоторые команды (/containers, /logs) могут не работать.")
    docker_client = None

def get_containers_list(chat_id):
    if not docker_client:
        return f"{t(chat_id, 'error_docker')} Docker client not available"
    try:
        containers = docker_client.containers.list(all=True)
        if not containers:
            return t(chat_id, 'empty_containers')
        
        res = t(chat_id, 'containers_list') + "\n\n"
        for c in containers:
            status = c.status
            # Пытаемся получить информацию о здоровье (healthcheck)
            health = ""
            if 'Health' in c.attrs.get('State', {}):
                h_status = c.attrs['State']['Health'].get('Status', '')
                if h_status == 'healthy':
                    health = f" ({t(chat_id, 'health_healthy')})"
                elif h_status == 'unhealthy':
                    health = f" ({t(chat_id, 'health_unhealthy')})"
                elif h_status == 'starting':
                    health = f" ({t(chat_id, 'health_starting')})"

            status_emoji = "🟢" if status == "running" else "🔴"
            if status == "created":
                status_emoji = "🟡" # Желтый для только что созданных/ожидающих
            
            res += f"{status_emoji} `{c.name}` - {status}{health}\n"
        return res
    except Exception as e:
        return f"{t(chat_id, 'error_docker')} {str(e)}"

def get_container_logs(chat_id, container_name, lines=20):
    if not docker_client:
        return f"{t(chat_id, 'error_logs')} Docker client not available"
    try:
        container = docker_client.containers.get(container_name)
        logs = container.logs(tail=lines).decode('utf-8')
        title = t(chat_id, 'container_logs', lines=lines, name=container_name)
        return f"{title}\n\n`{logs}`"
    except Exception as e:
        return f"{t(chat_id, 'error_logs')} {str(e)}"

def ping_service(chat_id, host):
    try:
        # Пытаемся пинговать по короткому имени (внутри Docker сети)
        process = subprocess.Popen(['ping', '-c', '1', '-W', '2', host], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        stdout, stderr = process.communicate()
        if process.returncode == 0:
            return f"✅ `{host}` {t(chat_id, 'available')}."
        
        # Если не вышло, пробуем через curl/http (для веб-сервисов)
        ports = {
            'backend': 5000, 
            'frontend': 80, 
            'prometheus': 9090, 
            'grafana': 3000,
            'node-exporter': 9100,
            'blackbox-exporter': 9115,
            'cadvisor': 8083,
            'alertmanager': 9093,
            'portainer': 9000,
            'graphite': 80,
            'zabbix-web': 8080,
            'nagios': 80
        }
        if host in ports:
            try:
                # Внутри Docker сети используем имя хоста и внутренний порт
                r = requests.get(f"http://{host}:{ports[host]}", timeout=3)
                return f"✅ `{host}` {t(chat_id, 'available')} (HTTP {r.status_code})."
            except Exception as req_err:
                # Если HTTP упал, это еще не значит, что сервис недоступен (может быть не HTTP сервис)
                pass
                
        return f"❌ `{host}` {t(chat_id, 'unavailable')}."
    except Exception as e:
        return f"{t(chat_id, 'error_ping')} `{host}`: {str(e)}"

def set_bot_commands():
    commands = [
        types.BotCommand("status", "Full Status (Text + Charts)"),
        types.BotCommand("metrics", "Metrics only (Text)"),
        types.BotCommand("charts", "Charts only"),
        types.BotCommand("containers", "List containers"),
        types.BotCommand("logs", "Container logs"),
        types.BotCommand("ping", "Ping services"),
        types.BotCommand("language", "Change language")
    ]
    bot.set_my_commands(commands)

def get_time_keyboard(chat_id, command):
    keyboard = types.InlineKeyboardMarkup(row_width=3)
    times = [
        (t(chat_id, 'btn_5m'), '5m'), (t(chat_id, 'btn_15m'), '15m'), (t(chat_id, 'btn_30m'), '30m'),
        (t(chat_id, 'btn_3h'), '3h'), (t(chat_id, 'btn_6h'), '6h'), (t(chat_id, 'btn_24h'), '24h')
    ]
    buttons = [types.InlineKeyboardButton(text=t_btn[0], callback_data=f"{command}_{t_btn[1]}") for t_btn in times]
    keyboard.add(*buttons)
    return keyboard

def callback_query_handler_func(call):
    chat_id = call.message.chat.id
    message_id = call.message.message_id

    if call.data.startswith('lang_'):
        lang = call.data.split('_')[1]
        user_langs[str(chat_id)] = lang
        save_langs()
        bot.answer_callback_query(call.id, t(chat_id, 'lang_selected'))
        bot.edit_message_text(t(chat_id, 'lang_selected'), chat_id, message_id)
        return

    cmd_parts = call.data.split('_')
    if len(cmd_parts) != 2:
        return
    
    command, time_range = cmd_parts
    
    # Редактируем сообщение, уведомляя о загрузке
    bot.answer_callback_query(call.id, t(chat_id, 'loading_graph', range=time_range))

    if command == 'status' or command == 'charts':
        now_str = get_kazakhstan_time().strftime('%H:%M:%S')
        title_key = 'status_title' if command == 'status' else 'charts_title'
        
        # Получаем данные
        cpu_image = get_grafana_render(panel_id=77, time_range=time_range)
        mem_image = get_grafana_render(panel_id=78, time_range=time_range)
        load_image = get_grafana_render(panel_id=7, time_range=time_range)
        
        bot.delete_message(chat_id, message_id)
        
        if cpu_image:
            bot.send_photo(chat_id, cpu_image, caption=f"📊 CPU ({time_range})")
        if mem_image:
            bot.send_photo(chat_id, mem_image, caption=f"🧠 Memory ({time_range})")
        if load_image:
            bot.send_photo(chat_id, load_image, caption=f"💻 Sys Load ({time_range})")
            
        if command == 'status':
            text = f"{t(chat_id, title_key)}\n🕒 {now_str}\n\n{get_all_metrics_text(chat_id)}"
        else:
            text = f"{t(chat_id, title_key)}\n🕒 {now_str}"
            
        bot.send_message(chat_id, text, reply_markup=get_time_keyboard(chat_id, command))
        return

    if command == 'metrics':
        now_str = get_kazakhstan_time().strftime('%H:%M:%S')
        text = f"{t(chat_id, 'metrics_title')}\n🕒 {now_str}\n\n{get_all_metrics_text(chat_id)}"
        bot.edit_message_text(text, chat_id, message_id, reply_markup=get_time_keyboard(chat_id, 'metrics'))
        return

    if command == 'cpu':
        text = get_cpu_load(chat_id)
        image_data = get_grafana_render(panel_id=77, time_range=time_range)
    elif command == 'mem':
        text = get_mem_usage(chat_id)
        image_data = get_grafana_render(panel_id=78, time_range=time_range)
    else:
        return

    if image_data:
        # Удаляем старое сообщение и отправляем новое с графиком
        bot.delete_message(chat_id, message_id)
        bot.send_photo(chat_id, image_data, caption=f"{text}\n{t(chat_id, 'period')} {time_range}", reply_markup=get_time_keyboard(chat_id, command))
    else:
        bot.edit_message_text(f"{text}\n{t(chat_id, 'error_grafana')} ({time_range})", chat_id, message_id, reply_markup=get_time_keyboard(chat_id, command))

def send_status(message):
    chat_id = message.chat.id
    now_str = get_kazakhstan_time().strftime('%Y-%m-%d %H:%M:%S')
    
    # Отправляем графики (по умолчанию за 1 час)
    cpu_image = get_grafana_render(panel_id=77, time_range='1h')
    mem_image = get_grafana_render(panel_id=78, time_range='1h')
    load_image = get_grafana_render(panel_id=7, time_range='1h')
    
    if cpu_image:
        bot.send_photo(chat_id, cpu_image, caption="📊 CPU (1h)")
    if mem_image:
        bot.send_photo(chat_id, mem_image, caption="🧠 Memory (1h)")
    if load_image:
        bot.send_photo(chat_id, load_image, caption="💻 Sys Load (1h)")

    status_text = f"{t(chat_id, 'status_title')}\n🕒 {now_str}\n\n{get_all_metrics_text(chat_id)}"
    bot.send_message(chat_id, status_text, reply_markup=get_time_keyboard(chat_id, 'status'))

def send_metrics(message):
    chat_id = message.chat.id
    now_str = get_kazakhstan_time().strftime('%Y-%m-%d %H:%M:%S')
    text = f"{t(chat_id, 'metrics_title')}\n🕒 {now_str}\n\n{get_all_metrics_text(chat_id)}"
    bot.send_message(chat_id, text, reply_markup=get_time_keyboard(chat_id, 'metrics'))

def send_charts(message):
    chat_id = message.chat.id
    now_str = get_kazakhstan_time().strftime('%Y-%m-%d %H:%M:%S')
    
    cpu_image = get_grafana_render(panel_id=77, time_range='1h')
    mem_image = get_grafana_render(panel_id=78, time_range='1h')
    load_image = get_grafana_render(panel_id=7, time_range='1h')
    
    if cpu_image:
        bot.send_photo(chat_id, cpu_image, caption="📊 CPU (1h)")
    if mem_image:
        bot.send_photo(chat_id, mem_image, caption="🧠 Memory (1h)")
    if load_image:
        bot.send_photo(chat_id, load_image, caption="💻 Sys Load (1h)")
        
    text = f"{t(chat_id, 'charts_title')}\n🕒 {now_str}"
    bot.send_message(chat_id, text, reply_markup=get_time_keyboard(chat_id, 'charts'))

def send_cpu(message):
    chat_id = message.chat.id
    text = get_cpu_load(chat_id)
    image_data = get_grafana_render(panel_id=77, time_range='1h')
    if image_data:
        bot.send_photo(chat_id, image_data, caption=text, reply_markup=get_time_keyboard(chat_id, 'cpu'))
    else:
        bot.reply_to(message, text, reply_markup=get_time_keyboard(chat_id, 'cpu'))

def send_mem(message):
    chat_id = message.chat.id
    text = get_mem_usage(chat_id)
    image_data = get_grafana_render(panel_id=78, time_range='1h')
    if image_data:
        bot.send_photo(chat_id, image_data, caption=text, reply_markup=get_time_keyboard(chat_id, 'mem'))
    else:
        bot.reply_to(message, text, reply_markup=get_time_keyboard(chat_id, 'mem'))

def register_handlers():
    @bot.message_handler(commands=['start', 'help'])
    def send_welcome_handler(message):
        bot.reply_to(message, t(message.chat.id, 'welcome'), parse_mode='Markdown')

    @bot.message_handler(commands=['language'])
    def set_language_handler(message):
        keyboard = types.InlineKeyboardMarkup()
        buttons = [
            types.InlineKeyboardButton(text="Русский 🇷🇺", callback_data="lang_ru"),
            types.InlineKeyboardButton(text="Қазақ тілі 🇰🇿", callback_data="lang_kk"),
            types.InlineKeyboardButton(text="English 🇺🇸", callback_data="lang_en")
        ]
        keyboard.add(*buttons)
        bot.reply_to(message, t(message.chat.id, 'choose_lang'), reply_markup=keyboard)

    @bot.message_handler(commands=['containers'])
    def send_containers_handler(message):
        bot.reply_to(message, get_containers_list(message.chat.id), parse_mode='Markdown')

    @bot.message_handler(commands=['logs'])
    def send_logs_handler(message):
        args = message.text.split()
        container_name = args[1] if len(args) > 1 else "akira-coffee-backend"
        bot.reply_to(message, get_container_logs(message.chat.id, container_name), parse_mode='Markdown')

    @bot.message_handler(commands=['ping'])
    def send_ping_handler(message):
        hosts = ['db', 'backend', 'frontend', 'prometheus', 'grafana', 'node-exporter']
        res = t(message.chat.id, 'ping_results') + "\n\n"
        for host in hosts:
            res += ping_service(message.chat.id, host) + "\n"
        bot.reply_to(message, res, parse_mode='Markdown')

    @bot.callback_query_handler(func=lambda call: True)
    def callback_query_wrapper(call):
        callback_query_handler_func(call)

    @bot.message_handler(commands=['status'])
    def status_cmd(message):
        global send_status
        send_status(message)

    @bot.message_handler(commands=['metrics'])
    def metrics_cmd(message):
        global send_metrics
        send_metrics(message)

    @bot.message_handler(commands=['charts'])
    def charts_cmd(message):
        global send_charts
        send_charts(message)

    @bot.message_handler(commands=['cpu'])
    def cpu_cmd(message):
        global send_cpu
        send_cpu(message)

    @bot.message_handler(commands=['mem'])
    def mem_cmd(message):
        global send_mem
        send_mem(message)

    @bot.message_handler(func=lambda message: True)
    def debug_echo(message):
        print(f"📩 Сообщение от {message.from_user.id} (@{message.from_user.username}): {message.text}")

if __name__ == "__main__":
    print(f"🚀 Бот запускается...")
    print(f"   Token length: {len(BOT_TOKEN)}")
    print(f"   Token prefix: '{BOT_TOKEN[:10]}...'")
    print(f"   Restricted Chat ID (alertmanager): {CHAT_ID}")

    if not BOT_TOKEN or ':' not in BOT_TOKEN:
        print("❌ ОШИБКА: TELEGRAM_BOT_TOKEN не задан или имеет неверный формат (отсутствует ':')!")
        print("   Убедитесь, что переменная окружения TELEGRAM_BOT_TOKEN передана в контейнер.")
        # Не выходим, чтобы контейнер не перезапускался бесконечно (если restart: always), 
        # а висел, давая возможность посмотреть логи.
        import time
        while True:
            time.sleep(60)
    else:
        try:
            bot = telebot.TeleBot(BOT_TOKEN)
            me = bot.get_me()
            print(f"✅ Бот успешно авторизован: @{me.username} (ID: {me.id})")
            
            set_bot_commands()
            register_handlers()
            
            print("📡 Начинаю polling...")
            bot.infinity_polling()
        except Exception as e:
            print(f"❌ КРИТИЧЕСКАЯ ОШИБКА при запуске: {e}")
            import time
            while True:
                time.sleep(60)
