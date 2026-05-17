import logging
import random
import string

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.db.models import Q
from django.core.cache import cache
from django.core.mail import send_mail
from django.utils.decorators import method_decorator
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from django_ratelimit.decorators import ratelimit
from rest_framework import generics, permissions, serializers, status, views
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .authentication import EmailTokenObtainPairSerializer
from .email_norm import normalize_user_email
from .models import CustomUser
from .prefetch import with_user_course_prefetches
from .otp import set_email_otp, verify_email_otp
from .serializers import (
    EmailVerifySerializer,
    PasswordResetConfirmSerializer,
    PasswordResetSerializer,
    PublicRegisterSerializer,
    RecoveryCodeSerializer,
    RecoveryResetSerializer,
    RecoveryVerifySerializer,
    UserSerializer,
    UserUpdateSerializer,
)
from .tasks import build_password_reset_token, send_password_reset_email, send_verification_email
from core.permissions import IsStaffMessaging, IsTeacherOrAdmin

logger = logging.getLogger(__name__)


@method_decorator(ratelimit(key="ip", rate="60/m", method="POST"), name="post")
class LoginView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except serializers.ValidationError as e:
            code = e.detail.get("code") if isinstance(e.detail, dict) else None
            if isinstance(code, list) and code and str(code[0]) == "account_inactive":
                return Response(
                    {
                        "detail": "account_inactive",
                        "error": "Ваш аккаунт заблокирован. Обратитесь к администратору.",
                        "error_en": "Your account is blocked. Contact the administrator.",
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )
            raise
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class LogoutView(views.APIView):
    def post(self, request):
        try:
            refresh = request.data.get("refresh")
            token = RefreshToken(refresh)
            token.blacklist()
        except Exception:
            pass
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return with_user_course_prefetches(CustomUser.objects.filter(pk=self.request.user.pk)).get()

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return UserUpdateSerializer
        return UserSerializer

    def destroy(self, request, *args, **kwargs):
        try:
            password = request.data.get("password")
            if not password or not isinstance(password, str):
                return Response(
                    {"error": "password required"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user = self.get_object()
            if not user.check_password(password):
                return Response({"error": "Неверный пароль"}, status=status.HTTP_401_UNAUTHORIZED)
            user.delete()
            return Response({"success": True}, status=status.HTTP_200_OK)
        except Exception:
            return Response(
                {"error": "Failed to delete account"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class EmailVerifyView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        ser = EmailVerifySerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = CustomUser.objects.filter(email=ser.validated_data["email"]).first()
        if not user:
            return Response({"detail": "Invalid email"}, status=400)
        if verify_email_otp(str(user.id), ser.validated_data["code"]):
            user.is_verified = True
            user.save(update_fields=["is_verified"])
            return Response({"detail": "Verified"})
        return Response({"detail": "Invalid or expired code"}, status=400)


class EmailResendView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = normalize_user_email(request.data.get("email") or "")
        user = CustomUser.objects.filter(email=email).first() if email else None
        if not user:
            return Response({"detail": "ok"})
        code = set_email_otp(str(user.id))
        send_verification_email.delay(str(user.id), code)
        return Response({"detail": "ok"})


class PasswordResetRequestView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        if not getattr(settings, "PASSWORD_RESET_ENABLED", False):
            return Response(
                {"detail": "Password reset is temporarily disabled."},
                status=status.HTTP_403_FORBIDDEN,
            )
        ser = PasswordResetSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = CustomUser.objects.filter(email=ser.validated_data["email"]).first()
        if user:
            uid, token = build_password_reset_token(user)
            send_password_reset_email.delay(str(user.id), token, uid)
        return Response({"detail": "If the email exists, instructions were sent."})


class PasswordResetConfirmView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        if not getattr(settings, "PASSWORD_RESET_ENABLED", False):
            return Response(
                {"detail": "Password reset is temporarily disabled."},
                status=status.HTTP_403_FORBIDDEN,
            )
        ser = PasswordResetConfirmSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            uid = force_str(urlsafe_base64_decode(ser.validated_data["uid"]))
            user = CustomUser.objects.get(pk=uid)
        except (CustomUser.DoesNotExist, ValueError, TypeError):
            return Response({"detail": "Invalid uid"}, status=400)
        if not default_token_generator.check_token(user, ser.validated_data["token"]):
            return Response({"detail": "Invalid token"}, status=400)
        user.set_password(ser.validated_data["new_password"])
        user.save()
        return Response({"detail": "Password updated"})


@method_decorator(ratelimit(key="ip", rate="30/h", method="POST"), name="post")
class PublicRegisterView(views.APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        ser = PublicRegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        refresh = EmailTokenObtainPairSerializer.get_token(user)
        return Response(
            {"access": str(refresh.access_token), "refresh": str(refresh)},
            status=status.HTTP_201_CREATED,
        )


@method_decorator(ratelimit(key="ip", rate="20/h", method="POST"), name="post")
class RecoveryCodeRequestView(views.APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        ser = RecoveryCodeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"]
        user = CustomUser.objects.filter(email=email).first()
        if not user:
            return Response({"detail": "not_found"}, status=status.HTTP_404_NOT_FOUND)
        code = "".join(random.choices(string.digits, k=6))
        cache.set(f"mentora_recovery:{email}", code, timeout=600)
        subject = "[Mentora] Код восстановления пароля"
        body = (
            f"Ваш код: {code}\n\n"
            "Код действителен 10 минут.\n"
            "Если вы не запрашивали сброс пароля, проигнорируйте это письмо."
        )
        try:
            send_mail(
                subject=subject,
                message=body,
                from_email=getattr(settings, "DEFAULT_FROM_EMAIL", None) or "noreply@classroom.local",
                recipient_list=[email],
                fail_silently=False,
            )
        except Exception:
            logger.exception("Recovery email send failed for %s", email)
            cache.delete(f"mentora_recovery:{email}")
            return Response(
                {"detail": "email_send_failed"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response({"detail": "ok"})


@method_decorator(ratelimit(key="ip", rate="60/h", method="POST"), name="post")
class RecoveryCodeVerifyView(views.APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        ser = RecoveryVerifySerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"]
        code = ser.validated_data["code"]
        expected = cache.get(f"mentora_recovery:{email}")
        if not expected or expected != code:
            return Response({"detail": "invalid_code"}, status=status.HTTP_400_BAD_REQUEST)
        cache.set(f"mentora_recovery_ok:{email}", "1", timeout=600)
        return Response({"detail": "ok"})


@method_decorator(ratelimit(key="ip", rate="30/h", method="POST"), name="post")
class RecoveryPasswordResetView(views.APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        ser = RecoveryResetSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"]
        code = ser.validated_data["code"]
        expected = cache.get(f"mentora_recovery:{email}")
        if not expected or expected != code:
            return Response({"detail": "invalid_code"}, status=status.HTTP_400_BAD_REQUEST)
        user = CustomUser.objects.filter(email=email).first()
        if not user:
            return Response({"detail": "not_found"}, status=status.HTTP_404_NOT_FOUND)
        user.set_password(ser.validated_data["new_password"])
        user.save()
        cache.delete(f"mentora_recovery:{email}")
        cache.delete(f"mentora_recovery_ok:{email}")
        return Response({"detail": "password_updated"})


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = with_user_course_prefetches(CustomUser.objects.all())
    serializer_class = UserSerializer
    lookup_field = "pk"

    def get_permissions(self):
        from core.permissions import IsOwnerOrAdmin

        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated(), IsOwnerOrAdmin()]

    def get_object(self):
        obj = super().get_object()
        self.check_object_permissions(self.request, obj)
        return obj


class UserProfileView(generics.RetrieveAPIView):
    queryset = with_user_course_prefetches(CustomUser.objects.all())
    serializer_class = UserSerializer
    lookup_field = "pk"
    permission_classes = [permissions.IsAuthenticated]


class UserActivityView(views.APIView):
    def get(self, request, pk):
        return Response({"events": []})


class TeacherStudentDirectoryView(generics.ListAPIView):
    """All students (for enrollment pickers); teachers and admins only."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsTeacherOrAdmin]
    pagination_class = None

    def get_queryset(self):
        qs = CustomUser.objects.filter(role=CustomUser.Role.STUDENT).order_by(
            "full_name", "username", "email"
        )
        q = (self.request.query_params.get("q") or "").strip()
        if q:
            qs = qs.filter(
                Q(full_name__icontains=q)
                | Q(username__icontains=q)
                | Q(email__icontains=q)
            )
        return with_user_course_prefetches(qs)[:500]


class StaffUserDirectoryView(generics.ListAPIView):
    """Search any active user except self (for staff DMs and pickers)."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsStaffMessaging]
    pagination_class = None

    def get_queryset(self):
        q = (self.request.query_params.get("q") or "").strip()
        qs = CustomUser.objects.filter(is_active=True).exclude(pk=self.request.user.pk)
        if q:
            qs = qs.filter(
                Q(full_name__icontains=q)
                | Q(username__icontains=q)
                | Q(email__icontains=q)
            )
        return with_user_course_prefetches(qs.order_by("full_name", "email"))[:80]
