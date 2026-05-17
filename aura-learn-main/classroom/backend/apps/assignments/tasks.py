from celery import shared_task
from django.utils import timezone

from .models import Assignment


@shared_task
def send_assignment_due_reminder(assignment_id: str):
    from apps.notifications.models import Notification

    a = Assignment.objects.filter(pk=assignment_id).first()
    if not a or not a.due_date:
        return
    Notification.objects.create(
        recipient=a.teacher,
        type=Notification.Type.ASSIGNMENT_DUE,
        title="Assignment due soon",
        body=f"{a.title} is due within 24 hours.",
        action_url=f"/assignments/{a.id}",
    )


@shared_task
def check_overdue_assignments():
    now = timezone.now()
    qs = Assignment.objects.filter(status=Assignment.Status.ACTIVE, due_date__lt=now)
    for a in qs[:200]:
        a.status = Assignment.Status.CLOSED
        a.save(update_fields=["status"])


@shared_task
def notify_teacher_new_submission(submission_id: str):
    from apps.notifications.models import Notification

    from .models import Submission

    s = Submission.objects.filter(pk=submission_id).select_related("assignment").first()
    if not s:
        return
    Notification.objects.create(
        recipient=s.assignment.teacher,
        sender=s.student,
        type=Notification.Type.SYSTEM,
        title="New submission",
        body=f"Submission for {s.assignment.title}",
        action_url="/teacher/grades",
    )
