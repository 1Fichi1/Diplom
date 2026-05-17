# Пересоздать SQLite и применить миграции (Windows PowerShell).
# Запуск из папки backend: .\scripts\reset_sqlite.ps1

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $here

$env:DJANGO_SETTINGS_MODULE = "config.settings.development"

$db = Join-Path $here "db.sqlite3"
if (Test-Path $db) {
    Remove-Item $db -Force
    Write-Host "Removed db.sqlite3"
}

python manage.py migrate --noinput
Write-Host "Done. Create superuser: python manage.py createsuperuser"
