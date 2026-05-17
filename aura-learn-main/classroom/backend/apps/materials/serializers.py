from rest_framework import serializers

from .models import Lesson, Section


class SectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Section
        fields = ("id", "course", "title", "order", "is_published")


class LessonSerializer(serializers.ModelSerializer):
    completed = serializers.SerializerMethodField()

    class Meta:
        model = Lesson
        fields = (
            "id",
            "section",
            "title",
            "type",
            "content",
            "video_url",
            "file",
            "attachment_url",
            "duration_minutes",
            "order",
            "is_published",
            "is_free_preview",
            "completed",
            "private_comment",
            "student_notes",
        )

    def get_completed(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        from .models import LessonCompletion

        return LessonCompletion.objects.filter(student=request.user, lesson=obj).exists()

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if self.context.get("strip_private_comment"):
            data.pop("private_comment", None)
        return data
