from rest_framework import serializers

from apps.users.models import CustomUser

from .models import CommunityEvent, CommunityEventRegistration


class CommunityEventWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunityEvent
        fields = ("title", "description", "location", "start_datetime")


class CommunityEventRegistrationSerializer(serializers.ModelSerializer):
    student_id = serializers.UUIDField(source="student.id", read_only=True)
    username = serializers.CharField(source="student.username", read_only=True)
    full_name = serializers.CharField(source="student.full_name", read_only=True)
    first_name = serializers.CharField(source="student.first_name", read_only=True)
    last_name = serializers.CharField(source="student.last_name", read_only=True)
    joined_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = CommunityEventRegistration
        fields = ("student_id", "username", "full_name", "first_name", "last_name", "joined_at")


class CommunityEventReadSerializer(serializers.ModelSerializer):
    attendee_count = serializers.IntegerField(read_only=True)
    is_registered = serializers.SerializerMethodField()
    registrations = serializers.SerializerMethodField()
    organizer_name = serializers.SerializerMethodField()

    class Meta:
        model = CommunityEvent
        fields = (
            "id",
            "title",
            "description",
            "location",
            "start_datetime",
            "created_at",
            "updated_at",
            "attendee_count",
            "is_registered",
            "registrations",
            "organizer_name",
        )

    def get_is_registered(self, obj):
        return bool(getattr(obj, "_student_registered", False))

    def get_organizer_name(self, obj):
        u = getattr(obj, "created_by", None)
        if not u:
            return ""
        name = (getattr(u, "full_name", None) or "").strip()
        if name:
            return name
        un = (getattr(u, "username", None) or "").strip()
        if un:
            return un
        return (getattr(u, "email", None) or "").strip()

    def get_registrations(self, obj):
        r = self.context.get("request")
        if not r or not r.user.is_authenticated:
            return []
        role = getattr(r.user, "role", None)
        if role not in (CustomUser.Role.ADMIN, CustomUser.Role.MODERATOR) and not getattr(
            r.user, "is_superuser", False
        ) and not getattr(r.user, "is_staff", False):
            return []
        regs = list(obj.registrations.all())
        return CommunityEventRegistrationSerializer(regs, many=True).data
