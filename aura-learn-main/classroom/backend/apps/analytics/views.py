from django.db.models import Count, Exists, OuterRef
from rest_framework import permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.assignments.models import Assignment, Submission
from apps.courses.models import Course, Enrollment
from apps.users.models import CustomUser
from core.permissions import IsAdmin, IsStudent, IsTeacher


class MyProgressView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from django.db.models import Avg

        agg = Enrollment.objects.filter(student=request.user).aggregate(avg=Avg("progress_percent"))
        return Response(
            {
                "average_progress": float(agg["avg"] or 0),
                "enrollments": Enrollment.objects.filter(student=request.user).count(),
            }
        )


class PlatformAnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not (getattr(request.user, "role", None) == "ADMIN" or request.user.is_superuser):
            return Response(status=403)
        return Response(
            {
                "courses": Course.objects.count(),
                "published": Course.objects.filter(status=Course.Status.PUBLISHED).count(),
            }
        )


class AdminUsersAnalyticsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = CustomUser.objects.all()
        students = qs.filter(role=CustomUser.Role.STUDENT)
        teachers = qs.filter(role=CustomUser.Role.TEACHER)
        admins = qs.filter(role=CustomUser.Role.ADMIN)

        active_courses = Course.objects.filter(status=Course.Status.PUBLISHED).count()
        deleted_users = qs.filter(account_status=CustomUser.AccountStatus.DELETED).count()
        blocked_users = qs.filter(account_status=CustomUser.AccountStatus.BLOCKED).count()
        inactive_users = qs.filter(account_status=CustomUser.AccountStatus.INACTIVE).count()

        teachers_detail = []
        for t in teachers.order_by("full_name", "email"):
            courses = list(
                Course.objects.filter(teacher=t).order_by("title").values("id", "title", "slug", "status")
            )
            teachers_detail.append(
                {
                    "id": str(t.id),
                    "full_name": t.full_name or t.username,
                    "email": t.email,
                    "course_count": len(courses),
                    "courses": [
                        {"id": str(c["id"]), "title": c["title"], "slug": c["slug"], "status": c["status"]}
                        for c in courses
                    ],
                }
            )

        students_detail = []
        for st in students.order_by("full_name", "email"):
            enrollments = (
                Enrollment.objects.filter(student=st, status=Enrollment.Status.ACTIVE)
                .select_related("course")
                .order_by("course__title")
            )
            courses = [
                {"id": str(e.course_id), "title": e.course.title, "slug": e.course.slug}
                for e in enrollments
            ]
            students_detail.append(
                {
                    "id": str(st.id),
                    "full_name": st.full_name or st.username,
                    "email": st.email,
                    "course_count": len(courses),
                    "courses": courses,
                }
            )

        return Response(
            {
                "total_users": qs.count(),
                "students": students.count(),
                "teachers": teachers.count(),
                "admins": admins.count(),
                "active_courses": active_courses,
                "deleted_users": deleted_users,
                "blocked_users": blocked_users,
                "inactive_users": inactive_users,
                "teachers_detail": teachers_detail,
                "students_detail": students_detail,
            }
        )


class TeacherAnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsTeacher]

    def get(self, request):
        teacher = request.user
        courses = list(
            Course.objects.filter(teacher=teacher).order_by("title").values("id", "slug", "title", "status")
        )
        course_ids = [c["id"] for c in courses]

        by_student: dict[str, dict] = {}
        courses_with_students = []

        for c in courses:
            course = Course.objects.get(pk=c["id"])
            enrollments = Enrollment.objects.filter(
                course=course, status=Enrollment.Status.ACTIVE
            ).select_related("student")
            student_rows = []
            for en in enrollments:
                st = en.student
                sid = str(st.id)
                student_rows.append(
                    {
                        "id": sid,
                        "full_name": st.full_name or st.username,
                        "username": st.username,
                    }
                )
                row = by_student.get(sid)
                if not row:
                    row = {
                        "id": sid,
                        "full_name": st.full_name or st.username,
                        "username": st.username,
                        "courses": [],
                    }
                    by_student[sid] = row
                row["courses"].append({"id": str(course.id), "title": course.title, "slug": course.slug})
            courses_with_students.append(
                {
                    "id": str(course.id),
                    "slug": course.slug,
                    "title": course.title,
                    "status": course.status,
                    "student_count": len(student_rows),
                    "students": student_rows,
                }
            )

        pending_submissions = 0
        if course_ids:
            pending_submissions = Submission.objects.filter(
                assignment__course_id__in=course_ids,
                status__in=[Submission.Status.SUBMITTED, Submission.Status.UNDER_REVIEW],
            ).count()

        student_assignments = []
        for sid, row in sorted(by_student.items(), key=lambda x: x[1]["full_name"].lower()):
            items = []
            for c in row["courses"]:
                course = Course.objects.get(pk=c["id"])
                assignments = Assignment.objects.filter(
                    course=course, status=Assignment.Status.ACTIVE
                ).order_by("title")
                for a in assignments:
                    sub = Submission.objects.filter(assignment=a, student_id=sid).first()
                    items.append(
                        {
                            "assignment_id": a.id,
                            "assignment_title": a.title,
                            "course_id": str(course.id),
                            "course_title": course.title,
                            "course_slug": course.slug,
                            "submitted": sub is not None,
                            "status": sub.status if sub else None,
                        }
                    )
            student_assignments.append(
                {
                    "student_id": sid,
                    "student_name": row["full_name"],
                    "username": row["username"],
                    "items": items,
                }
            )

        return Response(
            {
                "total_students": len(by_student),
                "total_courses": len(courses),
                "pending_submissions": pending_submissions,
                "students": sorted(by_student.values(), key=lambda x: x["full_name"].lower()),
                "courses": courses_with_students,
                "student_assignments": student_assignments,
            }
        )


class StudentAnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get(self, request):
        student = request.user
        enrollments = (
            Enrollment.objects.filter(student=student, status=Enrollment.Status.ACTIVE)
            .select_related("course")
            .order_by("course__title")
        )
        courses = [
            {"id": str(e.course_id), "title": e.course.title, "slug": e.course.slug}
            for e in enrollments
        ]
        course_ids = [e.course_id for e in enrollments]

        submitted = []
        missing = []

        if course_ids:
            has_submission = Submission.objects.filter(
                assignment_id=OuterRef("pk"),
                student_id=student.id,
            )
            assignments = (
                Assignment.objects.filter(course_id__in=course_ids, status=Assignment.Status.ACTIVE)
                .select_related("course")
                .order_by("course__title", "title")
            )
            for a in assignments:
                sub = Submission.objects.filter(assignment=a, student=student).first()
                row = {
                    "assignment_id": a.id,
                    "title": a.title,
                    "course_id": str(a.course_id),
                    "course_title": a.course.title,
                    "course_slug": a.course.slug,
                }
                if sub:
                    submitted.append({**row, "status": sub.status, "submitted_at": sub.submitted_at})
                else:
                    missing.append(row)

        submitted_count = len(submitted)
        missing_count = len(missing)
        total = submitted_count + missing_count
        ratio_percent = round((submitted_count / total) * 100) if total else 0

        return Response(
            {
                "courses_count": len(courses),
                "courses": courses,
                "submitted_count": submitted_count,
                "missing_count": missing_count,
                "submitted": submitted,
                "missing": missing,
                "submission_ratio_percent": ratio_percent,
            }
        )


class AdminRevenueView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not (getattr(request.user, "role", None) == "ADMIN" or request.user.is_superuser):
            raise PermissionDenied()
        return Response({"revenue": 0})
