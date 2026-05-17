from django.db import migrations, models


def forwards_status(apps, schema_editor):
    CustomUser = apps.get_model("users", "CustomUser")
    for u in CustomUser.objects.all():
        if not u.is_active:
            u.account_status = "BLOCKED"
            u.save(update_fields=["account_status"])


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0003_remove_customuser_avatar"),
    ]

    operations = [
        migrations.AddField(
            model_name="customuser",
            name="account_status",
            field=models.CharField(
                choices=[
                    ("ACTIVE", "Active"),
                    ("INACTIVE", "Inactive"),
                    ("BLOCKED", "Blocked"),
                    ("DELETED", "Deleted"),
                ],
                default="ACTIVE",
                max_length=20,
            ),
        ),
        migrations.RunPython(forwards_status, migrations.RunPython.noop),
    ]
