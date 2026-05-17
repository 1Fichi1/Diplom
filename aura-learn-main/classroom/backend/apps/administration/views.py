import logging
import re

from django.conf import settings
from django.core.mail import send_mail
from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import generics, serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.assignments.models import Submission
from apps.courses.models import Category, Course
from apps.courses.serializers import CategorySerializer, CourseListSerializer, CourseWriteSerializer
from apps.notifications.models import GlobalNotification
from apps.notifications.tasks import send_broadcast_notification
from apps.users.models import CustomUser
from apps.users.prefetch import with_user_course_prefetches
from apps.users.serializers import AdminUserCreateSerializer, AdminUserUpdateSerializer, UserSerializer
from core.permissions import IsAdmin

from .models import AdminSettings, FlaggedContent, SupportTicket, SystemLog, TicketMessage
from .serializers import (
    AdminSettingsSerializer,
    FlaggedContentSerializer,
    SupportTicketSerializer,
    SystemLogSerializer,
)


def log_admin(request, action: str, description: str = "", data=None):
    SystemLog.objects.create(
        user=request.user if request.user.is_authenticated else None,
        action=action,
        description=description,
        ip_address=request.META.get("REMOTE_ADDR"),
        user_agent=request.META.get("HTTP_USER_AGENT", "")[:500],
        data=data or {},
    )


class AdminUserListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdmin]

    def get_queryset(self):
        qs = with_user_course_prefetches(CustomUser.objects.all()).order_by("-date_joined")
        role = (self.request.query_params.get("role") or "").upper().strip()
        if role in {c[0] for c in CustomUser.Role.choices}:
            qs = qs.filter(role=role)
        return qs

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AdminUserCreateSerializer
        return UserSerializer

    def list(self, request, *args, **kwargs):
        log_admin(request, "admin.users.list")
        return super().list(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        ser = self.get_serializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        log_admin(request, "admin.users.create", str(user.id))
        user = with_user_course_prefetches(CustomUser.objects.filter(pk=user.pk)).get()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class AdminAllUsersListView(AdminUserListCreateView):
    """GET /api/users — unpaginated list for admin console."""

    pagination_class = None
    http_method_names = ["get", "head", "options", "trace"]


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = with_user_course_prefetches(CustomUser.objects.all())
    permission_classes = [IsAdmin]
    lookup_field = "pk"

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return AdminUserUpdateSerializer
        return UserSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        prev_status = getattr(instance, "account_status", CustomUser.AccountStatus.ACTIVE)
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        refreshed = with_user_course_prefetches(CustomUser.objects.filter(pk=instance.pk)).get()
        log_admin(request, "admin.users.patch", str(refreshed.id))
        new_status = getattr(refreshed, "account_status", CustomUser.AccountStatus.ACTIVE)
        if prev_status != new_status:
            from apps.chat.services import notify_account_status_change

            notify_account_status_change(refreshed, actor=request.user, old_status=prev_status, new_status=new_status)
        return Response(UserSerializer(refreshed).data)

    def perform_destroy(self, instance):
        from apps.chat.services import notify_user_soft_deleted
        from apps.users.account_status import apply_account_status

        notify_user_soft_deleted(instance, actor=self.request.user)
        apply_account_status(instance, CustomUser.AccountStatus.DELETED)
        instance.save(update_fields=["account_status", "is_active"])


class AdminBulkActionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request):
        log_admin(request, "admin.users.bulk", data=request.data)
        return Response({"detail": "ok"})


class AdminRolesView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        return Response({"roles": [c[0] for c in CustomUser.Role.choices]})

    def post(self, request):
        return Response(status=501)


class AdminCourseWriteSerializer(CourseWriteSerializer):
    teacher_id = serializers.UUIDField(write_only=True, required=False)

    class Meta(CourseWriteSerializer.Meta):
        fields = tuple(CourseWriteSerializer.Meta.fields) + ("teacher_id",)


class AdminCourseListView(generics.ListCreateAPIView):
    queryset = Course.objects.all().select_related("teacher", "category")
    permission_classes = [IsAdmin]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AdminCourseWriteSerializer
        return CourseListSerializer

    def create(self, request, *args, **kwargs):
        ser = self.get_serializer(data=request.data)
        ser.is_valid(raise_exception=True)
        teacher_id = ser.validated_data.pop("teacher_id", None)
        teacher = (
            CustomUser.objects.filter(id=teacher_id, role=CustomUser.Role.TEACHER).first()
            if teacher_id
            else None
        )
        course = ser.save(teacher=teacher or request.user)
        log_admin(request, "admin.course.create", str(course.id))
        return Response(CourseListSerializer(course).data, status=status.HTTP_201_CREATED)


class AdminCourseDetailView(generics.RetrieveUpdateDestroyAPIView):
    lookup_field = "slug"
    queryset = Course.objects.all().select_related("teacher", "category")
    permission_classes = [IsAdmin]

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return AdminCourseWriteSerializer
        return CourseListSerializer

    def update(self, request, *args, **kwargs):
        partial = request.method == "PATCH"
        instance = self.get_object()
        ser = self.get_serializer(instance, data=request.data, partial=partial)
        ser.is_valid(raise_exception=True)
        teacher_id = ser.validated_data.pop("teacher_id", None)
        if teacher_id:
            teacher = CustomUser.objects.filter(
                id=teacher_id, role=CustomUser.Role.TEACHER
            ).first()
            if teacher:
                ser.save(teacher=teacher)
            else:
                ser.save()
        else:
            ser.save()
        log_admin(request, "admin.course.update", str(instance.id))
        return Response(CourseListSerializer(instance).data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        cid = str(instance.id)
        instance.delete()
        log_admin(request, "admin.course.delete", cid)
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminCourseSuspendView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, slug):
        c = Course.objects.get(slug=slug)
        c.status = Course.Status.SUSPENDED
        c.save(update_fields=["status"])
        log_admin(request, "admin.course.suspend", str(c.id))
        return Response({"detail": "ok"})


class AdminCategoryViewSet(generics.ListCreateAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdmin]


class AdminCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdmin]


class AdminLogsView(generics.ListAPIView):
    queryset = SystemLog.objects.all().select_related("user")
    serializer_class = SystemLogSerializer
    permission_classes = [IsAdmin]


class AdminTicketsView(generics.ListAPIView):
    queryset = SupportTicket.objects.all()
    serializer_class = SupportTicketSerializer
    permission_classes = [IsAdmin]


class AdminTicketReplyView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        t = SupportTicket.objects.get(pk=pk)
        TicketMessage.objects.create(ticket=t, author=request.user, body=request.data.get("body", ""))
        return Response({"detail": "ok"})


class AdminTicketPatchView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, pk):
        t = SupportTicket.objects.get(pk=pk)
        if "status" in request.data:
            t.status = request.data["status"]
        if "priority" in request.data:
            t.priority = request.data["priority"]
        if "assigned_to_id" in request.data:
            t.assigned_to_id = request.data["assigned_to_id"] or None
        t.save()
        return Response(SupportTicketSerializer(t).data)


class AdminFlaggedListView(generics.ListAPIView):
    queryset = FlaggedContent.objects.all()
    serializer_class = FlaggedContentSerializer
    permission_classes = [IsAdmin]


class AdminFlaggedReviewView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        f = FlaggedContent.objects.get(pk=pk)
        f.status = request.data.get("status", FlaggedContent.Status.APPROVED)
        f.reviewed_by = request.user
        from django.utils import timezone

        f.reviewed_at = timezone.now()
        f.save()
        return Response(FlaggedContentSerializer(f).data)


class AdminBroadcastView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request):
        gn = GlobalNotification.objects.create(
            created_by=request.user,
            title=request.data.get("title", ""),
            body=request.data.get("body", ""),
            target_role=request.data.get("target_role") or "",
        )
        send_broadcast_notification.delay(gn.id)
        log_admin(request, "admin.broadcast", gn.title)
        return Response({"id": gn.id}, status=201)


class AdminSettingsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        s, _ = AdminSettings.objects.get_or_create(pk=1)
        return Response(AdminSettingsSerializer(s).data)

    def patch(self, request):
        s, _ = AdminSettings.objects.get_or_create(pk=1)
        ser = AdminSettingsSerializer(s, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        log_admin(request, "admin.settings.patch")
        return Response(ser.data)


class AdminCoursesCountView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        count = Course.objects.filter(status=Course.Status.PUBLISHED).count()
        return Response({"count": count})


class AdminUsersCountView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        students = CustomUser.objects.filter(role=CustomUser.Role.STUDENT).count()
        teachers = CustomUser.objects.filter(role=CustomUser.Role.TEACHER).count()
        admins = CustomUser.objects.filter(role=CustomUser.Role.ADMIN).count()
        return Response(
            {
                "students": students,
                "teachers": teachers,
                "admins": admins,
                "count": students + teachers + admins,
            }
        )


class AdminTicketsCountView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        return Response({"count": SupportTicket.objects.count()})


class AdminSubmissionsByDayView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        try:
            days = max(1, min(60, int(request.query_params.get("days", "7"))))
        except ValueError:
            days = 7
        since = timezone.now() - timezone.timedelta(days=days - 1)
        qs = (
            Submission.objects.filter(submitted_at__gte=since)
            .annotate(day=TruncDate("submitted_at"))
            .values("day")
            .annotate(count=Count("id"))
            .order_by("day")
        )
        by_day = {str(x["day"]): x["count"] for x in qs}
        out = []
        for idx in range(days):
            d = (since + timezone.timedelta(days=idx)).date()
            out.append({"day": d.isoformat(), "count": by_day.get(d.isoformat(), 0)})
        return Response({"items": out})


logger = logging.getLogger(__name__)
_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class GuestContactCreateView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = ()

    def post(self, request):
        try:
            name = (request.data.get("name") or "").strip()
            email = (request.data.get("email") or "").strip().lower()
            subject = (request.data.get("subject") or "").strip()
            message = (request.data.get("message") or "").strip()
            if not name or not email or not message:
                return Response(
                    {"error": "Имя, email и сообщение обязательны"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not _EMAIL_RE.match(email):
                return Response({"error": "Неверный формат email"}, status=status.HTTP_400_BAD_REQUEST)

            subj = subject or f"Обращение от {name}"
            SupportTicket.objects.create(
                created_by=None,
                guest_name=name,
                guest_email=email,
                subject=subj,
                initial_body=message,
                status=SupportTicket.Status.OPEN,
            )

            to_addr = getattr(settings, "CONTACT_NOTIFICATION_EMAIL", None) or "fichisun@gmail.com"
            try:
                send_mail(
                    subject=f"[Mentora] Новое обращение от {name}",
                    message=f"От: {name}\nEmail: {email}\n\nСообщение:\n{message}",
                    from_email=getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@classroom.local"),
                    recipient_list=[to_addr],
                    fail_silently=True,
                )
            except Exception as exc:
                logger.exception("Contact form email failed: %s", exc)

            return Response({"success": True, "message": "Сообщение отправлено"})
        except Exception as exc:
            logger.exception("POST /api/contact error: %s", exc)
            return Response(
                {"error": "Ошибка при отправке сообщения"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
