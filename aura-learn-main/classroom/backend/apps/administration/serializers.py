from rest_framework import serializers

from .models import AdminSettings, FlaggedContent, SupportTicket, SystemLog, TicketMessage


class SystemLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemLog
        fields = ("id", "level", "action", "description", "user", "ip_address", "user_agent", "created_at", "data")


class TicketMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = TicketMessage
        fields = ("id", "ticket", "author", "body", "created_at")


class SupportTicketSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = (
            "id",
            "created_by",
            "guest_name",
            "guest_email",
            "initial_body",
            "assigned_to",
            "subject",
            "status",
            "priority",
            "created_at",
            "updated_at",
        )


class FlaggedContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = FlaggedContent
        fields = (
            "id",
            "reporter",
            "content_type",
            "object_id",
            "reason",
            "status",
            "reviewed_by",
            "reviewed_at",
        )


class AdminSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdminSettings
        fields = ("id", "site_name", "maintenance_mode", "allow_registration", "updated_at")
        read_only_fields = ("id", "updated_at")
