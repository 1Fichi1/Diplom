import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { cn } from "@/lib/utils";
import { useAdminMockStore } from "@/stores/adminMockStore";
import { AdminCourseEditorDialog } from "@/components/admin/AdminCourseEditorDialog";
import { AdminCreateCourseDialog } from "@/components/admin/AdminCreateCourseDialog";
import { Button } from "@/components/ui/button";
import { SearchInputField } from "@/components/SearchInputField";
import { useLanguage } from "@/components/LanguageProvider";

function courseStatusRu(s: string) {
  if (s === "active") return "Активен";
  if (s === "draft") return "Черновик";
  return "Архив";
}

function courseStatusBadgeClass(s: string) {
  if (s === "active") return "badge-active";
  if (s === "draft") return "badge-draft";
  return "badge-pending";
}

export default function AdminCourses() {
  const { t } = useLanguage();
  const courses = useAdminMockStore((s) => s.courses);
  const loading = useAdminMockStore((s) => s.loading);
  const error = useAdminMockStore((s) => s.error);
  const loadAll = useAdminMockStore((s) => s.loadAll);
  const [editorId, setEditorId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return courses;
    return courses.filter((c) => c.title.toLowerCase().includes(needle));
  }, [courses, q]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-2xl font-heading font-bold">Курсы</h1>
          <Button type="button" className="rounded-xl shrink-0" onClick={() => setCreateOpen(true)}>
            Создать курс
          </Button>
        </div>

        <div className="max-w-md">
          <SearchInputField value={q} onChange={setQ} placeholder={t("search.courses")} />
        </div>

        {loading ? <p className="text-sm text-muted-foreground">{t("common.loading")}</p> : null}
        {!loading && error ? <p className="text-sm text-destructive">{error}</p> : null}

        {!loading && !error ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => (
            <div
              key={c.id}
              role="button"
              tabIndex={0}
              onClick={() => setEditorId(c.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setEditorId(c.id);
                }
              }}
              className="text-left glass card-elevated rounded-2xl p-5 hover:shadow-xl hover:-translate-y-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <h2 className="font-heading font-semibold text-base mb-3 line-clamp-2">{c.title}</h2>
              <p className="text-xs text-muted-foreground mb-1">Преподавателей: {c.teacherCount}</p>
              <p className="text-xs text-muted-foreground mb-3">Студентов: {c.studentCount}</p>
              <div className="flex items-center justify-between gap-2">
                <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium", courseStatusBadgeClass(c.status))}>{courseStatusRu(c.status)}</span>
                <Link
                  to={`/admin/courses/${c.id}/manage`}
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  Интерфейс курса
                </Link>
              </div>
            </div>
            ))}
          </div>
        ) : null}
      </div>

      <AdminCourseEditorDialog open={!!editorId} onOpenChange={(o) => !o && setEditorId(null)} courseId={editorId} />
      <AdminCreateCourseDialog open={createOpen} onOpenChange={setCreateOpen} />
    </DashboardLayout>
  );
}
