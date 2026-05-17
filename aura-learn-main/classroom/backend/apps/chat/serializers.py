from rest_framework import serializers

from .models import ChatRoom, Message


class ChatRoomSerializer(serializers.ModelSerializer):
    label = serializers.SerializerMethodField()

    class Meta:
        model = ChatRoom
        fields = ("id", "type", "course", "created_at", "name", "members", "label")
        read_only_fields = ("created_at", "label")

    def get_label(self, obj):
        request = self.context.get("request")
        if obj.type != ChatRoom.Type.DIRECT or not request or not request.user.is_authenticated:
            return obj.name or ""
        for m in obj.members.all():
            if m.pk != request.user.pk:
                return m.full_name or m.username or m.email or str(m.pk)
        return obj.name or ""


class MessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = (
            "id",
            "room",
            "sender",
            "sender_id",
            "content",
            "file",
            "message_type",
            "sent_at",
            "is_deleted",
            "edited_at",
        )
        read_only_fields = ("room", "sender", "sender_id", "sent_at", "is_deleted", "edited_at")

    def get_sender_id(self, obj):
        return str(obj.sender_id) if obj.sender_id else None
