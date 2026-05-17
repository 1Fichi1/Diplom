import { DashboardLayout } from "@/components/DashboardLayout";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { useMemo, useState, useEffect } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { SearchInputField } from "@/components/SearchInputField";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

type TeacherCourse = { id: string; slug: string; title: string; status: string; student_count?: number };

function courseStatusBadgeClass(s: string) {
  if (s === "PUBLISHED") return "badge-active";
  if (s === "DRAFT") return "badge-draft";
  return "badge-pending";
}

export default function TeacherCourses() {
  const { t } = useLanguage();
  const [courses, setCourses] = useState<TeacherCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"published" | "drafts" | "archived">("published");
  const [createOpen, setCreateOpen] = useState(false);
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cStatus, setCStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");
  const [creating, setCreating] = useState(false);
  const [courseSearch, setCourseSearch] = useState("");

  const reloadCourses = () => {
    setLoading(true);
    setError(null);
    void api
      .get("/api/teacher/courses/")
      .then((r) => {
        setCourses(asList<TeacherCourse>(r.data));
      })
      .catch((e) => {
        const msg = e instanceof Error ? e.message : "Failed to load courses";
        setError(msg);
        toast.error(msg);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let cancelled = false;
    void api
      .get("/api/teacher/courses/")
      .then((r) => {
        if (!cancelled) setCourses(asList<TeacherCourse>(r.data));
      })
      .catch((e) => {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : "Failed to load courses";
        setError(msg);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const mine = courses;

  const filtered = useMemo(() => {
    let list =
      tab === "published" ? mine.filter((c) => c.status === "PUBLISHED") : tab === "drafts" ? mine.filter((c) => c.status === "DRAFT") : mine.filter((c) => c.status !== "PUBLISHED" && c.status !== "DRAFT");
    const q = courseSearch.trim().toLowerCase();
    if (q) list = list.filter((c) => c.title.toLowerCase().includes(q));
    return list;
  }, [mine, tab, courseSearch]);

  const [apiStats, setApiStats] = useState<{
    total_students: number;
    active_courses: number;
    pending_submissions: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api
      .get("/api/teacher/stats/")
      .then((r) => {
        if (!cancelled)
          setApiStats({
            total_students: Number(r.data?.total_students ?? 0),
            active_courses: Number(r.data?.active_courses ?? 0),
            pending_submissions: Number(r.data?.pending_submissions ?? 0),
          });
      })
      .catch(() => {
        if (!cancelled) setApiStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const derivedStats = useMemo(() => {
    const activeFromList = mine.filter((c) => c.status === "PUBLISHED").length;
    return {
      students: apiStats?.total_students ?? 0,
      active: apiStats?.active_courses ?? activeFromList,
    };
  }, [mine, apiStats]);

  const tabs: { id: typeof tab; label: string }[] = [
    { id: "published", label: t("courses.tab.published") },
    { id: "drafts", label: t("courses.tab.drafts") },
    { id: "archived", label: t("courses.tab.archived") },
  ];

  async function onCreateCourse() {
    const title = cTitle.trim();
    if (!title) {
      toast.error("Укажите название курса");
      return;
    }
    setCreating(true);
    try {
      await api.post("/api/courses/", {
        title,
        description: cDesc.trim(),
        status: cStatus,
      });
      toast.success("Курс создан");
      setCreateOpen(false);
      setCTitle("");
      setCDesc("");
      setCStatus("PUBLISHED");
      reloadCourses();
    } catch {
      toast.error("Не удалось создать курс");
    } finally {
      setCreating(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-heading font-bold">{t("courses.teacher.title")}</h1>
          <Button type="button" className="rounded-xl" onClick={() => setCreateOpen(true)}>
            Создать курс
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="stat-card">
            <p className="text-2xl font-bold font-heading">{derivedStats.students}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("courses.teacher.studentsTotal")}</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl font-bold font-heading">{derivedStats.active}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("courses.teacher.activeCourses")}</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl font-bold font-heading">{mine.length}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("nav.myCourses")}</p>
          </div>
        </div>
        <div className="tabs-primary-row">
          {tabs.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setTab(x.id)}
              className={cn("tab-primary-btn", tab === x.id && "tab-primary-btn-active")}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div className="max-w-md">
          <SearchInputField value={courseSearch} onChange={setCourseSearch} placeholder={t("search.courses")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!loading && error ? <p className="text-sm text-destructive">{error}</p> : null}
          {!loading && filtered.length === 0 ? <p className="text-sm text-muted-foreground">Курсов пока нет.</p> : null}
          {filtered.map((c) => {
            return (
              <div key={c.id} className="text-left glass card-elevated rounded-2xl p-5 flex flex-col gap-3">
                <h2 className="font-heading font-semibold text-base line-clamp-2">{c.title}</h2>
                <p className="text-xs text-muted-foreground">
                  {t("courses.teacher.students")}: {c.student_count ?? 0}
                </p>
                <div className="flex items-center justify-between gap-2 mt-auto">
                  <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium", courseStatusBadgeClass(c.status))}>
                    {c.status === "PUBLISHED" ? t("courses.status.active") : c.status === "DRAFT" ? t("courses.status.draft") : t("courses.status.archived")}
                  </span>
                  <Link to={`/teacher/courses/${c.id}/manage`} className="text-xs font-medium text-primary hover:underline">
                    {t("courses.teacher.interface")} →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Новый курс</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Название курса *</p>
                <Input value={cTitle} onChange={(e) => setCTitle(e.target.value)} className="rounded-lg" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Описание</p>
                <textarea
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  className="w-full min-h-[100px] rounded-lg border bg-background p-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Статус</p>
                <select
                  value={cStatus}
                  onChange={(e) => setCStatus(e.target.value as "PUBLISHED" | "DRAFT")}
                  className="w-full h-10 rounded-lg border bg-background px-3 text-sm"
                >
                  <option value="PUBLISHED">Активный</option>
                  <option value="DRAFT">Черновик</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setCreateOpen(false)}>
                Отмена
              </Button>
              <Button type="button" className="rounded-xl" disabled={creating} onClick={() => void onCreateCourse()}>
                Создать
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
