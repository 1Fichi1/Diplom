from django.db import transaction
from django.utils import timezone

from apps.materials.models import Lesson, LessonCompletion

from .models import Enrollment


def refresh_enrollment_progress(enrollment_id) -> None:
    with transaction.atomic():
        enrollment = Enrollment.objects.select_for_update().get(pk=enrollment_id)
        prev_progress = enrollment.progress_percent
        prev_status = enrollment.status
        total = Lesson.objects.filter(
            section__course=enrollment.course,
            section__is_published=True,
            is_published=True,
        ).count()
        if total == 0:
            pct = 0.0
        else:
            done = LessonCompletion.objects.filter(
                student=enrollment.student, lesson__section__course=enrollment.course
            ).count()
            pct = round(100.0 * done / total, 2)
        new_status = prev_status
        completed_at = enrollment.completed_at
        if pct >= 100.0 and prev_status == Enrollment.Status.ACTIVE:
            new_status = Enrollment.Status.COMPLETED
            completed_at = completed_at or timezone.now()
        if pct == prev_progress and new_status == prev_status:
            return
        enrollment.progress_percent = pct
        enrollment.status = new_status
        enrollment.completed_at = completed_at
        enrollment.save(update_fields=["progress_percent", "status", "completed_at"])
        if (
            prev_status != Enrollment.Status.COMPLETED
            and enrollment.status == Enrollment.Status.COMPLETED
            and not enrollment.certificate_issued
        ):
            from apps.certificates.tasks import generate_certificate_pdf

            generate_certificate_pdf.delay(str(enrollment.id))
