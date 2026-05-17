from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0004_attachment_urls"),
    ]

    operations = [
        migrations.AddField(
            model_name="lesson",
            name="student_notes",
            field=models.TextField(
                blank=True,
                help_text="Notes visible to enrolled students (e.g. instructions, links).",
            ),
        ),
    ]
