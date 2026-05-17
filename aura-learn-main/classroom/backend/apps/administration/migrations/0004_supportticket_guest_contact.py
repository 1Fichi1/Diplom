# Generated manually: guest contact -> support tickets, optional created_by.

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def copy_guest_contact_to_tickets(apps, schema_editor):
    Guest = apps.get_model("administration", "GuestContactMessage")
    Ticket = apps.get_model("administration", "SupportTicket")
    for g in Guest.objects.all():
        Ticket.objects.create(
            created_by=None,
            guest_name=g.guest_name,
            guest_email=g.guest_email,
            subject=g.subject or f"Обращение от {g.guest_name}",
            initial_body=g.message,
            status="OPEN" if g.status == "UNREAD" else "IN_PROGRESS",
            priority="MEDIUM",
        )


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("administration", "0003_guestcontactmessage"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="supportticket",
            name="guest_name",
            field=models.CharField(blank=True, default="", max_length=255),
        ),
        migrations.AddField(
            model_name="supportticket",
            name="guest_email",
            field=models.EmailField(blank=True, max_length=254, null=True),
        ),
        migrations.AddField(
            model_name="supportticket",
            name="initial_body",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AlterField(
            model_name="supportticket",
            name="created_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="tickets_created",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AlterField(
            model_name="supportticket",
            name="status",
            field=models.CharField(
                choices=[
                    ("OPEN", "Open"),
                    ("IN_PROGRESS", "In progress"),
                    ("RESOLVED", "Resolved"),
                    ("CLOSED", "Closed"),
                ],
                default="OPEN",
                max_length=20,
            ),
        ),
        migrations.RunPython(copy_guest_contact_to_tickets, noop_reverse),
    ]
