from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("assignments", "0005_attachment_urls"),
    ]

    operations = [
        migrations.AddField(
            model_name="assignment",
            name="student_notes",
            field=models.TextField(
                blank=True,
                help_text="Notes visible to enrolled students alongside the assignment.",
            ),
        ),
    ]
