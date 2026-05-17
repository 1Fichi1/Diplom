import json
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.contrib.auth.models import AnonymousUser
from django.utils import timezone
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.tokens import AccessToken

from apps.chat.models import ChatRoom, Message
from apps.users.models import CustomUser


@database_sync_to_async
def get_user_from_token(token: str):
    try:
        access = AccessToken(token)
        uid = access["user_id"]
        return CustomUser.objects.get(pk=uid)
    except (InvalidToken, CustomUser.DoesNotExist, KeyError):
        return AnonymousUser()


@database_sync_to_async
def user_in_chat_room(room_id, user):
    return ChatRoom.objects.filter(pk=room_id, members=user).exists()


@database_sync_to_async
def save_message(room_id, user, content):
    room = ChatRoom.objects.get(pk=room_id)
    return Message.objects.create(room=room, sender=user, content=content)


@database_sync_to_async
def touch_last_seen(user):
    CustomUser.objects.filter(pk=user.pk).update(last_seen=timezone.now())


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = self.scope["url_route"]["kwargs"]["room_id"]
        try:
            self.room_pk = int(self.room_id)
        except ValueError:
            await self.close()
            return
        query = parse_qs(self.scope.get("query_string", b"").decode())
        token = (query.get("token") or [None])[0]
        self.user = await get_user_from_token(token) if token else AnonymousUser()
        if not self.user.is_authenticated:
            await self.close()
            return
        if getattr(self.user, "account_status", "ACTIVE") != "ACTIVE":
            await self.close()
            return
        if not await user_in_chat_room(self.room_pk, self.user):
            await self.close()
            return
        self.group = f"chat_{self.room_pk}"
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept()
        await self.channel_layer.group_send(
            self.group,
            {"type": "chat.system", "event": "user_joined", "user_id": str(self.user.pk)},
        )

    async def disconnect(self, code):
        if getattr(self, "group", None):
            await self.channel_layer.group_discard(self.group, self.channel_name)
        if getattr(self, "user", None) and self.user.is_authenticated:
            await touch_last_seen(self.user)

    async def receive(self, text_data=None, bytes_data=None):
        data = json.loads(text_data or "{}")
        if data.get("type") == "typing":
            await self.channel_layer.group_send(
                self.group,
                {"type": "chat.typing", "user_id": str(self.user.pk)},
            )
            return
        if data.get("type") == "message":
            msg = await save_message(self.room_pk, self.user, data.get("content", ""))
            await self.channel_layer.group_send(
                self.group,
                {
                    "type": "chat.message",
                    "payload": {
                        "id": msg.id,
                        "sender_id": str(self.user.pk),
                        "content": msg.content,
                        "sent_at": msg.sent_at.isoformat(),
                    },
                },
            )

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({"type": "new_message", "data": event["payload"]}))

    async def chat_typing(self, event):
        await self.send(text_data=json.dumps({"type": "typing", "user_id": event["user_id"]}))

    async def chat_system(self, event):
        await self.send(text_data=json.dumps({"type": event.get("event"), "user_id": event.get("user_id")}))


class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        query = parse_qs(self.scope.get("query_string", b"").decode())
        token = (query.get("token") or [None])[0]
        self.user = await get_user_from_token(token) if token else AnonymousUser()
        if not self.user.is_authenticated:
            await self.close()
            return
        self.group = f"user_{self.user.pk}"
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        if getattr(self, "group", None):
            await self.channel_layer.group_discard(self.group, self.channel_name)

    async def push_notification(self, event):
        await self.send(text_data=json.dumps({"type": "new_notification", **event["payload"]}))


class PresenceConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        query = parse_qs(self.scope.get("query_string", b"").decode())
        token = (query.get("token") or [None])[0]
        self.user = await get_user_from_token(token) if token else AnonymousUser()
        if not self.user.is_authenticated:
            await self.close()
            return
        self.group = "presence_global"
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept()
        await self.channel_layer.group_send(
            self.group,
            {"type": "presence.event", "event": "user_online", "user_id": str(self.user.pk)},
        )

    async def disconnect(self, code):
        if getattr(self, "group", None):
            await self.channel_layer.group_discard(self.group, self.channel_name)
        if getattr(self, "user", None) and self.user.is_authenticated:
            await touch_last_seen(self.user)
            await self.channel_layer.group_send(
                self.group,
                {"type": "presence.event", "event": "user_offline", "user_id": str(self.user.pk)},
            )

    async def presence_event(self, event):
        await self.send(
            text_data=json.dumps({"type": event["event"], "user_id": event.get("user_id")})
        )
