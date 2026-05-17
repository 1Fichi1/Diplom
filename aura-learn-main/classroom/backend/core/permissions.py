from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsStudent(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and getattr(u, "role", None) == "STUDENT")


class IsTeacher(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and getattr(u, "role", None) == "TEACHER")


class IsTeacherOrAdmin(BasePermission):
    """Teacher or site admin (by role or superuser)."""

    def has_permission(self, request, view):
        u = request.user
        if not u or not u.is_authenticated:
            return False
        r = getattr(u, "role", None)
        return r in ("TEACHER", "ADMIN") or bool(getattr(u, "is_superuser", False))


class IsStaffMessaging(BasePermission):
    """Teacher, admin, moderator, or superuser — can open direct chats and user pickers."""

    def has_permission(self, request, view):
        u = request.user
        if not u or not u.is_authenticated:
            return False
        r = getattr(u, "role", None)
        return r in ("TEACHER", "ADMIN", "MODERATOR") or bool(getattr(u, "is_superuser", False))


class IsAdmin(BasePermission):
    """Site admin by role (not tied to Django is_staff — API uses role only)."""

    def has_permission(self, request, view):
        u = request.user
        if not u or not u.is_authenticated:
            return False
        return getattr(u, "role", None) == "ADMIN" or bool(getattr(u, "is_superuser", False))


class IsModerator(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and getattr(u, "role", None) == "MODERATOR")


class IsVerifiedUser(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and getattr(u, "is_verified", False))


class IsOwnerOrAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        if getattr(request.user, "role", None) == "ADMIN" or getattr(
            request.user, "is_superuser", False
        ):
            return True
        if hasattr(obj, "user_id"):
            return obj.user_id == request.user.id
        if hasattr(obj, "id") and obj.__class__.__name__ == request.user.__class__.__name__:
            return obj.id == request.user.id
        return getattr(obj, "pk", None) == getattr(request.user, "pk", None)


class IsCourseTeacher(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        if getattr(request.user, "role", None) == "ADMIN" or getattr(request.user, "is_superuser", False):
            return True
        course = getattr(obj, "course", obj)
        return course.teacher_id == request.user.id


class IsStudyGroupEditor(BasePermission):
    """Admin or teacher who created the study group."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        u = request.user
        if getattr(u, "role", None) == "ADMIN" or getattr(u, "is_superuser", False):
            return True
        if getattr(u, "role", None) == "TEACHER" and getattr(obj, "created_by_id", None) == u.id:
            return True
        return False


class CanEditStudyGroupByPk(BasePermission):
    """URL contains group pk — allow admin or group creator."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        pk = view.kwargs.get("pk")
        if not pk:
            return True
        from apps.courses.models import StudyGroup

        group = StudyGroup.objects.filter(pk=pk).first()
        if not group:
            return True
        return IsStudyGroupEditor().has_object_permission(request, view, group)


class IsEnrolledStudent(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        from apps.courses.models import Enrollment

        course = getattr(obj, "course", obj)
        return Enrollment.objects.filter(
            student=request.user, course=course, status="ACTIVE"
        ).exists()


class ReadOnly(BasePermission):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS


def user_can_manage_course(user, course) -> bool:
    """True if admin/superuser or the course's assigned teacher."""
    if not user or not user.is_authenticated:
        return False
    if getattr(user, "role", None) == "ADMIN" or getattr(user, "is_superuser", False):
        return True
    return getattr(course, "teacher_id", None) == user.id
