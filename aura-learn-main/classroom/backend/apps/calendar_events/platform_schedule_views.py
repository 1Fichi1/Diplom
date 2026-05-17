from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.courses.models import StudyGroup
from core.permissions import IsStudyGroupEditor

from .models import StudyGroupScheduleSlot
from .serializers import StudyGroupScheduleSlotSerializer


def _can_read_schedule(user, group: StudyGroup) -> bool:
    if not user or not user.is_authenticated:
        return False
    if getattr(user, "role", None) == "ADMIN" or getattr(user, "is_superuser", False):
        return True
    if getattr(user, "role", None) == "TEACHER" and getattr(group, "created_by_id", None) == user.id:
        return True
    # Any student may open any schedule group (choice in UI); membership is optional
    if getattr(user, "role", None) == "STUDENT":
        return True
    if getattr(user, "role", None) == "MODERATOR":
        return True
    return False


class StudyGroupScheduleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        group = get_object_or_404(StudyGroup, pk=pk)
        if not _can_read_schedule(request.user, group):
            raise PermissionDenied()
        slots = StudyGroupScheduleSlot.objects.filter(study_group=group).order_by("weekday", "slot_index")
        return Response(StudyGroupScheduleSlotSerializer(slots, many=True).data)

    def put(self, request, pk):
        group = get_object_or_404(StudyGroup, pk=pk)
        if not IsStudyGroupEditor().has_object_permission(request, self, group):
            raise PermissionDenied()
        body = request.data
        rows = body if isinstance(body, list) else body.get("slots") or []
        if not isinstance(rows, list):
            return Response({"detail": "Expected a JSON array of slots or {slots: [...]}"}, status=400)
        StudyGroupScheduleSlot.objects.filter(study_group=group).delete()
        for row in rows:
            try:
                wd = int(row.get("weekday"))
                si = int(row.get("slot_index"))
            except (TypeError, ValueError):
                continue
            if wd < 0 or wd > 6 or si < 1 or si > 12:
                continue
            StudyGroupScheduleSlot.objects.create(
                study_group=group,
                weekday=wd,
                slot_index=si,
                subject=str(row.get("subject") or "").strip() or "—",
                teacher_name=str(row.get("teacher_name") or "").strip(),
                room=str(row.get("room") or "").strip(),
            )
        slots = StudyGroupScheduleSlot.objects.filter(study_group=group).order_by("weekday", "slot_index")
        return Response(StudyGroupScheduleSlotSerializer(slots, many=True).data, status=status.HTTP_200_OK)
