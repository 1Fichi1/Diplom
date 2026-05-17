import { DashboardLayout } from "@/components/DashboardLayout";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";

type Row = {
  id: string;
  title: string;
  courseTitle: string;
  dueDisplay: string;
  gradingLabel: string;
  href: string;
  statusKey: "submitted" | "not_submitted" | "in_progress" | "points";
  score?: number;
  max?: number;
};

type ApiSub = {
  assignment: number | string | { id: number };
  status?: string;
  grade?: { points_earned?: string | number } | null;
};

function submissionAssignmentId(s: ApiSub): string | null {
  const a = s.assignment;
  if (a == null) return null;
  if (typeof a === "object" && "id" in a) return String((a as { id: number }).id);
  return String(a);
}

function buildSubmissionIndex(subs: ApiSub[]): Map<string, { status: string; points?: number }> {
  const m = new Map<string, { status: string; points?: number }>();
  for (const s of subs) {
    const aid = submissionAssignmentId(s);
    if (!aid) continue;
    const raw = s.grade?.points_earned;
    const points = raw != null && raw !== "" ? Number(raw) : undefined;
    m.set(aid, { status: String(s.status || ""), points: Number.isFinite(points) ? points : undefined });
  }
  return m;
}

function StatusPill({ row, t }: { row: Row; t: (k: string, v?: Record<string, string | number>) => string }) {
  if (row.statusKey === "submitted") {
    return <span className="text-xs font-medium px-3 py-1 rounded-full badge-completed">{t("assignments.status.submitted")}</span>;
  }
  if (row.statusKey === "not_submitted") {
    return (
      <span className="text-xs font-medium px-3 py-1 rounded-full bg-destructive/15 text-destructive border border-destructive/20">
        {t("assignments.status.notSubmitted")}
      </span>
    );
  }
  if (row.statusKey === "in_progress") {
    return <span className="text-xs font-medium px-3 py-1 rounded-full badge-active">{t("assignments.status.inProgress")}</span>;
  }
  const max = row.max ?? 100;
  const sc = row.score;
  if (sc != null) {
    return (
      <span className="text-xs font-medium px-3 py-1 rounded-full badge-completed tabular-nums">
        {sc} / {max}
      </span>
    );
  }
  return (
    <span className="text-xs font-medium px-3 py-1 rounded-full badge-pending tabular-nums">
      — / {max}
    </span>
  );
}

export default function Assignments() {
  const { role } = useAuth();
  const { t } = useLanguage();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const out: Row[] = [];
      try {
        if (role === "student") {
          const subRes = await api.get("/api/my-submissions/");
          const subMap = buildSubmissionIndex(asList<ApiSub>(subRes.data));
          const my = await api.get("/api/my-courses/");
          const enrollments = asList<{
            course?: { slug?: string; title?: string };
          }>(my.data);
          for (const en of enrollments) {
            const slug = en?.course?.slug;
            if (!slug) continue;
            const courseTitle = String(en.course?.title || "");
            const ar = await api.get(`/api/courses/${slug}/assignments/`);
            const list = asList<{
              id: string | number;
              title?: string;
              due_date?: string | null;
              max_points?: string | number;
              grading_type?: string;
            }>(ar.data);
            for (const a of list) {
              const aid = String(a.id);
              const sub = subMap.get(aid);
              const gt = String(a.grading_type || "SCORE").toUpperCase();
              const gradingLabel = gt === "PASS_FAIL" ? t("assignments.grading.passFail") : t("assignments.grading.points");
              const max = a.max_points != null && a.max_points !== "" ? Number(a.max_points) : 100;
              let statusKey: Row["statusKey"] = "not_submitted";
              let score: number | undefined;
              if (sub) {
                const st = sub.status.toUpperCase();
                if (st === "GRADED" || st === "RETURNED") {
                  if (gt === "PASS_FAIL") {
                    statusKey = "submitted";
                  } else if (sub.points != null) {
                    score = sub.points;
                    statusKey = "points";
                  } else {
                    statusKey = "submitted";
                  }
                } else {
                  statusKey = "in_progress";
                }
              }
              out.push({
                id: `${slug}:${a.id}`,
                title: String(a.title || ""),
                courseTitle,
                dueDisplay: a.due_date ? new Date(a.due_date).toLocaleDateString("ru-RU") : "—",
                gradingLabel,
                href: `/student/courses/${slug}/assignments/${a.id}`,
                statusKey,
                score,
                max: Number.isFinite(max) ? max : 100,
              });
            }
          }
        } else if (role === "teacher") {
          const mine = await api.get("/api/teacher/courses/");
          const courses = asList<{ id?: string | number; slug?: string; title?: string }>(mine.data);
          for (const c of courses) {
            const slug = c?.slug;
            if (!slug) continue;
            const ar = await api.get(`/api/courses/${slug}/assignments/`);
            const list = asList(ar.data);
            for (const a of list) {
              out.push({
                id: `${c.id}:${a.id}`,
                title: String(a.title || ""),
                courseTitle: String(c.title || ""),
                dueDisplay: a.due_date ? new Date(a.due_date).toLocaleDateString("ru-RU") : "—",
                gradingLabel: t("assignments.grading.points"),
                href: `/teacher/courses/${c.id}/manage/assignments/${a.id}`,
                statusKey: "in_progress",
                max: a.max_points ?? 100,
              });
            }
          }
        }
        if (!cancelled) setRows(out);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [role, t]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.title.toLowerCase().includes(q) || r.courseTitle.toLowerCase().includes(q));
  }, [rows, query]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-heading font-bold">{t("assignments.title")}</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("assignments.searchPlaceholder")}
              className="h-10 pl-10 pr-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 w-56 max-w-full"
            />
          </div>
        </div>

        <div className="glass card-elevated rounded-2xl overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_150px_120px_100px_140px] gap-4 p-4 border-b border-border/50 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <span>{t("assignments.col.title")}</span>
            <span>{t("assignments.col.course")}</span>
            <span>{t("assignments.col.type")}</span>
            <span>{t("assignments.col.due")}</span>
            <span>{t("assignments.col.status")}</span>
          </div>
          <div className="md:hidden p-4 border-b border-border/50 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {t("assignments.col.mobileList")}
          </div>
          {loading ? <p className="p-4 text-sm text-muted-foreground">Загрузка…</p> : null}
          {!loading && filtered.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Заданий пока нет.</p> : null}
          {filtered.map((r) => (
            <Link
              key={r.id}
              to={r.href}
              className="grid md:grid-cols-[1fr_150px_120px_100px_140px] gap-4 p-4 border-b border-border/30 last:border-0 hover:bg-secondary/40 transition-colors md:items-center cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium">{r.title}</p>
                <p className="text-xs text-muted-foreground md:hidden mt-1">{r.courseTitle}</p>
              </div>
              <p className="text-sm text-muted-foreground hidden md:block truncate">{r.courseTitle}</p>
              <p className="text-xs text-muted-foreground">{r.gradingLabel}</p>
              <p className="text-sm text-muted-foreground">{r.dueDisplay}</p>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill row={r} t={t} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
