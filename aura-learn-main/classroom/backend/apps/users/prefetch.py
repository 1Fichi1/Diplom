"""Shared queryset prefetches for user API serializers."""

from django.db.models import Prefetch

from apps.courses.models import Enrollment


def with_user_course_prefetches(queryset):
    return (
        queryset.prefetch_related("study_groups")
        .prefetch_related(
            Prefetch(
                "enrollments",
                queryset=Enrollment.objects.filter(
                    status=Enrollment.Status.ACTIVE
                ).select_related("course"),
            )
        )
        .prefetch_related("courses_teaching")
    )
