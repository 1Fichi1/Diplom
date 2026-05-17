import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/components/AuthProvider";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { ChevronRight } from "lucide-react";

type GradeRow = {
  id: number | string;
  submission?: number | string;
  assignment_id?: number;
  assignment_title?: string;
  course_slug?: string;
  max_points?: string | number | null;
  points_earned?: string | number | null;
  feedback?: string;
};

function formatGrade(points: string | number | null | undefined, max?: string | number | null) {
  const p = points != null && points !== "" ? Number(points) : null;
  const m = max != null && max !== "" ? Number(max) : null;
  if (p == null || Number.isNaN(p)) return "—";
  if (m != null && !Number.isNaN(m) && m > 0) return `${p} / ${m}`;
  return String(p);
}

function StudentResults() {
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    void api
      .get("/api/grades/")
      .then((r) => {
        if (!cancelled) setGrades(asList<GradeRow>(r.data));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-heading font-bold">Мои результаты</h1>
        {loading ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
        {!loading && grades.length === 0 ? <p className="text-sm text-muted-foreground">Оценок пока нет.</p> : null}
        <div className="space-y-3">
          {grades.map((g) => {
            const title = g.assignment_title?.trim() || `Задание #${g.assignment_id ?? g.submission}`;
            const slug = g.course_slug;
            const aid = g.assignment_id;
            const href = slug && aid != null ? `/student/courses/${slug}/assignments/${aid}` : null;
            const score = formatGrade(g.points_earned, g.max_points);
            const inner = (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{title}</p>
                  {g.feedback ? <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{g.feedback}</p> : null}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-lg font-heading font-bold text-primary tabular-nums">{score}</span>
                  {href ? <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" /> : null}
                </div>
              </>
            );
            return href ? (
              <Link
                key={g.id}
                to={href}
                className="glass card-elevated rounded-2xl p-4 flex items-center justify-between gap-4 hover:bg-secondary/30 transition-colors group"
              >
                {inner}
              </Link>
            ) : (
              <div key={g.id} className="glass card-elevated rounded-2xl p-4 flex items-center justify-between gap-4">
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}

function TeacherJournal() {
  const [rows, setRows] = useState<Array<{ course: string; count: number }>>([]);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const courseRes = await api.get("/api/teacher/courses/");
      const courses = asList<{ title?: string; slug?: string }>(courseRes.data);
      const out: Array<{ course: string; count: number }> = [];
      for (const c of courses) {
        if (!c.slug) continue;
        const gb = await api.get(`/api/teacher/gradebook/${c.slug}/`);
        out.push({ course: String(c.title || ""), count: asList(gb.data).length });
      }
      if (!cancelled) setRows(out);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const avgGrade = useMemo(() => {
    if (rows.length === 0) return 0;
    const total = rows.reduce((acc, c) => acc + c.count, 0);
    return Math.round(total / rows.length);
  }, [rows]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-heading font-bold">Оценки</h1>

        <div className="max-w-xs mx-auto sm:max-w-none sm:mx-0 sm:w-fit">
          <div className="glass card-elevated rounded-2xl p-6 text-center">
            <div className="w-20 h-20 rounded-full gradient-bg flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-heading font-bold text-primary-foreground">{avgGrade}%</span>
            </div>
            <p className="text-sm font-medium">Средний балл</p>
            <p className="text-xs text-muted-foreground">Среднее число проверок</p>
          </div>
        </div>

        <div className="glass card-elevated rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-border/50">
            <h3 className="font-heading font-semibold">Оценки по курсам</h3>
          </div>
          <div className="divide-y divide-border/30">
            {rows.map((c, idx) => (
              <div key={`${c.course}-${idx}`} className="p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium">{c.course}</p>
                  <p className="text-xs text-muted-foreground">Проверенных работ: {c.count}</p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="w-32 h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full gradient-bg rounded-full" style={{ width: `${Math.min(100, c.count)}%` }} />
                  </div>
                  <span className="text-sm font-medium w-12 text-right">{c.count}</span>
                  <span className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">#</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function Grades() {
  const { role } = useAuth();
  if (role === "student") return <StudentResults />;
  return <TeacherJournal />;
}
