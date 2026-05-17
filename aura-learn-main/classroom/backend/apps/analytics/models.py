from django.db import models


class CourseAnalyticsSnapshot(models.Model):
    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="analytics_snapshots")
    captured_at = models.DateTimeField(auto_now_add=True)
    enrollments_count = models.PositiveIntegerField(default=0)
    completions_count = models.PositiveIntegerField(default=0)
    average_progress = models.FloatField(default=0)
    payload = models.JSONField(default=dict, blank=True)
