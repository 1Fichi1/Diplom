from celery import shared_task

from apps.users.models import CustomUser

from .models import GlobalNotification, Notification


@shared_task
def send_broadcast_notification(global_notification_id: int):
    gn = GlobalNotification.objects.filter(pk=global_notification_id).first()
    if not gn or gn.is_sent:
        return
    qs = CustomUser.objects.filter(is_active=True)
    if gn.target_role and gn.target_role.strip():
        qs = qs.filter(role=gn.target_role)
    for user in qs.iterator(chunk_size=500):
        Notification.objects.create(
            recipient=user,
            sender=gn.created_by,
            type=Notification.Type.SYSTEM,
            title=gn.title,
            body=gn.body,
        )
    gn.is_sent = True
    from django.utils import timezone

    gn.sent_at = timezone.now()
    gn.save(update_fields=["is_sent", "sent_at"])


@shared_task
def send_push_notification(notification_id: int):
    pass
