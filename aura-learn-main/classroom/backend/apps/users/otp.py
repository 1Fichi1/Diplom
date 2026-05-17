import random
import string

from django.core.cache import cache


def set_email_otp(user_id: str) -> str:
    code = "".join(random.choices(string.digits, k=6))
    cache.set(f"email_otp:{user_id}", code, timeout=600)
    return code


def verify_email_otp(user_id: str, code: str) -> bool:
    key = f"email_otp:{user_id}"
    expected = cache.get(key)
    if expected and expected == code:
        cache.delete(key)
        return True
    return False
