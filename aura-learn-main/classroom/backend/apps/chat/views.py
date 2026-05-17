from django.db import transaction
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import CustomUser
from core.permissions import IsStaffMessaging

from .models import ChatRoom, Message, MessageRead
from .serializers import ChatRoomSerializer, MessageSerializer
from .services import broadcast_chat_message


class ChatRoomListCreateView(generics.ListCreateAPIView):
    serializer_class = ChatRoomSerializer

    def get_queryset(self):
        return ChatRoom.objects.filter(members=self.request.user).prefetch_related("members").distinct()

    def perform_create(self, serializer):
        room = serializer.save()
        room.members.add(self.request.user)
        extra = self.request.data.get("members") or []
        if extra:
            room.members.add(*extra)


class ChatRoomDetailView(generics.RetrieveAPIView):
    serializer_class = ChatRoomSerializer

    def get_queryset(self):
        return ChatRoom.objects.filter(members=self.request.user).prefetch_related("members").distinct()


class ChatMessageListCreateView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        room_id = self.kwargs["room_id"]
        if not ChatRoom.objects.filter(pk=room_id, members=self.request.user).exists():
            raise permissions.PermissionDenied()
        return Message.objects.filter(room_id=room_id, is_deleted=False).select_related("sender")

    def perform_create(self, serializer):
        from apps.users.models import CustomUser

        if getattr(self.request.user, "account_status", CustomUser.AccountStatus.ACTIVE) != CustomUser.AccountStatus.ACTIVE:
            raise permissions.PermissionDenied("Account is not active")
        room = ChatRoom.objects.get(pk=self.kwargs["room_id"])
        if not room.members.filter(pk=self.request.user.id).exists():
            raise permissions.PermissionDenied()
        msg = serializer.save(sender=self.request.user, room=room)
        broadcast_chat_message(msg)


class ChatMessageDeleteView(generics.DestroyAPIView):
    queryset = Message.objects.all()
    lookup_field = "pk"

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])


class ChatRoomReadView(APIView):
    def post(self, request, room_id):
        MessageRead.objects.filter(user=request.user, message__room_id=room_id).delete()
        for msg in Message.objects.filter(room_id=room_id).order_by("-sent_at")[:50]:
            MessageRead.objects.get_or_create(message=msg, user=request.user)
        return Response({"detail": "ok"})


class ChatDirectEnsureView(APIView):
    """Find or create a 1:1 DIRECT room with another user (staff only)."""

    permission_classes = [permissions.IsAuthenticated, IsStaffMessaging]

    def post(self, request):
        uid = request.data.get("user_id") or request.data.get("userId")
        if not uid:
            return Response({"detail": "user_id required"}, status=status.HTTP_400_BAD_REQUEST)
        other = get_object_or_404(CustomUser, pk=uid)
        if other.pk == request.user.pk:
            return Response({"detail": "cannot chat with self"}, status=status.HTTP_400_BAD_REQUEST)
        if not getattr(other, "is_active", True):
            return Response({"detail": "user inactive"}, status=status.HTTP_400_BAD_REQUEST)

        qs = (
            ChatRoom.objects.filter(type=ChatRoom.Type.DIRECT, members=request.user)
            .annotate(_mc=Count("members", distinct=True))
            .filter(_mc=2)
        )
        for room in qs.prefetch_related("members"):
            ids = {m.pk for m in room.members.all()}
            if ids == {request.user.pk, other.pk}:
                return Response(ChatRoomSerializer(room).data)

        a, b = sorted([str(request.user.pk), str(other.pk)])
        name = f"dm:{a}:{b}"
        with transaction.atomic():
            room = ChatRoom.objects.create(type=ChatRoom.Type.DIRECT, name=name)
            room.members.add(request.user, other)
        return Response(ChatRoomSerializer(room).data, status=status.HTTP_201_CREATED)
