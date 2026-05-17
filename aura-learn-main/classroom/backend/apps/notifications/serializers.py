from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = (
            "id",
            "recipient",
            "sender",
            "type",
            "title",
            "body",
            "is_read",
            "created_at",
            "action_url",
            "data",
        )
        read_only_fields = ("recipient", "sender", "created_at")
