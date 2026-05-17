from celery import shared_task
from django.utils import timezone

from apps.courses.models import Course, Enrollment

from .models import CourseAnalyticsSnapshot


@shared_task
def update_user_streaks():
    from apps.users.models import CustomUser

    CustomUser.objects.all().update(streak_days=0)


@shared_task
def compute_course_analytics_all():
    for course in Course.objects.filter(status=Course.Status.PUBLISHED):
        compute_course_analytics.delay(str(course.id))


@shared_task
def compute_course_analytics(course_id: str):
    course = Course.objects.filter(pk=course_id).first()
    if not course:
        return
    enrollments = Enrollment.objects.filter(course=course)
    total = enrollments.count()
    completed = enrollments.filter(status=Enrollment.Status.COMPLETED).count()
    avg_progress = 0.0
    if total:
        avg_progress = sum(e.progress_percent for e in enrollments) / total
    CourseAnalyticsSnapshot.objects.create(
        course=course,
        enrollments_count=total,
        completions_count=completed,
        average_progress=avg_progress,
        payload={"computed_at": timezone.now().isoformat()},
    )
