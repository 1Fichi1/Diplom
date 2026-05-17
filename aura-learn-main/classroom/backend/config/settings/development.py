import os
from pathlib import Path

from .base import *  # noqa: F403, F401


def _load_local_env_file() -> dict[str, str]:
    env_path = Path(__file__).resolve().parents[3] / ".env"
    loaded: dict[str, str] = {}
    if not env_path.exists():
        return loaded
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if not key:
            continue
        val = value.strip().strip('"').strip("'")
        loaded[key] = val
        # Keep explicit process env vars, but replace empty placeholders.
        if key not in os.environ or not str(os.environ.get(key, "")).strip():
            os.environ[key] = val
    return loaded


def _env_bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return str(raw).strip().lower() in {"1", "true", "yes", "on"}


_ENV_FILE = _load_local_env_file()


def _get_env(name: str, default: str) -> str:
    process_val = os.getenv(name)
    if process_val is not None and str(process_val).strip():
        return str(process_val).strip()
    file_val = _ENV_FILE.get(name)
    if file_val is not None and str(file_val).strip():
        return str(file_val).strip()
    return default

DEBUG = True

# Local dev: accept any Host (LAN, Docker host mapping).
ALLOWED_HOSTS = ["*"]

_extra_cors = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
CORS_ALLOWED_ORIGINS = list(dict.fromkeys(list(CORS_ALLOWED_ORIGINS) + _extra_cors))
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https?://localhost:\d+$",
    r"^https?://127\.0\.0\.1:\d+$",
    r"^https?://192\.168\.\d{1,3}\.\d{1,3}:\d+$",
    r"^https?://10\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d+$",
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "mentora",       # имя БД из pgAdmin
        "USER": "postgres",       # пользователь
        "PASSWORD": "1",
        "HOST": "127.0.0.1",
        "PORT": "5432",
    }
}

CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "classroom-dev",
    },
}
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True

# Optional SMTP overrides from classroom/.env
EMAIL_HOST = _get_env("EMAIL_HOST", EMAIL_HOST)
EMAIL_PORT = int(_get_env("EMAIL_PORT", str(EMAIL_PORT)))
EMAIL_USE_TLS = _env_bool("EMAIL_USE_TLS", EMAIL_USE_TLS)
EMAIL_USE_SSL = _env_bool("EMAIL_USE_SSL", EMAIL_USE_SSL)
EMAIL_HOST_USER = _get_env("EMAIL_HOST_USER", EMAIL_HOST_USER)
EMAIL_HOST_PASSWORD = _get_env("EMAIL_HOST_PASSWORD", EMAIL_HOST_PASSWORD)
DEFAULT_FROM_EMAIL = _get_env("DEFAULT_FROM_EMAIL", DEFAULT_FROM_EMAIL)
_explicit_backend = os.getenv("EMAIL_BACKEND")
if _explicit_backend and _explicit_backend.strip():
    EMAIL_BACKEND = _explicit_backend.strip()
elif EMAIL_HOST_USER and EMAIL_HOST_PASSWORD:
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
