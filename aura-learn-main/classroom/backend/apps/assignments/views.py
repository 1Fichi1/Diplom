from decimal import Decimal

from django.db.models import Exists, OuterRef
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.courses.models import Course, Enrollment
from core.permissions import IsStudent, user_can_manage_course

from .models import Assignment, Grade, Submission, SubmissionAttachment
from .serializers import (
    AssignmentSerializer,
    GradeSerializer,
    SubmissionAttachmentSerializer,
    SubmissionSerializer,
    SubmissionStudentPatchSerializer,
)


class CourseAssignmentListCreateView(generics.ListCreateAPIView):
    serializer_class = AssignmentSerializer

    def get_queryset(self):
        slug = self.kwargs["slug"]
        qs = Assignment.objects.filter(course__slug=slug).select_related("course", "teacher")
        course = Course.objects.filter(slug=slug).first()
        if not course:
            return Assignment.objects.none()
        u = self.request.user
        if u.is_authenticated and user_can_manage_course(u, course):
            return qs
        return qs.filter(status=Assignment.Status.ACTIVE)

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        course = Course.objects.filter(slug=self.kwargs["slug"]).first()
        ctx["strip_private_assignment"] = not (
            course and user_can_manage_course(self.request.user, course)
        )
        return ctx

    def perform_create(self, serializer):
        course = Course.objects.get(slug=self.kwargs["slug"])
        if not user_can_manage_course(self.request.user, course):
            raise PermissionDenied()
        serializer.save(
            teacher=self.request.user,
            course=course,
            status=Assignment.Status.ACTIVE,
        )


class AssignmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Assignment.objects.select_related("course", "teacher")
    serializer_class = AssignmentSerializer
    lookup_field = "pk"

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        aid = self.kwargs.get("pk")
        course = None
        if aid:
            a = Assignment.objects.filter(pk=aid).select_related("course").first()
            if a:
                course = a.course
        ctx["strip_private_assignment"] = not (
            course and user_can_manage_course(self.request.user, course)
        )
        return ctx

    def perform_update(self, serializer):
        course = serializer.instance.course
        if not user_can_manage_course(self.request.user, course):
            raise PermissionDenied()
        serializer.save()

    def perform_destroy(self, instance):
        if not user_can_manage_course(self.request.user, instance.course):
            raise PermissionDenied()
        instance.delete()


class AssignmentSubmissionsListView(generics.ListAPIView):
    serializer_class = SubmissionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        aid = self.kwargs["pk"]
        assignment = Assignment.objects.select_related("course").get(pk=aid)
        if not user_can_manage_course(self.request.user, assignment.course):
            raise PermissionDenied()
        return (
            Submission.objects.filter(assignment_id=aid)
            .select_related("student", "assignment", "grade")
            .prefetch_related("attachment_history")
        )


class AssignmentSubmitView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        assignment = Assignment.objects.get(pk=pk)
        if not Enrollment.objects.filter(
            student=request.user, course=assignment.course, status=Enrollment.Status.ACTIVE
        ).exists():
            return Response({"detail": "Not enrolled"}, status=403)
        defaults = {"text_content": request.data.get("text_content", "")}
        uploaded = request.FILES.get("file")
        if uploaded:
            defaults["file"] = uploaded
        sub, _ = Submission.objects.update_or_create(
            assignment=assignment,
            student=request.user,
            defaults=defaults,
        )
        if uploaded and sub.file:
            file_url = request.build_absolute_uri(sub.file.url)
            SubmissionAttachment.objects.create(
                submission=sub,
                file_url=file_url,
                file_name=uploaded.name,
                file_type=getattr(uploaded, "content_type", "") or "",
            )
        sub.refresh_from_db()
        return Response(
            SubmissionSerializer(sub, context={"request": request}).data,
            status=201,
        )


class MySubmissionView(generics.RetrieveAPIView):
    serializer_class = SubmissionSerializer

    def get_object(self):
        return generics.get_object_or_404(
            Submission.objects.select_related("grade").prefetch_related("attachment_history"),
            assignment_id=self.kwargs["pk"],
            student=self.request.user,
        )


class SubmissionDetailView(generics.RetrieveUpdateAPIView):
    queryset = Submission.objects.select_related("assignment", "student", "grade").prefetch_related(
        "attachment_history"
    )
    serializer_class = SubmissionSerializer
    lookup_field = "pk"
    http_method_names = ["get", "patch", "head", "options"]

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return SubmissionStudentPatchSerializer
        return SubmissionSerializer

    def get_object(self):
        sub = generics.get_object_or_404(self.get_queryset(), pk=self.kwargs["pk"])
        user = self.request.user
        is_admin = getattr(user, "role", None) == "ADMIN" or getattr(user, "is_superuser", False)
        if (
            sub.student_id != user.id
            and sub.assignment.teacher_id != user.id
            and not is_admin
            and not user_can_manage_course(user, sub.assignment.course)
        ):
            raise PermissionDenied()
        return sub

    def partial_update(self, request, *args, **kwargs):
        submission = self.get_object()
        if submission.student_id != request.user.id:
            raise PermissionDenied()
        ser = SubmissionStudentPatchSerializer(submission, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(SubmissionSerializer(submission, context={"request": request}).data)


class SubmissionAttachmentCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def post(self, request, pk):
        submission = get_object_or_404(Submission, pk=pk)
        if submission.student_id != request.user.id:
            raise PermissionDenied()
        file_url = (request.data.get("file_url") or "").strip()
        if not file_url:
            return Response({"detail": "file_url required"}, status=400)
        file_name = (request.data.get("file_name") or "").strip() or "file"
        file_type = (request.data.get("file_type") or "").strip()
        row = SubmissionAttachment.objects.create(
            submission=submission,
            file_url=file_url[:2000],
            file_name=file_name[:255],
            file_type=file_type[:120],
        )
        return Response(SubmissionAttachmentSerializer(row).data, status=201)


class SubmissionGradeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        try:
            pk_int = int(pk)
        except (TypeError, ValueError):
            return Response({"error": "Invalid submission id"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            sub = (
                Submission.objects.select_related("assignment", "assignment__course", "grade")
                .prefetch_related("attachment_history")
                .get(pk=pk_int)
            )
        except Submission.DoesNotExist:
            return Response({"error": "Submission not found"}, status=status.HTTP_404_NOT_FOUND)

        if not user_can_manage_course(request.user, sub.assignment.course):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        assignment = sub.assignment
        feedback = (request.data.get("teacher_reply") or request.data.get("feedback") or "").strip()

        try:
            if assignment.grading_type == Assignment.GradingType.PASS_FAIL:
                if "passed" not in request.data:
                    return Response(
                        {"error": "Нужно указать зачёт или незачёт."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                raw_pf = request.data.get("passed")
                if isinstance(raw_pf, str):
                    passed_bool = raw_pf.strip().lower() in ("1", "true", "yes", "on")
                else:
                    passed_bool = bool(raw_pf)
                points = assignment.max_points if passed_bool else Decimal("0")
                rubric_scores = {"pass_fail": passed_bool}
            else:
                raw_pts = request.data.get("points_earned")
                if raw_pts is None or raw_pts == "":
                    return Response(
                        {"error": "Укажите балл."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                points = Decimal(str(raw_pts))
                maxp = assignment.max_points
                if points < 0 or points > maxp:
                    return Response(
                        {"error": f"Балл должен быть от 0 до {maxp}."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                rubric_scores = request.data.get("rubric_scores") or {}

            grade, _ = Grade.objects.update_or_create(
                submission=sub,
                defaults={
                    "graded_by": request.user,
                    "points_earned": points,
                    "feedback": feedback,
                    "rubric_scores": rubric_scores,
                },
            )
            sub.status = Submission.Status.GRADED
            sub.save(update_fields=["status"])
            sub.refresh_from_db()
            return Response(SubmissionSerializer(sub, context={"request": request}).data)
        except Exception as exc:
            return Response(
                {"error": "Не удалось сохранить оценку", "detail": str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class MySubmissionsView(generics.ListAPIView):
    serializer_class = SubmissionSerializer

    def get_queryset(self):
        return (
            Submission.objects.filter(student=self.request.user)
            .select_related("assignment", "grade")
            .prefetch_related("attachment_history")
        )


class StudentStatsView(APIView):
    """Counts for the student dashboard (e.g. active work not yet submitted)."""

    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get(self, request):
        try:
            course_ids = list(
                Enrollment.objects.filter(
                    student=request.user, status=Enrollment.Status.ACTIVE
                ).values_list("course_id", flat=True)
            )
            if not course_ids:
                return Response({"pending_assignments": 0})
            has_submission = Submission.objects.filter(
                assignment_id=OuterRef("pk"),
                student_id=request.user.id,
            )
            pending = (
                Assignment.objects.filter(
                    course_id__in=course_ids,
                    status=Assignment.Status.ACTIVE,
                )
                .exclude(Exists(has_submission))
                .count()
            )
            return Response({"pending_assignments": pending})
        except Exception as exc:
            return Response(
                {"error": "Failed to load student stats", "detail": str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class GradesListView(generics.ListAPIView):
    serializer_class = GradeSerializer

    def get_queryset(self):
        return Grade.objects.filter(submission__student=self.request.user).select_related(
            "submission",
            "submission__assignment",
            "submission__assignment__course",
        )


class TeacherGradebookView(generics.ListAPIView):
    serializer_class = SubmissionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        slug = self.kwargs["course_slug"]
        course = Course.objects.get(slug=slug)
        if not user_can_manage_course(self.request.user, course):
            raise PermissionDenied()
        return (
            Submission.objects.filter(assignment__course=course)
            .select_related("student", "assignment", "grade")
            .prefetch_related("attachment_history")
        )
