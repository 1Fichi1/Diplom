from rest_framework import serializers

from core.utils import sanitize_html

from .models import Forum, Reply, Thread, ThreadVote


class ForumSerializer(serializers.ModelSerializer):
    class Meta:
        model = Forum
        fields = ("id", "course", "title", "description", "order")


class ThreadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Thread
        fields = (
            "id",
            "forum",
            "author",
            "title",
            "body",
            "is_pinned",
            "is_locked",
            "is_deleted",
            "created_at",
            "updated_at",
            "views",
        )
        read_only_fields = ("author", "created_at", "updated_at", "views")

    def validate_body(self, v):
        return sanitize_html(v)


class ReplySerializer(serializers.ModelSerializer):
    class Meta:
        model = Reply
        fields = ("id", "thread", "author", "parent", "body", "is_deleted", "created_at")
        read_only_fields = ("author", "created_at")

    def validate_body(self, v):
        return sanitize_html(v)


class VoteSerializer(serializers.Serializer):
    value = serializers.IntegerField()
    thread = serializers.PrimaryKeyRelatedField(queryset=Thread.objects.all(), required=False)
    reply = serializers.PrimaryKeyRelatedField(queryset=Reply.objects.all(), required=False)
