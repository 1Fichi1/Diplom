"""Reject API calls from users whose account is not ACTIVE."""

from django.http import JsonResponse

from apps.users.models import CustomUser


class ActiveAccountMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        u = getattr(request, "user", None)
        if u and u.is_authenticated:
            st = getattr(u, "account_status", CustomUser.AccountStatus.ACTIVE)
            if st != CustomUser.AccountStatus.ACTIVE:
                path = request.path or ""
                if request.method in ("GET", "HEAD", "OPTIONS") and (
                    path.startswith("/api/chat/rooms")
                    or path.startswith("/api/users/me")
                    or path.startswith("/api/auth/me")
                ):
                    return self.get_response(request)
                if path.startswith("/api/") and not path.startswith("/api/auth/"):
                    return JsonResponse(
                        {
                            "detail": "account_restricted",
                            "account_status": st,
                            "error": "Доступ к платформе ограничен. Проверьте чат с уведомлениями.",
                        },
                        status=403,
                    )
        return self.get_response(request)
