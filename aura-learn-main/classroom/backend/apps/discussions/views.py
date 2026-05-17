from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.courses.models import Course, Enrollment

from .models import Forum, Reply, Thread, ThreadVote
from .serializers import ForumSerializer, ReplySerializer, ThreadSerializer


class CourseForumListCreateView(generics.ListCreateAPIView):
    serializer_class = ForumSerializer

    def get_queryset(self):
        return Forum.objects.filter(course__slug=self.kwargs["slug"]).order_by("order")

    def perform_create(self, serializer):
        course = Course.objects.get(slug=self.kwargs["slug"])
        if course.teacher_id != self.request.user.id:
            raise permissions.PermissionDenied()
        serializer.save(course=course)


class ForumThreadListCreateView(generics.ListCreateAPIView):
    serializer_class = ThreadSerializer

    def get_queryset(self):
        return Thread.objects.filter(forum_id=self.kwargs["forum_id"], is_deleted=False)

    def perform_create(self, serializer):
        forum = Forum.objects.get(pk=self.kwargs["forum_id"])
        serializer.save(author=self.request.user, forum=forum)


class ThreadDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Thread.objects.all()
    serializer_class = ThreadSerializer
    lookup_field = "pk"

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])


class ThreadPinView(APIView):
    def post(self, request, pk):
        t = Thread.objects.get(pk=pk)
        t.is_pinned = not t.is_pinned
        t.save(update_fields=["is_pinned"])
        return Response(ThreadSerializer(t).data)


class ThreadLockView(APIView):
    def post(self, request, pk):
        t = Thread.objects.get(pk=pk)
        t.is_locked = not t.is_locked
        t.save(update_fields=["is_locked"])
        return Response(ThreadSerializer(t).data)


class ThreadReplyListCreateView(generics.ListCreateAPIView):
    serializer_class = ReplySerializer

    def get_queryset(self):
        return Reply.objects.filter(thread_id=self.kwargs["pk"], is_deleted=False)

    def perform_create(self, serializer):
        thread = Thread.objects.get(pk=self.kwargs["pk"])
        serializer.save(author=self.request.user, thread=thread)


class ReplyDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Reply.objects.all()
    serializer_class = ReplySerializer
    lookup_field = "pk"

    def perform_destroy(self, instance):
        instance.is_deleted = True
        instance.save(update_fields=["is_deleted"])


class ThreadVoteView(APIView):
    def post(self, request, pk):
        value = int(request.data.get("value", 0))
        if value not in (-1, 1):
            return Response({"detail": "Invalid value"}, status=400)
        ThreadVote.objects.filter(user=request.user, thread_id=pk).delete()
        ThreadVote.objects.create(user=request.user, thread_id=pk, value=value)
        return Response({"detail": "ok"})
