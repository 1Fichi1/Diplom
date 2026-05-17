from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Notification


@receiver(post_save, sender=Notification)
def broadcast_notification(sender, instance, created, **kwargs):
    if not created:
        return
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
    async_to_sync(channel_layer.group_send)(
        f"user_{instance.recipient_id}",
        {
            "type": "push_notification",
            "payload": {
                "id": str(instance.id),
                "type": instance.type,
                "title": instance.title,
                "body": instance.body,
                "action_url": instance.action_url,
            },
        },
    )
