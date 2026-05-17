from django.conf import settings
from django.db import models
from django.utils import timezone


class Assignment(models.Model):
    class SubmissionType(models.TextChoices):
        TEXT = "TEXT", "Text"
        FILE = "FILE", "File"
        BOTH = "BOTH", "Both"

    class GradingType(models.TextChoices):
        PASS_FAIL = "PASS_FAIL", "Pass / fail"
        SCORE = "SCORE", "Score 0–100"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ACTIVE = "ACTIVE", "Active"
        CLOSED = "CLOSED", "Closed"

    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="assignments")
    teacher = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assignments_created"
    )
    title = models.CharField(max_length=255)
    instructions = models.TextField(blank=True)
    due_date = models.DateTimeField(null=True, blank=True, db_index=True)
    max_points = models.DecimalField(max_digits=8, decimal_places=2, default=100)
    allow_late_submission = models.BooleanField(default=False)
    late_penalty_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    submission_type = models.CharField(
        max_length=10, choices=SubmissionType.choices, default=SubmissionType.BOTH
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    private_comment = models.TextField(
        blank=True,
        help_text="Visible only to course teachers and admins.",
    )
    student_notes = models.TextField(
        blank=True,
        help_text="Notes visible to enrolled students alongside the assignment.",
    )
    grading_type = models.CharField(
        max_length=20,
        choices=GradingType.choices,
        default=GradingType.SCORE,
    )
    instruction_attachment_url = models.URLField(max_length=2000, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["course", "status"])]

    def __str__(self):
        return self.title


class Rubric(models.Model):
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name="rubrics")
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.title


class RubricCriterion(models.Model):
    rubric = models.ForeignKey(Rubric, on_delete=models.CASCADE, related_name="criteria")
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    max_points = models.DecimalField(max_digits=8, decimal_places=2, default=0)


class Submission(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = "SUBMITTED", "Submitted"
        UNDER_REVIEW = "UNDER_REVIEW", "Under review"
        GRADED = "GRADED", "Graded"
        RETURNED = "RETURNED", "Returned"

    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name="submissions")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="submissions"
    )
    text_content = models.TextField(blank=True)
    file = models.FileField(upload_to="submissions/", blank=True, null=True)
    submitted_at = models.DateTimeField(auto_now_add=True, db_index=True)
    is_late = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.SUBMITTED)
    student_comment = models.TextField(
        blank=True,
        help_text="Private note from student to teacher; not visible to other students.",
    )

    class Meta:
        unique_together = ("assignment", "student")
        indexes = [models.Index(fields=["assignment", "student"])]

    def save(self, *args, **kwargs):
        effective = self.submitted_at or timezone.now()
        dd = self.assignment.due_date
        self.is_late = bool(dd and effective > dd)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.student_id} / {self.assignment_id}"


class SubmissionAttachment(models.Model):
    """Historical file uploads for a submission (append-only)."""

    submission = models.ForeignKey(
        Submission, on_delete=models.CASCADE, related_name="attachment_history"
    )
    file_url = models.URLField(max_length=2000)
    file_name = models.CharField(max_length=255, blank=True)
    file_type = models.CharField(max_length=120, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["uploaded_at", "id"]


class Grade(models.Model):
    submission = models.OneToOneField(Submission, on_delete=models.CASCADE, related_name="grade")
    graded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="grades_given"
    )
    points_earned = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    feedback = models.TextField(blank=True)
    graded_at = models.DateTimeField(auto_now_add=True)
    rubric_scores = models.JSONField(default=dict, blank=True)
