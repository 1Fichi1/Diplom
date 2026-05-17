from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Enrollment
from .services import refresh_enrollment_progress


@receiver(post_save, sender=Enrollment)
def enrollment_post_save(sender, instance, **kwargs):
    refresh_enrollment_progress(instance.id)
