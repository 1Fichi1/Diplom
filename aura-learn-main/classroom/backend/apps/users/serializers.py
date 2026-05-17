from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.courses.models import Enrollment
from core.utils import sanitize_html

from .account_status import apply_account_status
from .email_norm import normalize_user_email
from .models import CustomUser, UserSettings


class UserSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSettings
        fields = (
            "email_notifications",
            "push_notifications",
            "marketing_emails",
            "profile_visibility",
            "two_factor_enabled",
        )


class AdminUserCreateSerializer(serializers.ModelSerializer):
    """Admin-only user creation (no public self-registration)."""

    password = serializers.CharField(write_only=True, validators=[validate_password])
    role = serializers.ChoiceField(choices=[c[0] for c in CustomUser.Role.choices])

    class Meta:
        model = CustomUser
        fields = ("email", "username", "full_name", "password", "role")

    def validate_email(self, value):
        return normalize_user_email(value)

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = CustomUser(**validated_data, is_verified=True)
        user.set_password(password)
        user.save()
        return user


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    account_status = serializers.ChoiceField(
        choices=[c[0] for c in CustomUser.AccountStatus.choices],
        required=False,
    )

    class Meta:
        model = CustomUser
        fields = (
            "username",
            "full_name",
            "role",
            "is_verified",
            "is_staff",
            "account_status",
        )

    def validate_username(self, value):
        if not value:
            return value
        un = str(value).strip()
        qs = CustomUser.objects.filter(username__iexact=un)
        if getattr(self, "instance", None) is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Этот логин уже занят")
        return un

    def update(self, instance, validated_data):
        st = validated_data.pop("account_status", None)
        if st is not None:
            apply_account_status(instance, st)
        had_full_name = "full_name" in validated_data
        instance = super().update(instance, validated_data)
        if had_full_name:
            raw = (instance.full_name or "").strip()
            parts = raw.split(None, 1) if raw else []
            instance.first_name = (parts[0] if parts else "")[:150]
            instance.last_name = ((parts[1] if len(parts) > 1 else "") or "")[:150]
            instance.save(update_fields=["first_name", "last_name"])
        return instance


class UserSerializer(serializers.ModelSerializer):
    settings = serializers.SerializerMethodField()
    study_groups = serializers.SerializerMethodField()
    account_status = serializers.SerializerMethodField()
    enrolled_courses = serializers.SerializerMethodField()
    teaching_courses = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = (
            "id",
            "email",
            "username",
            "first_name",
            "last_name",
            "full_name",
            "cover_image",
            "bio",
            "role",
            "is_verified",
            "language",
            "theme",
            "streak_days",
            "timezone",
            "date_joined",
            "settings",
            "study_groups",
            "account_status",
            "enrolled_courses",
            "teaching_courses",
        )
        read_only_fields = ("id", "email", "role", "is_verified", "date_joined")

    def get_settings(self, obj):
        s, _ = UserSettings.objects.get_or_create(user=obj)
        return UserSettingsSerializer(s).data

    def get_study_groups(self, obj):
        if getattr(obj, "role", None) != CustomUser.Role.STUDENT:
            return []
        return [{"id": str(g.id), "name": g.name} for g in obj.study_groups.all().order_by("name")]

    def get_account_status(self, obj):
        st = getattr(obj, "account_status", None)
        if st in CustomUser.AccountStatus.values:
            return st
        return CustomUser.AccountStatus.ACTIVE if getattr(obj, "is_active", True) else CustomUser.AccountStatus.BLOCKED

    def get_enrolled_courses(self, obj):
        if getattr(obj, "role", None) != CustomUser.Role.STUDENT:
            return []
        rows = []
        for en in obj.enrollments.all():
            if en.status != Enrollment.Status.ACTIVE:
                continue
            rows.append(
                {
                    "id": str(en.course_id),
                    "title": en.course.title,
                    "status": en.course.status,
                }
            )
        return rows

    def get_teaching_courses(self, obj):
        return [
            {"id": str(c.id), "title": c.title, "status": c.status}
            for c in obj.courses_teaching.all().order_by("-created_at")
        ]


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = (
            "first_name",
            "last_name",
            "full_name",
            "bio",
            "language",
            "theme",
            "timezone",
            "username",
        )

    def validate_bio(self, value):
        return sanitize_html(value)

    def update(self, instance, validated_data):
        fn = validated_data.get("first_name", instance.first_name or "")
        ln = validated_data.get("last_name", instance.last_name or "")
        if "first_name" in validated_data or "last_name" in validated_data:
            merged = f"{str(fn).strip()} {str(ln).strip()}".strip()
            if merged:
                validated_data.setdefault("full_name", merged)
        return super().update(instance, validated_data)


class EmailVerifySerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(max_length=6, min_length=6)

    def validate_email(self, value):
        return normalize_user_email(value)


class PasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return normalize_user_email(value)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, validators=[validate_password])


class PublicRegisterSerializer(serializers.Serializer):
    """Self-service registration — students only (role is never taken from client)."""

    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    username = serializers.RegexField(r"^[\w]+$", min_length=3, max_length=150)
    password = serializers.CharField(write_only=True, validators=[validate_password])

    def validate(self, attrs):
        email = normalize_user_email(attrs["email"])
        attrs["email"] = email
        if CustomUser.objects.filter(email=email).exists():
            raise serializers.ValidationError({"email": ["exists"]})
        un = attrs["username"].strip()
        if CustomUser.objects.filter(username__iexact=un).exists():
            raise serializers.ValidationError({"username": ["taken"]})
        attrs["username"] = un
        return attrs

    def create(self, validated_data):
        fn = validated_data["first_name"].strip()
        ln = validated_data["last_name"].strip()
        user = CustomUser.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            username=validated_data["username"],
            full_name=f"{fn} {ln}".strip() or validated_data["username"],
            first_name=fn,
            last_name=ln,
            role=CustomUser.Role.STUDENT,
            is_verified=True,
        )
        UserSettings.objects.get_or_create(user=user)
        return user


class RecoveryCodeSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return normalize_user_email(value)


class RecoveryVerifySerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(min_length=6, max_length=6)

    def validate_email(self, value):
        return normalize_user_email(value)


class RecoveryResetSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(min_length=6, max_length=6)
    new_password = serializers.CharField(write_only=True, validators=[validate_password])

    def validate_email(self, value):
        return normalize_user_email(value)
