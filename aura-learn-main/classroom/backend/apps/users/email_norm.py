"""Normalize login email the same way for registration and authentication."""

from django.contrib.auth.base_user import BaseUserManager


def normalize_user_email(email: str) -> str:
    if not email:
        return ""
    return BaseUserManager.normalize_email(email.strip()).lower()
