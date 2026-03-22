Write-Host "🚀 Запуск проекта Akira Coffee..." -ForegroundColor Cyan

# Запуск Docker Compose
docker-compose up -d --build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Ошибка при запуске Docker Compose. Проверьте, запущен ли Docker Desktop." -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host "⏳ Ожидание запуска сервисов..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Список URL для открытия
$urls = @(
    "http://localhost:3001",   # Frontend
    "http://localhost:3002",   # Grafana
    "http://localhost:9000",   # Portainer
    "http://localhost:8089"    # Locust
)

Write-Host "🌐 Открытие ссылок в браузере..." -ForegroundColor Green
foreach ($url in $urls) {
    Start-Process $url
}

Write-Host "✅ Проект запущен и открыт!" -ForegroundColor Cyan
