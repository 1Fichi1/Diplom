import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("calendar_events", "0003_communityevent_communityeventregistration"),
    ]

    operations = [
        migrations.AddField(
            model_name="communityevent",
            name="created_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="community_events_created",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
