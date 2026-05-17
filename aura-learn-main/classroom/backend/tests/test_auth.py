import pytest
from rest_framework.test import APIClient

from apps.users.models import CustomUser


def _jwt_supported() -> bool:
    try:
        import jwt

        jwt.encode({"t": 1}, "k" * 32, algorithm="HS256")
    except Exception:
        return False
    return True


@pytest.mark.skipif(not _jwt_supported(), reason="PyJWT HS256 encode unavailable")
@pytest.mark.django_db
def test_create_user_and_login():
    CustomUser.objects.create_user(
        email="student@test.dev",
        password="ComplexPass123!",
        username="student1",
        full_name="Student One",
        role=CustomUser.Role.STUDENT,
        is_verified=True,
    )
    client = APIClient()
    r2 = client.post(
        "/api/auth/login/",
        {"email": "student@test.dev", "password": "ComplexPass123!"},
        format="json",
    )
    assert r2.status_code == 200
    assert "access" in r2.data


@pytest.mark.django_db
def test_password_reset_disabled():
    client = APIClient()
    r = client.post("/api/auth/password/reset/", {"email": "anyone@example.com"}, format="json")
    assert r.status_code == 403
    assert r.data.get("detail")

    r2 = client.post(
        "/api/auth/password/reset/confirm/",
        {"uid": "MQ", "token": "x", "new_password": "NewComplexPass123!"},
        format="json",
    )
    assert r2.status_code == 403
