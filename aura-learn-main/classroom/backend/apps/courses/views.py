from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Prefetch, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.calendar_events.models import Event
from apps.calendar_events.serializers import EventSerializer
from apps.materials.models import Section
from apps.materials.serializers import SectionSerializer
from apps.users.models import CustomUser
from core.permissions import (
    CanEditStudyGroupByPk,
    IsAdmin,
    IsCourseTeacher,
    IsStudyGroupEditor,
    IsTeacher,
    IsTeacherOrAdmin,
    user_can_manage_course,
)

from .models import Category, Course, CourseInvite, Enrollment, StudyGroup
from .serializers import (
    CategorySerializer,
    CourseAdminListSerializer,
    CourseAdminPatchSerializer,
    CourseInviteSerializer,
    CourseListSerializer,
    CourseWriteSerializer,
    EnrollmentSerializer,
    StudyGroupSerializer,
)


def _user_managers_course(user, course) -> bool:
    return user_can_manage_course(user, course)


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "pk"


def _annotate_course_list(qs):
    return qs.annotate(
        active_enrollment_count=Count(
            "enrollments",
            filter=Q(enrollments__status=Enrollment.Status.ACTIVE),
        )
    )


class CourseViewSet(viewsets.ModelViewSet):
    lookup_field = "slug"
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        base = Course.objects.select_related("teacher", "category").prefetch_related("tags")
        if self.action != "list":
            return base.prefetch_related(
                Prefetch(
                    "enrollments",
                    queryset=Enrollment.objects.filter(status=Enrollment.Status.ACTIVE),
                )
            )
        user = self.request.user
        if user.is_authenticated and getattr(user, "role", None) == "ADMIN":
            return _annotate_course_list(
                base.prefetch_related(
                    Prefetch(
                        "enrollments",
                        queryset=Enrollment.objects.filter(status=Enrollment.Status.ACTIVE),
                    )
                )
            ).order_by("-created_at")
        if user.is_authenticated and getattr(user, "role", None) == "TEACHER":
            return _annotate_course_list(
                base.filter(teacher=user).prefetch_related(
                    Prefetch(
                        "enrollments",
                        queryset=Enrollment.objects.filter(status=Enrollment.Status.ACTIVE),
                    )
                )
            ).order_by("-created_at")
        return base.filter(status=Course.Status.PUBLISHED).order_by("-created_at")

    def get_serializer_class(self):
        if self.action == "list" and self.request.user.is_authenticated and getattr(
            self.request.user, "role", None
        ) in ("ADMIN", "TEACHER"):
            return CourseAdminListSerializer
        if self.action in ("create", "update", "partial_update"):
            return CourseWriteSerializer
        return CourseListSerializer

    def get_permissions(self):
        if self.action == "list":
            return [permissions.AllowAny()]
        if self.action in ("create",):
            return [permissions.IsAuthenticated(), IsTeacherOrAdmin()]
        if self.action in ("update", "partial_update", "destroy", "publish", "invite", "members", "analytics"):
            return [permissions.IsAuthenticated(), IsCourseTeacher()]
        if self.action in ("enroll", "unenroll", "progress"):
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

    def perform_create(self, serializer):
        serializer.save(teacher=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        course = self.get_object()
        if course.status != Course.Status.PUBLISHED and course.teacher_id != request.user.id:
            if request.user.role != "ADMIN":
                return Response(status=404)
        serializer = self.get_serializer(course)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], permission_classes=[IsCourseTeacher])
    def publish(self, request, slug=None):
        course = self.get_object()
        course.status = Course.Status.PUBLISHED
        course.published_at = timezone.now()
        course.save(update_fields=["status", "published_at"])
        return Response(CourseListSerializer(course).data)

    @action(detail=True, methods=["post"])
    def enroll(self, request, slug=None):
        course = Course.objects.get(slug=slug)
        if course.enrollment_type == Course.EnrollmentType.INVITE:
            return Response({"detail": "Invite only"}, status=400)
        en, _ = Enrollment.objects.get_or_create(student=request.user, course=course)
        return Response(EnrollmentSerializer(en).data)

    @action(detail=True, methods=["post"])
    def unenroll(self, request, slug=None):
        course = Course.objects.get(slug=slug)
        Enrollment.objects.filter(student=request.user, course=course).delete()
        return Response(status=204)

    @action(detail=True, methods=["get"], permission_classes=[permissions.IsAuthenticated, IsCourseTeacher])
    def members(self, request, slug=None):
        course = self.get_object()
        ids = Enrollment.objects.filter(course=course, status=Enrollment.Status.ACTIVE).values_list(
            "student_id", flat=True
        )
        from apps.users.models import CustomUser
        from apps.users.serializers import UserSerializer

        users = CustomUser.objects.filter(id__in=ids)
        return Response(UserSerializer(users, many=True).data)

    @action(detail=True, methods=["post"], permission_classes=[IsCourseTeacher])
    def invite(self, request, slug=None):
        course = self.get_object()
        ser = CourseInviteSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        inv = CourseInvite.objects.create(
            course=course,
            email=ser.validated_data["email"],
            invited_by=request.user,
            expires_at=timezone.now() + timedelta(days=7),
        )
        return Response(CourseInviteSerializer(inv).data, status=201)

    @action(detail=True, methods=["get"])
    def progress(self, request, slug=None):
        course = Course.objects.get(slug=slug)
        en = Enrollment.objects.filter(student=request.user, course=course).first()
        if not en:
            return Response({"detail": "Not enrolled"}, status=404)
        return Response(EnrollmentSerializer(en).data)

    @action(detail=True, methods=["get"])
    def analytics(self, request, slug=None):
        from apps.analytics.models import CourseAnalyticsSnapshot

        course = self.get_object()
        if course.teacher_id != request.user.id and not (
            getattr(request.user, "role", None) == "ADMIN" or request.user.is_superuser
        ):
            raise PermissionDenied()
        snap = CourseAnalyticsSnapshot.objects.filter(course=course).order_by("-captured_at").first()
        data = (
            {
                "enrollments_count": snap.enrollments_count,
                "completions_count": snap.completions_count,
                "average_progress": snap.average_progress,
            }
            if snap
            else {}
        )
        return Response(data)

    def perform_destroy(self, instance):
        if not _user_managers_course(self.request.user, instance):
            raise PermissionDenied()
        instance.status = Course.Status.ARCHIVED
        instance.save(update_fields=["status", "updated_at"])


class CourseAdminHubDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Admin hub: GET/PATCH/DELETE by course UUID (not slug)."""

    permission_classes = [permissions.IsAuthenticated, IsAdmin]
    lookup_field = "pk"
    queryset = (
        Course.objects.all()
        .select_related("teacher", "category")
        .prefetch_related(
            "tags",
            Prefetch(
                "enrollments",
                queryset=Enrollment.objects.filter(status=Enrollment.Status.ACTIVE),
            ),
        )
    )

    def get_queryset(self):
        return _annotate_course_list(super().get_queryset())

    def get_serializer_class(self):
        return CourseAdminListSerializer

    def partial_update(self, request, *args, **kwargs):
        course = self.get_object()
        ser = CourseAdminPatchSerializer(data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        vd = ser.validated_data
        try:
            with transaction.atomic():
                if "title" in vd:
                    course.title = vd["title"]
                if "description" in vd:
                    course.description = vd["description"]
                if "status" in vd:
                    course.status = vd["status"]
                if "teacher_id" in vd and vd["teacher_id"] is not None:
                    teacher = CustomUser.objects.filter(
                        pk=vd["teacher_id"], role=CustomUser.Role.TEACHER
                    ).first()
                    if teacher:
                        course.teacher = teacher
                course.save()
                if "enrolled_student_ids" in vd:
                    desired = {str(x) for x in vd["enrolled_student_ids"]}
                    current = {
                        str(x)
                        for x in Enrollment.objects.filter(course=course).values_list(
                            "student_id", flat=True
                        )
                    }
                    to_remove = current - desired
                    to_add = desired - current
                    if to_remove:
                        Enrollment.objects.filter(course=course, student_id__in=to_remove).delete()
                    for sid in to_add:
                        st = CustomUser.objects.filter(pk=sid, role=CustomUser.Role.STUDENT).first()
                        if st:
                            Enrollment.objects.get_or_create(
                                student=st,
                                course=course,
                                defaults={"status": Enrollment.Status.ACTIVE},
                            )
            course.refresh_from_db()
            return Response(CourseAdminListSerializer(course).data)
        except Exception:
            return Response(
                {"error": "Failed to update course"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def perform_destroy(self, instance):
        instance.status = Course.Status.ARCHIVED
        instance.save(update_fields=["status", "updated_at"])


class StudyGroupListCreateView(generics.ListCreateAPIView):
    serializer_class = StudyGroupSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated(), IsTeacherOrAdmin()]

    def get_queryset(self):
        u = self.request.user
        base = StudyGroup.objects.all().prefetch_related("students")
        if not u.is_authenticated:
            return StudyGroup.objects.none()
        if getattr(u, "role", None) == "ADMIN" or getattr(u, "is_superuser", False):
            return base.order_by("-created_at")
        if getattr(u, "role", None) == "TEACHER":
            return base.filter(created_by=u).order_by("-created_at")
        # Students (and other roles): list all schedule groups to pick a timetable tab
        return base.order_by("name")

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class StudyGroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = StudyGroup.objects.all().prefetch_related("students")
    serializer_class = StudyGroupSerializer
    permission_classes = [permissions.IsAuthenticated, IsStudyGroupEditor]
    lookup_field = "pk"


class StudyGroupStudentAddView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated, CanEditStudyGroupByPk]

    def post(self, request, pk):
        try:
            group = get_object_or_404(StudyGroup, pk=pk)
            sid = request.data.get("studentId") or request.data.get("student_id")
            if not sid:
                return Response({"error": "studentId required"}, status=status.HTTP_400_BAD_REQUEST)
            student = get_object_or_404(CustomUser, pk=sid, role=CustomUser.Role.STUDENT)
            group.students.add(student)
            return Response(StudyGroupSerializer(group).data)
        except Exception:
            return Response(
                {"error": "Failed to add student"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class StudyGroupStudentRemoveView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated, CanEditStudyGroupByPk]

    def delete(self, request, pk, student_id):
        try:
            group = get_object_or_404(StudyGroup, pk=pk)
            group.students.remove(student_id)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception:
            return Response(
                {"error": "Failed to remove student"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class MyCoursesView(generics.ListAPIView):
    serializer_class = EnrollmentSerializer

    def get_queryset(self):
        return (
            Enrollment.objects.filter(student=self.request.user)
            .select_related("course", "course__teacher")
            .prefetch_related("course__tags")
        )


class TeacherCoursesView(generics.ListAPIView):
    serializer_class = CourseListSerializer
    permission_classes = [permissions.IsAuthenticated, IsTeacher]

    def get_queryset(self):
        return _annotate_course_list(
            Course.objects.filter(teacher=self.request.user).prefetch_related("tags")
        )


class TeacherStatsView(APIView):
    """Aggregated counts for the teacher dashboard."""

    permission_classes = [permissions.IsAuthenticated, IsTeacher]

    def get(self, request):
        from apps.assignments.models import Submission

        course_ids = list(
            Course.objects.filter(teacher=request.user).values_list("id", flat=True)
        )
        if not course_ids:
            return Response(
                {"total_students": 0, "active_courses": 0, "pending_submissions": 0}
            )
        total_students = (
            Enrollment.objects.filter(
                course_id__in=course_ids, status=Enrollment.Status.ACTIVE
            )
            .values("student_id")
            .distinct()
            .count()
        )
        active_courses = Course.objects.filter(
            id__in=course_ids, status=Course.Status.PUBLISHED
        ).count()
        pending_submissions = Submission.objects.filter(
            assignment__course_id__in=course_ids,
            status__in=[
                Submission.Status.SUBMITTED,
                Submission.Status.UNDER_REVIEW,
            ],
        ).count()
        return Response(
            {
                "total_students": total_students,
                "active_courses": active_courses,
                "pending_submissions": pending_submissions,
            }
        )


class TeacherRosterView(APIView):
    """Students enrolled in any course taught by the current teacher."""

    permission_classes = [permissions.IsAuthenticated, IsTeacher]

    def get(self, request):
        try:
            courses = Course.objects.filter(teacher=request.user)
            by_student: dict[str, dict] = {}
            for c in courses:
                for en in Enrollment.objects.filter(
                    course=c, status=Enrollment.Status.ACTIVE
                ).select_related("student").prefetch_related("student__study_groups"):
                    st = en.student
                    sid = str(st.id)
                    row = by_student.get(sid)
                    if not row:
                        row = {
                            "id": sid,
                            "full_name": st.full_name or st.username or st.email,
                            "username": st.username,
                            "courses": [],
                            "study_groups": [
                                {"id": str(g.id), "name": g.name}
                                for g in st.study_groups.all().order_by("name")
                            ],
                        }
                        by_student[sid] = row
                    row["courses"].append(
                        {"id": str(c.id), "title": c.title, "slug": c.slug}
                    )
            return Response(sorted(by_student.values(), key=lambda x: x["full_name"].lower()))
        except Exception:
            return Response(
                {"error": "Failed to load roster"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class TeacherAddStudentEnrollmentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug):
        course = get_object_or_404(Course, slug=slug)
        if not _user_managers_course(request.user, course):
            raise PermissionDenied()
        sid = request.data.get("studentId") or request.data.get("student_id")
        if not sid:
            return Response({"error": "studentId required"}, status=status.HTTP_400_BAD_REQUEST)
        student = get_object_or_404(CustomUser, pk=sid, role=CustomUser.Role.STUDENT)
        en, _ = Enrollment.objects.get_or_create(
            student=student,
            course=course,
            defaults={"status": Enrollment.Status.ACTIVE},
        )
        if en.status != Enrollment.Status.ACTIVE:
            en.status = Enrollment.Status.ACTIVE
            en.save(update_fields=["status"])
        return Response(EnrollmentSerializer(en).data, status=status.HTTP_201_CREATED)


class TeacherRemoveStudentEnrollmentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, slug, student_id):
        try:
            course = get_object_or_404(Course, slug=slug)
            if not _user_managers_course(request.user, course):
                raise PermissionDenied()
            deleted, _ = Enrollment.objects.filter(course=course, student_id=student_id).delete()
            if not deleted:
                return Response(status=status.HTTP_404_NOT_FOUND)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except PermissionDenied:
            raise
        except Exception:
            return Response(
                {"error": "Failed to remove enrollment"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class CourseSectionListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        return SectionSerializer

    def get_queryset(self):
        slug = self.kwargs["slug"]
        return Section.objects.filter(course__slug=slug).order_by("order")

    def perform_create(self, serializer):
        course = Course.objects.get(slug=self.kwargs["slug"])
        if course.teacher_id != self.request.user.id and self.request.user.role != "ADMIN":
            raise permissions.PermissionDenied()
        serializer.save(course=course)


class CourseSectionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SectionSerializer
    lookup_url_kwarg = "section_id"

    def get_queryset(self):
        return Section.objects.filter(course__slug=self.kwargs["slug"])

    def perform_update(self, serializer):
        section = serializer.instance
        if not _user_managers_course(self.request.user, section.course):
            raise permissions.PermissionDenied()
        serializer.save()

    def perform_destroy(self, instance):
        if not _user_managers_course(self.request.user, instance.course):
            raise permissions.PermissionDenied()
        instance.delete()


class SectionReorderView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug):
        course = Course.objects.get(slug=slug)
        if not _user_managers_course(request.user, course):
            raise permissions.PermissionDenied()
        order = request.data.get("order", [])
        for idx, sid in enumerate(order):
            Section.objects.filter(pk=sid, course=course).update(order=idx)
        return Response({"detail": "ok"})


class CourseScheduleView(generics.ListCreateAPIView):
    serializer_class = EventSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Event.objects.filter(course__slug=self.kwargs["slug"])

    def perform_create(self, serializer):
        course = Course.objects.get(slug=self.kwargs["slug"])
        if not _user_managers_course(self.request.user, course):
            raise permissions.PermissionDenied()
        serializer.save(creator=self.request.user, course=course)
