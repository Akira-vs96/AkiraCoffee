param(
    [switch]$Rebuild,
    [switch]$ForceRecreate,
    [switch]$Logs,
    [switch]$StatusOnly,
    [switch]$Stop
)

$ErrorActionPreference = "Stop"

$ProjectName = "Akira Coffee"
$ComposeFile = "docker-compose.yml"
$EnvFile = ".env"

function Write-Step {
    param([string]$Message)
    Write-Host "`n$Message" -ForegroundColor Cyan
}

function Write-Ok {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Warn {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Write-Fail {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

function Invoke-Compose {
    param(
        [Parameter(ValueFromRemainingArguments = $true)]
        [string[]]$Arguments
    )

    docker compose @Arguments

    if ($LASTEXITCODE -ne 0) {
        Write-Fail "Команда Docker Compose завершилась с ошибкой."
        exit $LASTEXITCODE
    }
}

Write-Host "🚀 $ProjectName — управление Docker окружением" -ForegroundColor Cyan

if (-not (Test-Path $ComposeFile)) {
    Write-Fail "Файл $ComposeFile не найден. Запусти скрипт из корня проекта."
    exit 1
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Fail "Docker не найден. Установи Docker Desktop и повтори запуск."
    exit 1
}

Write-Step "Проверка Docker..."
docker info *> $null

if ($LASTEXITCODE -ne 0) {
    Write-Fail "Docker не запущен. Запусти Docker Desktop и повтори запуск."
    exit 1
}

Write-Ok "Docker доступен."

if (-not (Test-Path $EnvFile)) {
    Write-Warn "Файл $EnvFile не найден. Сервисы, использующие env_file, могут запуститься некорректно."
} else {
    Write-Ok "Файл $EnvFile найден."
}

if ($Stop) {
    Write-Step "Остановка проекта..."
    Invoke-Compose down
    Write-Ok "Проект остановлен."
    exit 0
}

if ($StatusOnly) {
    Write-Step "Статус контейнеров..."
    Invoke-Compose ps
    exit 0
}

$ComposeArgs = @("up", "-d")

if ($Rebuild) {
    $ComposeArgs += "--build"
}

if ($ForceRecreate) {
    $ComposeArgs += "--force-recreate"
}

Write-Step "Запуск контейнеров..."
Invoke-Compose @ComposeArgs

Write-Ok "Контейнеры запущены."

Write-Step "Применение изменений из $EnvFile..."
Invoke-Compose up -d --force-recreate monitoring-bot
Write-Ok "Сервис monitoring-bot пересоздан и получил актуальный $EnvFile."

Write-Step "Текущий статус контейнеров..."
Invoke-Compose ps

Write-Host "`n🌐 Полезные ссылки:" -ForegroundColor Cyan
Write-Host "Frontend:       http://localhost:3001"
Write-Host "Backend API:    http://localhost:5000"
Write-Host "Grafana:        http://localhost:3000"
Write-Host "Prometheus:     http://localhost:9090"
Write-Host "Alertmanager:   http://localhost:9093"
Write-Host "Portainer:      http://localhost:9000"
Write-Host "Locust:         http://localhost:8089"
Write-Host "Graphite:       http://localhost:8080"
Write-Host "Zabbix:         http://localhost:8081"
Write-Host "Nagios:         http://localhost:8082"
Write-Host "cAdvisor:       http://localhost:8083"

Write-Host "`n🛠️  Полезные команды:" -ForegroundColor Cyan
Write-Host ".\start.ps1                  # обычный запуск"
Write-Host ".\start.ps1 -Rebuild         # запуск с пересборкой образов"
Write-Host ".\start.ps1 -ForceRecreate   # пересоздать контейнеры"
Write-Host ".\start.ps1 -StatusOnly      # показать статус"
Write-Host ".\start.ps1 -Logs            # показать логи"
Write-Host ".\start.ps1 -Stop            # остановить проект"

if ($Logs) {
    Write-Step "Логи контейнеров..."
    Invoke-Compose logs -f --tail=100
}