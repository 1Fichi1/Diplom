from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Grade, Submission


@receiver(post_save, sender=Submission)
def submission_created(sender, instance, created, **kwargs):
    from apps.notifications.models import Notification

    if not created:
        return
    teacher = instance.assignment.teacher
    Notification.objects.create(
        recipient=teacher,
        sender=instance.student,
        type=Notification.Type.SYSTEM,
        title="New submission",
        body=f"{instance.student.full_name or instance.student.email} submitted {instance.assignment.title}",
        action_url=f"/assignments/{instance.assignment_id}",
        data={"submission_id": str(instance.id), "assignment_id": str(instance.assignment_id)},
    )


@receiver(post_save, sender=Grade)
def grade_post_save(sender, instance, created, **kwargs):
    from apps.notifications.models import Notification

    student = instance.submission.student
    Notification.objects.create(
        recipient=student,
        sender=instance.graded_by,
        type=Notification.Type.GRADE_POSTED,
        title="Grade posted",
        body=f"Your submission for {instance.submission.assignment.title} was graded.",
        action_url=f"/grades",
        data={"submission_id": str(instance.submission_id)},
    )
