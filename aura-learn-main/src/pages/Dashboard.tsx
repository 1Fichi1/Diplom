import { useAuth } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuthStore } from "@/stores/authStore";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatCard } from "@/components/SharedUI";
import { BookOpen, ClipboardList, ArrowRight, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";

export default function Dashboard() {
  const { role, refreshMe } = useAuth();
  const { t } = useLanguage();
  const apiUser = useAuthStore((s) => s.user);
  const [teacherCourses, setTeacherCourses] = useState(0);
  const [teacherStudentCount, setTeacherStudentCount] = useState(0);
  const [teacherPendingSubmissions, setTeacherPendingSubmissions] = useState(0);
  const [studentPendingAssignments, setStudentPendingAssignments] = useState(0);

  useEffect(() => {
    if (role !== "student") return;
    let cancelled = false;
    void (async () => {
      await refreshMe();
      if (cancelled) return;
      try {
        const r = await api.get("/api/student/stats/");
        if (cancelled) return;
        const n = (r.data as { pending_assignments?: number }).pending_assignments;
        setStudentPendingAssignments(Number(n ?? 0));
      } catch {
        if (!cancelled) setStudentPendingAssignments(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [role, refreshMe]);

  useEffect(() => {
    if (role !== "teacher") return;
    let cancelled = false;
    void Promise.all([api.get("/api/teacher/courses/"), api.get("/api/teacher/stats/")])
      .then(([coursesRes, statsRes]) => {
        if (cancelled) return;
        const cl = asList(coursesRes.data);
        const st = statsRes.data as { total_students?: number; pending_submissions?: number };
        setTeacherCourses(cl.length);
        setTeacherStudentCount(Number(st.total_students ?? 0));
        setTeacherPendingSubmissions(Number(st.pending_submissions ?? 0));
      })
      .catch(() => {
        if (cancelled) return;
        setTeacherCourses(0);
        setTeacherStudentCount(0);
        setTeacherPendingSubmissions(0);
      });
    return () => {
      cancelled = true;
    };
  }, [role]);

  if (role === "teacher") {
    return (
      <DashboardLayout>
        <div className="space-y-8">
          <div>
            <h1 className="text-2xl font-heading font-bold mb-1">{t("dashboard.teacher.title")}</h1>
            <p className="text-muted-foreground text-sm">{t("dashboard.teacher.subtitle")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              href="/teacher/courses"
              label={t("dashboard.teacher.myCourses")}
              value={teacherCourses}
              icon={BookOpen}
            />
            <StatCard href="/teacher/students" label={t("dashboard.teacher.students")} value={teacherStudentCount} icon={Users} />
            <StatCard
              href="/teacher/assignments"
              label={t("dashboard.teacher.pendingReview")}
              value={teacherPendingSubmissions}
              icon={ClipboardList}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/teacher/courses"
              className="inline-flex items-center gap-2 rounded-xl gradient-bg text-primary-foreground px-4 py-2 text-sm font-medium"
            >
              {t("dashboard.teacher.manageCourses")} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/teacher/students" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm">
              {t("dashboard.teacher.studentsByCourse")} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/teacher/assignments" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm">
              {t("dashboard.teacher.assignments")} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-heading font-bold mb-1">{t("dashboard.student.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("dashboard.student.subtitle")}</p>
          {apiUser?.study_groups && apiUser.study_groups.length > 0 ? (
            <div className="flex flex-wrap gap-2 mt-3">
              {apiUser.study_groups.map((g) => (
                <span key={g.id} className="text-xs font-medium px-3 py-1.5 rounded-full badge-active border">
                  {t("dashboard.student.groups")} {g.name}
                </span>
              ))}
            </div>
          ) : null}
          {apiUser?.enrolled_courses && apiUser.enrolled_courses.length > 0 ? (
            <div className="flex flex-wrap gap-2 mt-2">
              {apiUser.enrolled_courses.map((c) => (
                <span key={c.id} className="text-xs font-medium px-3 py-1.5 rounded-full border border-border bg-secondary/40">
                  {c.title}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label={t("dashboard.student.activeCourses")}
            value={apiUser?.enrolled_courses?.length ?? 0}
            icon={BookOpen}
            brief={{
              title: t("dashboard.student.activeCourses"),
              body: "Число курсов, на которые вы записаны. Откройте раздел «Курсы», чтобы продолжить обучение или посмотреть материалы.",
            }}
          />
          <StatCard
            label={t("dashboard.student.pendingAssignments")}
            value={studentPendingAssignments}
            icon={ClipboardList}
            brief={{
              title: t("dashboard.student.pendingAssignments"),
              body: "Задания по вашим курсам без отправленной работы. Детали и сроки — в разделе «Задания» и в календаре.",
            }}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
