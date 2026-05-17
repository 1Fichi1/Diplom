from django.db.models import Count, Exists, OuterRef, Prefetch
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import CustomUser
from core.permissions import IsAdmin, IsStudent

from .community_serializers import CommunityEventReadSerializer, CommunityEventWriteSerializer
from .models import CommunityEvent, CommunityEventRegistration


def community_events_queryset(request):
    qs = (
        CommunityEvent.objects.select_related("created_by")
        .annotate(attendee_count=Count("registrations", distinct=True))
    )
    u = request.user
    if u.is_authenticated and getattr(u, "role", None) == CustomUser.Role.STUDENT:
        qs = qs.annotate(
            _student_registered=Exists(
                CommunityEventRegistration.objects.filter(
                    event_id=OuterRef("pk"), student_id=u.id
                )
            )
        )
    return qs.prefetch_related(
        Prefetch(
            "registrations",
            queryset=CommunityEventRegistration.objects.select_related("student").order_by(
                "joined_at"
            ),
        )
    )


class CommunityEventListCreateView(generics.ListCreateAPIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdmin()]
        return [permissions.IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return CommunityEventWriteSerializer
        return CommunityEventReadSerializer

    def get_queryset(self):
        return community_events_queryset(self.request)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class CommunityEventDetailView(generics.RetrieveUpdateDestroyAPIView):
    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.IsAuthenticated()]
        return [IsAdmin()]

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return CommunityEventWriteSerializer
        return CommunityEventReadSerializer

    def get_queryset(self):
        return community_events_queryset(self.request)


class CommunityEventRegisterView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        event = get_object_or_404(CommunityEvent, pk=pk)
        CommunityEventRegistration.objects.get_or_create(event=event, student=request.user)
        return Response({"success": True}, status=status.HTTP_201_CREATED)

    def delete(self, request, pk):
        CommunityEventRegistration.objects.filter(event_id=pk, student=request.user).delete()
        return Response({"success": True})


class CommunityEventAdminAttendeeView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        get_object_or_404(CommunityEvent, pk=pk)
        sid = request.data.get("student_id") or request.data.get("studentId")
        if not sid:
            return Response({"error": "student_id required"}, status=status.HTTP_400_BAD_REQUEST)
        student = get_object_or_404(CustomUser, pk=sid, role=CustomUser.Role.STUDENT)
        CommunityEventRegistration.objects.get_or_create(event_id=pk, student=student)
        return Response({"success": True}, status=status.HTTP_201_CREATED)


class CommunityEventAdminAttendeeRemoveView(APIView):
    permission_classes = [IsAdmin]

    def delete(self, request, pk, student_id):
        get_object_or_404(CommunityEvent, pk=pk)
        CommunityEventRegistration.objects.filter(event_id=pk, student_id=student_id).delete()
        return Response({"success": True})
