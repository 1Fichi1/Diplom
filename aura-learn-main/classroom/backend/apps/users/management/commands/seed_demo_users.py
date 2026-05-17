from django.core.management.base import BaseCommand

from apps.users.models import CustomUser


class Command(BaseCommand):
    help = "Creates fixed demo accounts: admin, teacher, student (for local testing)."

    def handle(self, *args, **options):
        specs = [
            ("admin@classroom.com", "admin123", CustomUser.Role.ADMIN, "admin_demo", True),
            ("teacher@classroom.com", "teacher123", CustomUser.Role.TEACHER, "teacher_demo", False),
            ("student@classroom.com", "student123", CustomUser.Role.STUDENT, "student_demo", False),
        ]
        for email, password, role, uname, is_staff in specs:
            if CustomUser.objects.filter(email=email).exists():
                self.stdout.write(self.style.WARNING(f"Skip existing: {email}"))
                continue
            CustomUser.objects.create_user(
                email=email,
                password=password,
                username=uname,
                full_name=uname.title(),
                role=role,
                is_verified=True,
                is_staff=is_staff,
                is_superuser=role == CustomUser.Role.ADMIN,
            )
            self.stdout.write(self.style.SUCCESS(f"Created {email} ({role})"))
