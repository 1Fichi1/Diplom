from typing import Any

from django.contrib.auth import authenticate
from django.contrib.auth.models import update_last_login
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.settings import api_settings

from .email_norm import normalize_user_email


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        attrs = dict(attrs)
        uf = self.username_field
        raw = attrs.get(uf)
        if raw:
            attrs[uf] = normalize_user_email(str(raw))
        authenticate_kwargs = {
            uf: attrs[uf],
            "password": attrs["password"],
        }
        try:
            authenticate_kwargs["request"] = self.context["request"]
        except KeyError:
            pass

        self.user = authenticate(**authenticate_kwargs)
        if self.user is None:
            raise AuthenticationFailed(
                "No active account found with the given credentials",
                "no_active_account",
            )
        from .models import CustomUser

        st = getattr(self.user, "account_status", CustomUser.AccountStatus.ACTIVE)
        if st != CustomUser.AccountStatus.ACTIVE or not self.user.is_active:
            raise serializers.ValidationError({"code": ["account_inactive"], "account_status": [st]})

        refresh = self.get_token(self.user)
        data = {"refresh": str(refresh), "access": str(refresh.access_token)}
        if api_settings.UPDATE_LAST_LOGIN:
            update_last_login(None, self.user)
        return data

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["email"] = user.email
        return token
