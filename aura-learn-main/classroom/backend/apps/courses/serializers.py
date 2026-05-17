from rest_framework import serializers

from apps.users.models import CustomUser

from .models import Category, Course, CourseInvite, Enrollment, StudyGroup, Tag


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ("id", "name", "slug")


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "slug", "icon", "description", "parent", "order")


class CourseListSerializer(serializers.ModelSerializer):
    teacher_name = serializers.CharField(source="teacher.full_name", read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    active_enrollment_count = serializers.SerializerMethodField()
    student_count = serializers.SerializerMethodField()
    teacher_count = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = (
            "id",
            "title",
            "slug",
            "description",
            "thumbnail",
            "banner_image",
            "teacher",
            "teacher_name",
            "category",
            "status",
            "visibility",
            "enrollment_type",
            "language",
            "level",
            "tags",
            "created_at",
            "updated_at",
            "published_at",
            "estimated_duration",
            "is_featured",
            "active_enrollment_count",
            "student_count",
            "teacher_count",
        )

    def get_active_enrollment_count(self, obj):
        if hasattr(obj, "active_enrollment_count") and obj.active_enrollment_count is not None:
            return int(obj.active_enrollment_count)
        return int(obj.enrollments.filter(status=Enrollment.Status.ACTIVE).count())

    def get_student_count(self, obj):
        return self.get_active_enrollment_count(obj)

    def get_teacher_count(self, obj):
        return 1 if obj.teacher_id else 0


class CourseAdminListSerializer(CourseListSerializer):
    """Admin course list/detail: includes roster fields for hub UI."""

    teacher_ids = serializers.SerializerMethodField()
    enrolled_student_ids = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = tuple(CourseListSerializer.Meta.fields) + ("teacher_ids", "enrolled_student_ids")

    def get_teacher_ids(self, obj):
        if obj.teacher_id:
            return [str(obj.teacher_id)]
        return []

    def get_enrolled_student_ids(self, obj):
        return [
            str(sid)
            for sid in obj.enrollments.filter(status=Enrollment.Status.ACTIVE).values_list(
                "student_id", flat=True
            )
        ]


class CourseAdminPatchSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255, required=False)
    description = serializers.CharField(required=False, allow_blank=True)
    status = serializers.ChoiceField(choices=[c[0] for c in Course.Status.choices], required=False)
    teacher_id = serializers.UUIDField(required=False, allow_null=True)
    enrolled_student_ids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
    )


class CourseWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = (
            "title",
            "slug",
            "description",
            "thumbnail",
            "banner_image",
            "category",
            "status",
            "visibility",
            "enrollment_type",
            "language",
            "level",
            "estimated_duration",
            "is_featured",
        )
        extra_kwargs = {
            "slug": {"required": False, "allow_blank": True},
        }


class EnrollmentSerializer(serializers.ModelSerializer):
    course = CourseListSerializer(read_only=True)

    class Meta:
        model = Enrollment
        fields = (
            "id",
            "course",
            "enrolled_at",
            "completed_at",
            "status",
            "progress_percent",
            "certificate_issued",
        )


class CourseInviteSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseInvite
        fields = ("id", "email", "token", "accepted", "created_at", "expires_at")
        read_only_fields = ("token", "accepted", "created_at")


class StudyGroupSerializer(serializers.ModelSerializer):
    student_ids = serializers.ListField(
        child=serializers.UUIDField(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = StudyGroup
        fields = (
            "id",
            "name",
            "description",
            "student_ids",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_by", "created_at", "updated_at")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["student_ids"] = [str(sid) for sid in instance.students.values_list("id", flat=True)]
        if instance.created_by_id:
            data["created_by"] = str(instance.created_by_id)
        else:
            data["created_by"] = None
        return data

    def create(self, validated_data):
        student_ids = validated_data.pop("student_ids", None)
        group = StudyGroup.objects.create(**validated_data)
        if student_ids is not None:
            students = CustomUser.objects.filter(id__in=student_ids, role=CustomUser.Role.STUDENT)
            group.students.set(students)
        return group

    def update(self, instance, validated_data):
        student_ids = validated_data.pop("student_ids", None)
        for k, v in validated_data.items():
            setattr(instance, k, v)
        instance.save()
        if student_ids is not None:
            students = CustomUser.objects.filter(id__in=student_ids, role=CustomUser.Role.STUDENT)
            instance.students.set(students)
        return instance
