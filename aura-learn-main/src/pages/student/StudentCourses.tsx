import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CourseCard } from "@/components/SharedUI";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { useLanguage } from "@/components/LanguageProvider";
import { SearchInputField } from "@/components/SearchInputField";

type Enrollment = {
  id: string | number;
  progress_percent?: number;
  course: {
    id: string;
    slug: string;
    title: string;
    teacher_name?: string;
    category?: string;
    status?: string;
    student_count?: number;
  };
};

export default function StudentCourses() {
  const { t } = useLanguage();
  const [list, setList] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    let cancelled = false;
    void api
      .get("/api/my-courses/")
      .then((r) => {
        if (!cancelled) setList(asList<Enrollment>(r.data));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((en) => (en.course.title || "").toLowerCase().includes(needle));
  }, [list, q]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-heading font-bold">Курсы</h1>
        <div className="max-w-md">
          <SearchInputField value={q} onChange={setQ} placeholder={t("search.courses")} />
        </div>
        {loading ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
        {!loading && list.length === 0 ? <p className="text-sm text-muted-foreground">Курсов пока нет.</p> : null}
        {!loading && list.length > 0 && filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("search.noResults")}</p>
        ) : null}
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((en) => (
            <Link key={en.id} to={`/student/courses/${en.course.slug}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-2xl">
              <CourseCard
                title={en.course.title}
                instructor={en.course.teacher_name ?? "—"}
                progress={Number(en.progress_percent ?? 0)}
                category={en.course.category ?? "—"}
                studentCount={en.course.student_count}
                courseStatus={en.course.status}
                showProgress
              />
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
