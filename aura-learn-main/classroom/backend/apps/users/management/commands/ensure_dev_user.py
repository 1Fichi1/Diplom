from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.users.models import CustomUser


class Command(BaseCommand):
    help = "Создаёт локального пользователя для входа (только при DEBUG)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            default="dev@classroom.local",
            help="Email (по умолчанию dev@classroom.local)",
        )
        parser.add_argument(
            "--password",
            default="DevPass123!",
            help="Пароль (по умолчанию DevPass123!)",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Команда доступна только при DEBUG=True (режим development).")

        email = options["email"].strip().lower()
        password = options["password"]

        if CustomUser.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f"Пользователь {email} уже есть — пропуск."))
            return

        CustomUser.objects.create_user(
            email=email,
            password=password,
            username=email.split("@")[0].replace(".", "_")[:150] or "devuser",
            full_name="Локальный тест",
            role=CustomUser.Role.STUDENT,
            is_verified=True,
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Создан пользователь:\n  email: {email}\n  пароль: {password}\n"
                "Войдите на фронте с этими данными (npm run dev + runserver)."
            )
        )
