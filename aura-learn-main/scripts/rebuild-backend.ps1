# Пересборка бэкенда: чистый venv, зависимости без cryptography[crypto], миграции, тестовый пользователь.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$be = Join-Path $root "classroom\backend"
Set-Location $be

Write-Host "=== Classroom backend rebuild ===" -ForegroundColor Cyan

if (Test-Path ".venv") {
  Remove-Item -Recurse -Force ".venv"
}

$made = $false
if (Get-Command py -ErrorAction SilentlyContinue) {
  & py -3.12 -m venv .venv 2>$null
  if (Test-Path ".venv\Scripts\python.exe") { $made = $true }
  if (-not $made) {
    & py -3.11 -m venv .venv 2>$null
    if (Test-Path ".venv\Scripts\python.exe") { $made = $true }
  }
}
if (-not $made) {
  & python -m venv .venv
}

$pip = Join-Path $be ".venv\Scripts\pip.exe"
$python = Join-Path $be ".venv\Scripts\python.exe"

& $pip install --upgrade pip
& $pip install -r requirements.txt

Write-Host "Проверка PyJWT (HS256)..." -ForegroundColor Cyan
# FIXED: PyJWT warns on HS256 keys shorter than 32 bytes during this smoke check.
& $python -c "import jwt; k='k'*32; print('JWT OK:', jwt.encode({'a':1}, k, algorithm='HS256')[:28])"

$env:DJANGO_SETTINGS_MODULE = "config.settings.development"
& $python manage.py migrate --noinput
& $python manage.py ensure_dev_user
& $python manage.py seed_demo_users

Write-Host ""
Write-Host "Готово." -ForegroundColor Green
Write-Host "  cd classroom\backend"
Write-Host "  .\.venv\Scripts\Activate.ps1"
Write-Host "  python manage.py runserver 0.0.0.0:8000"
Write-Host ""
Write-Host "Вход на http://localhost:8080/login : dev@classroom.local / DevPass123!" -ForegroundColor Yellow
