import re

from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.notifications.models import Notification

from .models import Reply, Thread


def _notify_mentions(text, author, action_url):
    for match in re.finditer(r"@([\w.\-+]+)", text or ""):
        handle = match.group(1)
        from apps.users.models import CustomUser

        user = CustomUser.objects.filter(username__iexact=handle).first()
        if user and user.id != author.id:
            Notification.objects.create(
                recipient=user,
                sender=author,
                type=Notification.Type.MENTION,
                title="You were mentioned",
                body=text[:200],
                action_url=action_url,
            )


@receiver(post_save, sender=Thread)
def thread_mentions(sender, instance, created, **kwargs):
    if created:
        _notify_mentions(instance.body, instance.author, f"/discussions/{instance.id}")


@receiver(post_save, sender=Reply)
def reply_mentions(sender, instance, created, **kwargs):
    if created:
        _notify_mentions(instance.body, instance.author, f"/discussions/{instance.thread_id}")
