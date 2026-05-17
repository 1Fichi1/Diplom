import os
from uuid import uuid4

from django.core.files.storage import default_storage
from django.db.models import Max
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.courses.models import Course
from apps.materials.models import Lesson, LessonCompletion, Section
from apps.materials.serializers import LessonSerializer
from core.permissions import IsTeacher, user_can_manage_course


class MediaUploadView(APIView):
    """POST multipart file; returns absolute URL for use with lectures / submissions."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        f = request.FILES.get("file")
        if not f:
            return Response({"detail": "No file"}, status=400)
        ext = os.path.splitext(f.name)[1].lower()
        allowed = {".pdf", ".docx", ".doc", ".png", ".jpg", ".jpeg", ".zip", ".mp4", ".webm", ".mov"}
        if ext not in allowed:
            return Response({"detail": "Unsupported file type"}, status=400)
        path = f"uploads/misc/{uuid4().hex}{ext}"
        saved = default_storage.save(path, f)
        rel_url = default_storage.url(saved)
        file_url = request.build_absolute_uri(rel_url) if rel_url.startswith("/") else rel_url
        return Response(
            {
                "file_url": file_url,
                "file_name": f.name,
                "file_type": getattr(f, "content_type", "") or "",
            }
        )


class CourseLectureCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, slug):
        course = get_object_or_404(Course, slug=slug)
        if not user_can_manage_course(request.user, course):
            raise PermissionDenied()
        title = (request.data.get("title") or "").strip()
        if not title:
            return Response({"detail": "title required"}, status=400)
        section_id = request.data.get("section_id")
        if section_id:
            section = get_object_or_404(Section, pk=section_id, course=course)
        else:
            section = Section.objects.filter(course=course).order_by("order", "id").first()
            if not section:
                section = Section.objects.create(course=course, title="Содержание", order=0)
        mx = Lesson.objects.filter(section=section).aggregate(m=Max("order"))["m"]
        next_order = int(mx or 0) + 1
        desc = (request.data.get("description") or request.data.get("content") or "").strip()
        priv = (request.data.get("private_comment") or "").strip()
        stud = (request.data.get("student_notes") or "").strip()
        att_url = (request.data.get("attachment_url") or "").strip()[:2000]
        lesson = Lesson.objects.create(
            section=section,
            title=title,
            type=Lesson.Type.TEXT,
            content=desc,
            private_comment=priv,
            student_notes=stud,
            attachment_url=att_url,
            order=next_order,
        )
        up = request.FILES.get("file")
        if up:
            lesson.file = up
            lesson.save(update_fields=["file"])
        return Response(
            LessonSerializer(
                lesson,
                context={"request": request, "strip_private_comment": False},
            ).data,
            status=201,
        )


class CourseLessonDestroyView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, slug, lecture_id):
        lesson = get_object_or_404(Lesson.objects.select_related("section__course"), pk=lecture_id)
        if lesson.section.course.slug != slug:
            return Response(status=404)
        if not user_can_manage_course(request.user, lesson.section.course):
            raise PermissionDenied()
        lesson.delete()
        return Response(status=204)


class SectionLessonListCreateView(generics.ListCreateAPIView):
    serializer_class = LessonSerializer

    def get_queryset(self):
        return Lesson.objects.filter(section_id=self.kwargs["section_id"]).order_by("order")

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["request"] = self.request
        section = Section.objects.select_related("course").get(pk=self.kwargs["section_id"])
        ctx["strip_private_comment"] = not user_can_manage_course(self.request.user, section.course)
        return ctx

    def perform_create(self, serializer):
        section = Section.objects.get(pk=self.kwargs["section_id"])
        if not user_can_manage_course(self.request.user, section.course):
            raise permissions.PermissionDenied()
        serializer.save(section=section)


class LessonDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = LessonSerializer
    queryset = Lesson.objects.select_related("section", "section__course")

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["request"] = self.request
        pk = self.kwargs.get("pk")
        course = None
        if pk:
            les = Lesson.objects.select_related("section__course").filter(pk=pk).first()
            if les:
                course = les.section.course
        ctx["strip_private_comment"] = not (course and user_can_manage_course(self.request.user, course))
        return ctx

    def perform_update(self, serializer):
        lesson = serializer.instance
        if not user_can_manage_course(self.request.user, lesson.section.course):
            raise permissions.PermissionDenied()
        serializer.save()

    def perform_destroy(self, instance):
        if not user_can_manage_course(self.request.user, instance.section.course):
            raise permissions.PermissionDenied()
        instance.delete()


class LessonCompleteView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        lesson = Lesson.objects.get(pk=pk)
        LessonCompletion.objects.get_or_create(student=request.user, lesson=lesson)
        return Response({"detail": "ok"})


class LessonReorderView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated, IsTeacher]

    def post(self, request):
        order = request.data.get("order", [])
        for idx, lid in enumerate(order):
            Lesson.objects.filter(pk=lid).update(order=idx)
        return Response({"detail": "ok"})
