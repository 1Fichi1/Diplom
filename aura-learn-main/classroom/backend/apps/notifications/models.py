from django.conf import settings
from django.db import models


class Notification(models.Model):
    class Type(models.TextChoices):
        ASSIGNMENT_DUE = "ASSIGNMENT_DUE", "Assignment due"
        GRADE_POSTED = "GRADE_POSTED", "Grade posted"
        NEW_MESSAGE = "NEW_MESSAGE", "New message"
        COURSE_UPDATE = "COURSE_UPDATE", "Course update"
        ENROLLMENT = "ENROLLMENT", "Enrollment"
        MENTION = "MENTION", "Mention"
        SYSTEM = "SYSTEM", "System"
        INVITE = "INVITE", "Invite"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications"
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="notifications_sent",
    )
    type = models.CharField(max_length=30, choices=Type.choices, default=Type.SYSTEM)
    title = models.CharField(max_length=255)
    body = models.TextField(blank=True)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    action_url = models.CharField(max_length=500, blank=True)
    data = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]


class GlobalNotification(models.Model):
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="global_notifications"
    )
    title = models.CharField(max_length=255)
    body = models.TextField()
    target_role = models.CharField(max_length=20, blank=True)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    is_sent = models.BooleanField(default=False)
