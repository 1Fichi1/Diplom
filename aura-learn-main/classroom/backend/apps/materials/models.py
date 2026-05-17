from django.conf import settings
from django.db import models


class Section(models.Model):
    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="sections")
    title = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=0, db_index=True)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class Lesson(models.Model):
    class Type(models.TextChoices):
        VIDEO = "VIDEO", "Video"
        TEXT = "TEXT", "Text"
        PDF = "PDF", "Pdf"
        QUIZ = "QUIZ", "Quiz"
        LINK = "LINK", "Link"

    section = models.ForeignKey(Section, on_delete=models.CASCADE, related_name="lessons")
    title = models.CharField(max_length=255)
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.TEXT)
    content = models.TextField(blank=True)
    video_url = models.URLField(blank=True)
    file = models.FileField(upload_to="lessons/files/", blank=True, null=True)
    attachment_url = models.URLField(
        max_length=2000,
        blank=True,
        help_text="Optional file link from upload flow (PDF/DOCX/images/ZIP/video).",
    )
    duration_minutes = models.PositiveIntegerField(default=0)
    order = models.PositiveIntegerField(default=0, db_index=True)
    is_published = models.BooleanField(default=True)
    is_free_preview = models.BooleanField(default=False)
    private_comment = models.TextField(
        blank=True,
        help_text="Visible only to course teachers and admins.",
    )
    student_notes = models.TextField(
        blank=True,
        help_text="Notes visible to enrolled students (e.g. instructions, links).",
    )

    class Meta:
        ordering = ["order", "id"]
        indexes = [models.Index(fields=["section", "is_published"])]

    def __str__(self):
        return self.title


class LessonCompletion(models.Model):
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="lesson_completions"
    )
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE, related_name="completions")
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("student", "lesson")
        indexes = [models.Index(fields=["student", "lesson"])]
