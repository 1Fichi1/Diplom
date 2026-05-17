from urllib.parse import urlencode

from celery import shared_task
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from .models import CustomUser


@shared_task
def send_welcome_email(user_id: str):
    user = CustomUser.objects.filter(pk=user_id).first()
    if not user:
        return
    send_mail(
        "Welcome to Classroom",
        f"Hi {user.full_name or user.email}, welcome aboard.",
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=True,
    )


@shared_task
def send_verification_email(user_id: str, otp: str):
    user = CustomUser.objects.filter(pk=user_id).first()
    if not user:
        return
    send_mail(
        "Verify your email",
        f"Your verification code is: {otp}",
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=True,
    )


@shared_task
def send_password_reset_email(user_id: str, token: str, uid: str):
    user = CustomUser.objects.filter(pk=user_id).first()
    if not user:
        return
    link = f"{settings.FRONTEND_URL}/forgot-password?uid={uid}&token={token}"
    send_mail(
        "Password reset",
        f"Use this link to reset your password: {link}",
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=True,
    )


def build_password_reset_token(user: CustomUser) -> tuple[str, str]:
    token = default_token_generator.make_token(user)
    uid = urlsafe_base64_encode(force_bytes(str(user.pk)))
    return uid, token
