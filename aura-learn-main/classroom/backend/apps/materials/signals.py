from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from apps.courses.models import Enrollment

from .models import LessonCompletion


@receiver(post_save, sender=LessonCompletion)
@receiver(post_delete, sender=LessonCompletion)
def lesson_completion_changed(sender, instance, **kwargs):
    for enrollment in Enrollment.objects.filter(
        student=instance.student, course=instance.lesson.section.course, status="ACTIVE"
    ):
        from apps.courses.services import refresh_enrollment_progress

        refresh_enrollment_progress(enrollment.id)
