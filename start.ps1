Write-Host "🚀 Запуск проекта Akira Coffee..." -ForegroundColor Cyan

# Проверяем, запущен ли Docker в WSL и получаем IP-адрес
$hostIP = "localhost"
try {
    $wslIP = (wsl hostname -I).Trim().Split(' ')[0]
    if ($wslIP -match '^\d{1,3}(\.\d{1,3}){3}$') {
        $hostIP = $wslIP
        Write-Host "🌐 Обнаружен WSL IP: $hostIP" -ForegroundColor Cyan
    }
} catch {
    # Ошибка при попытке выполнить 'wsl', значит используем localhost
}

# Запуск Docker Compose
docker-compose up -d --build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Ошибка при запуске Docker Compose. Проверьте, запущен ли Docker Desktop." -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host "⏳ Ожидание запуска сервисов..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Список URL для открытия с использованием динамического хоста
$urls = @(
    "http://$hostIP:3001",   # Frontend
    "http://$hostIP:3002",   # Grafana
    "http://$hostIP:9000",   # Portainer
    "http://$hostIP:8089"    # Locust
)

Write-Host "🌐 Открытие ссылок в браузере..." -ForegroundColor Green
foreach ($url in $urls) {
    Start-Process $url
}

Write-Host "✅ Проект запущен и открыт на $hostIP!" -ForegroundColor Cyan
