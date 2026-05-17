from django.db.models import QuerySet


class PrefetchCourseMixin:
    course_select_related = ("teacher", "category")

    def get_course_queryset(self) -> QuerySet:
        from apps.courses.models import Course

        return Course.objects.select_related(*self.course_select_related).prefetch_related(
            "tags"
        )
