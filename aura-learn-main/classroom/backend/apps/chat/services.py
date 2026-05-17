"""In-app notifications via dedicated chat rooms + WebSocket fan-out."""

from __future__ import annotations

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from apps.chat.models import ChatRoom, Message
from apps.users.models import CustomUser as User

ALERT_ROOM_PREFIX = "mentora:alerts:"


def broadcast_chat_message(msg: Message) -> None:
    """Push a chat message to WebSocket subscribers (no-op if channel layer unavailable)."""
    layer = get_channel_layer()
    if not layer:
        return
    payload = {
        "id": msg.id,
        "sender_id": str(msg.sender_id),
        "content": msg.content,
        "sent_at": msg.sent_at.isoformat(),
        "message_type": msg.message_type,
    }
    async_to_sync(layer.group_send)(
        f"chat_{msg.room_id}",
        {"type": "chat.message", "payload": payload},
    )


def _get_or_create_alert_room(user):
    name = f"{ALERT_ROOM_PREFIX}{user.pk}"
    room = ChatRoom.objects.filter(type=ChatRoom.Type.GROUP, name=name).first()
    if room:
        if not room.members.filter(pk=user.pk).exists():
            room.members.add(user)
        return room
    room = ChatRoom.objects.create(type=ChatRoom.Type.GROUP, name=name)
    room.members.add(user)
    return room


def _pick_sender(actor):
    if actor and getattr(actor, "is_authenticated", False):
        return actor
    return (
        User.objects.filter(role=User.Role.ADMIN).order_by("date_joined").first()
        or User.objects.order_by("date_joined").first()
    )


def post_user_alert_message(*, user, text: str, actor=None) -> Message | None:
    """Persist a SYSTEM message in the user's private alerts room."""
    if not user or not getattr(user, "pk", None):
        return None
    sender = _pick_sender(actor)
    if not sender:
        return None
    room = _get_or_create_alert_room(user)
    msg = Message.objects.create(
        room=room,
        sender=sender,
        content=text,
        message_type=Message.MessageType.SYSTEM,
    )
    layer = get_channel_layer()
    if layer:
        payload = {
            "id": msg.id,
            "sender_id": str(sender.pk),
            "content": msg.content,
            "sent_at": msg.sent_at.isoformat(),
            "message_type": msg.message_type,
        }
        async_to_sync(layer.group_send)(
            f"chat_{room.pk}",
            {"type": "chat.message", "payload": payload},
        )
        async_to_sync(layer.group_send)(
            f"user_{user.pk}",
            {
                "type": "push_notification",
                "payload": {
                    "title": "Уведомление",
                    "body": text[:500],
                    "kind": "account",
                },
            },
        )
    return msg


def notify_user_blocked(user, *, actor, blocked: bool) -> None:
    notify_account_status_change(
        user,
        actor=actor,
        old_status=None,
        new_status="BLOCKED" if blocked else "ACTIVE",
    )


def notify_user_soft_deleted(user, *, actor) -> None:
    notify_account_status_change(user, actor=actor, old_status=None, new_status="DELETED")


def notify_account_status_change(user, *, actor, old_status, new_status: str) -> None:
    from apps.users.models import CustomUser

    messages = {
        CustomUser.AccountStatus.BLOCKED: (
            "Ваша учётная запись была заблокирована администратором. "
            "Доступ к платформе ограничен. Если это ошибка, обратитесь в поддержку."
        ),
        CustomUser.AccountStatus.INACTIVE: (
            "Ваш аккаунт переведён в статус «Неактивен». Доступ к функциям платформы приостановлен."
        ),
        CustomUser.AccountStatus.DELETED: (
            "Ваша учётная запись удалена (логическое удаление). Доступ к платформе закрыт. "
            "Для восстановления обратитесь к администратору."
        ),
        CustomUser.AccountStatus.ACTIVE: (
            "Статус вашей учётной записи изменён на «Активен». Снова доступен полный доступ к платформе."
        ),
    }
    text = messages.get(new_status)
    if text:
        post_user_alert_message(user=user, actor=actor, text=text)