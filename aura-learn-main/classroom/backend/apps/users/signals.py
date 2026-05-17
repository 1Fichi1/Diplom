from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import CustomUser, UserSettings
from .tasks import send_welcome_email


@receiver(post_save, sender=CustomUser)
def create_user_settings(sender, instance, created, **kwargs):
    if created:
        UserSettings.objects.get_or_create(user=instance)
        send_welcome_email.delay(str(instance.id))
