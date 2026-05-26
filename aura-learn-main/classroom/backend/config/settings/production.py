from .base import *  # noqa: F403, F401

DEBUG = False

# Hardcoded for bundled Docker Compose (service names `db`, `redis`).
ALLOWED_HOSTS = ["*"]

SECRET_KEY = "production-insecure-docker-compose-change-for-real-deployments-32chars"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "classroom",
        "USER": "classroom",
        "PASSWORD": "classroom",
        "HOST": "db",
        "PORT": "5432",
    }
}

REDIS_URL = "redis://redis:6379/0"
CHANNELS_REDIS_URL = REDIS_URL

CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {"hosts": [CHANNELS_REDIS_URL]},
    },
}

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": REDIS_URL,
    },
}

CELERY_BROKER_URL = REDIS_URL
CELERY_RESULT_BACKEND = REDIS_URL

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
