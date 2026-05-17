from celery import shared_task
from django.utils import timezone

from .models import CourseInvite


@shared_task
def cleanup_expired_invites():
    CourseInvite.objects.filter(expires_at__lt=timezone.now(), accepted=False).delete()
