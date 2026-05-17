"""Sync Django is_active with account_status."""

from .models import CustomUser


def apply_account_status(user: CustomUser, status: str) -> None:
    user.account_status = status
    user.is_active = status == CustomUser.AccountStatus.ACTIVE


def status_from_legacy(*, is_active: bool, account_status: str | None = None) -> str:
    if account_status in CustomUser.AccountStatus.values:
        return account_status
    return CustomUser.AccountStatus.ACTIVE if is_active else CustomUser.AccountStatus.BLOCKED
