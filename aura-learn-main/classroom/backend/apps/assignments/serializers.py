from decimal import Decimal, InvalidOperation

from django.utils.dateparse import parse_datetime
from rest_framework import serializers

from core.permissions import user_can_manage_course
from core.utils import sanitize_html

from .models import Assignment, Grade, Rubric, RubricCriterion, Submission, SubmissionAttachment


class RubricCriterionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RubricCriterion
        fields = ("id", "rubric", "title", "description", "max_points")


class RubricSerializer(serializers.ModelSerializer):
    criteria = RubricCriterionSerializer(many=True, read_only=True)

    class Meta:
        model = Rubric
        fields = ("id", "assignment", "title", "description", "criteria")


class AssignmentSerializer(serializers.ModelSerializer):
    instruction_attachment_url = serializers.URLField(
        max_length=2000, required=False, allow_blank=True, default=""
    )

    class Meta:
        model = Assignment
        fields = (
            "id",
            "course",
            "teacher",
            "title",
            "instructions",
            "due_date",
            "max_points",
            "allow_late_submission",
            "late_penalty_percent",
            "submission_type",
            "status",
            "created_at",
            "private_comment",
            "student_notes",
            "grading_type",
            "instruction_attachment_url",
        )
        read_only_fields = ("teacher", "created_at", "course")

    def validate_instructions(self, v):
        return sanitize_html(v)

    def validate_due_date(self, value):
        if value in (None, ""):
            return None
        if isinstance(value, str):
            parsed = parse_datetime(value)
            if parsed is None:
                raise serializers.ValidationError("Invalid datetime format.")
            return parsed
        return value

    def validate(self, attrs):
        inst = self.instance
        gt = attrs.get("grading_type", inst.grading_type if inst else Assignment.GradingType.SCORE)
        mp_raw = attrs.get("max_points", inst.max_points if inst else None)

        if gt == Assignment.GradingType.SCORE:
            if mp_raw is None:
                raise serializers.ValidationError(
                    {"max_points": "Укажите максимальный балл (целое число > 0)."}
                )
            try:
                dec = Decimal(str(mp_raw))
            except (InvalidOperation, TypeError, ValueError) as exc:
                raise serializers.ValidationError({"max_points": "Некорректное число."}) from exc
            if dec != dec.to_integral_value() or dec < 1:
                raise serializers.ValidationError(
                    {"max_points": "Максимальный балл — целое число не меньше 1."}
                )
            if inst is None or "max_points" in attrs or "grading_type" in attrs:
                attrs["max_points"] = dec
        else:
            if inst is None or "grading_type" in attrs:
                attrs["max_points"] = Decimal("100")

        if "instruction_attachment_url" in attrs:
            v = attrs.get("instruction_attachment_url")
            if v is None or str(v).strip() == "":
                attrs["instruction_attachment_url"] = ""

        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if self.context.get("strip_private_assignment"):
            data.pop("private_comment", None)
        data["gradingType"] = data.get("grading_type")
        data["maxScore"] = data.get("max_points")
        return data


class GradeSerializer(serializers.ModelSerializer):
    passed = serializers.SerializerMethodField(read_only=True)
    assignment_id = serializers.IntegerField(source="submission.assignment_id", read_only=True)
    assignment_title = serializers.CharField(source="submission.assignment.title", read_only=True)
    course_slug = serializers.CharField(source="submission.assignment.course.slug", read_only=True)
    max_points = serializers.DecimalField(
        source="submission.assignment.max_points",
        max_digits=8,
        decimal_places=2,
        read_only=True,
    )

    class Meta:
        model = Grade
        fields = (
            "id",
            "submission",
            "assignment_id",
            "assignment_title",
            "course_slug",
            "max_points",
            "graded_by",
            "points_earned",
            "feedback",
            "graded_at",
            "rubric_scores",
            "passed",
        )
        read_only_fields = ("graded_by", "graded_at", "passed")

    def get_passed(self, obj):
        rs = obj.rubric_scores or {}
        if "pass_fail" in rs:
            return bool(rs.get("pass_fail"))
        return None


class SubmissionAttachmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubmissionAttachment
        fields = ("id", "file_url", "file_name", "file_type", "uploaded_at")
        read_only_fields = fields


class SubmissionStudentPatchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Submission
        fields = ("student_comment",)

    def to_internal_value(self, data):
        d = dict(data) if hasattr(data, "items") else dict(data)
        if "comment" in d and "student_comment" not in d:
            d["student_comment"] = d["comment"]
        return super().to_internal_value(d)


class SubmissionSerializer(serializers.ModelSerializer):
    grade = GradeSerializer(read_only=True, allow_null=True)
    attachment_history = SubmissionAttachmentSerializer(many=True, read_only=True)
    student = serializers.UUIDField(source="student_id", read_only=True)
    student_display = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Submission
        fields = (
            "id",
            "assignment",
            "student",
            "student_display",
            "text_content",
            "file",
            "submitted_at",
            "is_late",
            "status",
            "grade",
            "student_comment",
            "attachment_history",
        )
        read_only_fields = ("student", "submitted_at", "is_late", "status", "grade", "student_display")

    def get_student_display(self, obj):
        u = getattr(obj, "student", None)
        if not u:
            return None
        return {
            "id": str(u.id),
            "first_name": getattr(u, "first_name", "") or "",
            "last_name": getattr(u, "last_name", "") or "",
            "username": getattr(u, "username", "") or "",
            "full_name": getattr(u, "full_name", "") or "",
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            can = instance.student_id == request.user.id or user_can_manage_course(
                request.user, instance.assignment.course
            )
            if not can:
                data.pop("student_comment", None)
                data.pop("attachment_history", None)
        return data
