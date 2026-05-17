# Generated manually

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0002_user_defaults_and_email_lower"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="customuser",
            name="avatar",
        ),
    ]
