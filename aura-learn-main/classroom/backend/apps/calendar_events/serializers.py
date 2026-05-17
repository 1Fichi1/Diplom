from rest_framework import serializers

from .models import Event, StudyGroupScheduleSlot


class StudyGroupScheduleSlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudyGroupScheduleSlot
        fields = ("id", "weekday", "slot_index", "subject", "teacher_name", "room")


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = (
            "id",
            "creator",
            "course",
            "title",
            "description",
            "type",
            "start_datetime",
            "end_datetime",
            "is_recurring",
            "recurrence_rule",
            "color",
            "location",
            "meeting_url",
            "attendees",
        )
        read_only_fields = ("creator",)
