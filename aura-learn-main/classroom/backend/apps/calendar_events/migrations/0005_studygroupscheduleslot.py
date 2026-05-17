import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("courses", "0005_studygroup_created_by"),
        ("calendar_events", "0004_communityevent_created_by"),
    ]

    operations = [
        migrations.CreateModel(
            name="StudyGroupScheduleSlot",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("weekday", models.PositiveSmallIntegerField(db_index=True, help_text="0=Monday … 6=Sunday")),
                ("slot_index", models.PositiveSmallIntegerField(db_index=True, help_text="Lesson period number (1-based)")),
                ("subject", models.CharField(max_length=255)),
                ("teacher_name", models.CharField(blank=True, max_length=255)),
                ("room", models.CharField(blank=True, max_length=255)),
                (
                    "study_group",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="schedule_slots",
                        to="courses.studygroup",
                    ),
                ),
            ],
            options={
                "ordering": ["weekday", "slot_index"],
            },
        ),
        migrations.AddConstraint(
            model_name="studygroupscheduleslot",
            constraint=models.UniqueConstraint(
                fields=("study_group", "weekday", "slot_index"),
                name="uniq_studygroup_weekday_slot",
            ),
        ),
    ]
