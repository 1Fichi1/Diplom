from django.conf import settings
from django.db import models


class Event(models.Model):
    class Type(models.TextChoices):
        ASSIGNMENT = "ASSIGNMENT", "Assignment"
        CLASS = "CLASS", "Class"
        EXAM = "EXAM", "Exam"
        PERSONAL = "PERSONAL", "Personal"
        HOLIDAY = "HOLIDAY", "Holiday"

    creator = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="events_created"
    )
    course = models.ForeignKey(
        "courses.Course", null=True, blank=True, on_delete=models.CASCADE, related_name="events"
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.PERSONAL)
    start_datetime = models.DateTimeField(db_index=True)
    end_datetime = models.DateTimeField(null=True, blank=True)
    is_recurring = models.BooleanField(default=False)
    recurrence_rule = models.JSONField(default=dict, blank=True)
    color = models.CharField(max_length=20, default="#3b82f6")
    location = models.CharField(max_length=255, blank=True)
    meeting_url = models.URLField(blank=True)
    attendees = models.ManyToManyField(
        settings.AUTH_USER_MODEL, blank=True, related_name="events_attending"
    )

    class Meta:
        ordering = ["start_datetime"]
        indexes = [models.Index(fields=["creator", "start_datetime"])]


class CommunityEvent(models.Model):
    """Campus / platform events (admin-managed, students can register)."""

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="community_events_created",
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    location = models.CharField(max_length=255)
    start_datetime = models.DateTimeField(db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["start_datetime"]


class StudyGroupScheduleSlot(models.Model):
    """Weekly timetable for a study group (admin / group editor managed; replaces external site import)."""

    study_group = models.ForeignKey(
        "courses.StudyGroup", on_delete=models.CASCADE, related_name="schedule_slots"
    )
    weekday = models.PositiveSmallIntegerField(
        help_text="0=Monday … 6=Sunday",
        db_index=True,
    )
    slot_index = models.PositiveSmallIntegerField(help_text="Lesson period number (1-based)", db_index=True)
    subject = models.CharField(max_length=255)
    teacher_name = models.CharField(max_length=255, blank=True)
    room = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["weekday", "slot_index"]
        constraints = [
            models.UniqueConstraint(
                fields=["study_group", "weekday", "slot_index"],
                name="uniq_studygroup_weekday_slot",
            )
        ]


class CommunityEventRegistration(models.Model):
    event = models.ForeignKey(
        CommunityEvent, on_delete=models.CASCADE, related_name="registrations"
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="community_event_regs"
    )
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["event", "student"],
                name="uniq_community_event_student",
            )
        ]
        ordering = ["joined_at"]
