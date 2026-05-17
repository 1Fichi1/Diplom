import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { FileDown, ChevronDown, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { csvDateStamp, downloadCsv, escapeCsvCell } from "@/lib/downloadCsv";

const roleChartConfig = {
  students: { label: "Студенты", color: "hsl(var(--primary))" },
  teachers: { label: "Преподаватели", color: "hsl(var(--chart-2))" },
} as const;

type CourseRef = { id: string; title: string; slug?: string; status?: string };
type PersonCourses = {
  id: string;
  full_name: string;
  email?: string;
  course_count: number;
  courses: CourseRef[];
};

type DashboardData = {
  total_users: number;
  students: number;
  teachers: number;
  admins: number;
  active_courses: number;
  deleted_users: number;
  blocked_users: number;
  inactive_users: number;
  teachers_detail: PersonCourses[];
  students_detail: PersonCourses[];
};

function PersonList({
  title,
  rows,
  open,
  onToggle,
}: {
  title: string;
  rows: PersonCourses[];
  open: boolean;
  onToggle: () => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="glass card-elevated rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 p-4 text-left hover:bg-secondary/30 transition-colors"
      >
        <span className="font-heading font-semibold">{title}</span>
        <span className="text-sm text-muted-foreground tabular-nums">{rows.length}</span>
        {open ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
      </button>
      {open ? (
        <ul className="border-t border-border/50 divide-y divide-border/40 max-h-80 overflow-y-auto">
          {rows.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="w-full text-left px-4 py-3 hover:bg-secondary/20 text-sm flex items-center justify-between gap-2"
                onClick={() => setExpandedId((id) => (id === p.id ? null : p.id))}
              >
                <span>
                  <span className="font-medium">{p.full_name}</span>
                  {p.email ? <span className="block text-xs text-muted-foreground">{p.email}</span> : null}
                </span>
                <span className="text-muted-foreground tabular-nums shrink-0">{p.course_count} кур.</span>
              </button>
              {expandedId === p.id && p.courses.length > 0 ? (
                <ul className="px-4 pb-3 space-y-1">
                  {p.courses.map((c) => (
                    <li key={c.id} className="text-xs text-muted-foreground pl-2 border-l-2 border-primary/30">
                      {c.title}
                    </li>
                  ))}
                </ul>
              ) : expandedId === p.id ? (
                <p className="px-4 pb-3 text-xs text-muted-foreground">Нет курсов</p>
              ) : null}
            </li>
          ))}
          {rows.length === 0 ? <li className="px-4 py-3 text-sm text-muted-foreground">Нет данных</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

export default function AdminReports() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [openTeachers, setOpenTeachers] = useState(false);
  const [openStudents, setOpenStudents] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void api
      .get<DashboardData>("/api/admin/analytics/dashboard/")
      .then((r) => {
        if (!cancelled) setData(r.data);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = useMemo(
    () =>
      data ?? {
        total_users: 0,
        students: 0,
        teachers: 0,
        admins: 0,
        active_courses: 0,
        deleted_users: 0,
        blocked_users: 0,
        inactive_users: 0,
        teachers_detail: [],
        students_detail: [],
      },
    [data]
  );

  function exportCsv() {
    const lines: string[] = [];
    lines.push(["Показатель", "Значение"].map(escapeCsvCell).join(","));
    lines.push(["Всего пользователей", summary.total_users].map(escapeCsvCell).join(","));
    lines.push(["Студенты", summary.students].map(escapeCsvCell).join(","));
    lines.push(["Преподаватели", summary.teachers].map(escapeCsvCell).join(","));
    lines.push(["Администраторы", summary.admins].map(escapeCsvCell).join(","));
    lines.push(["Активных курсов", summary.active_courses].map(escapeCsvCell).join(","));
    lines.push(["Удалённые", summary.deleted_users].map(escapeCsvCell).join(","));
    lines.push(["Заблокированные", summary.blocked_users].map(escapeCsvCell).join(","));
    lines.push(["Неактивные", summary.inactive_users].map(escapeCsvCell).join(","));
    lines.push("");
    lines.push(["Преподаватель", "Email", "Курсов", "Курсы"].map(escapeCsvCell).join(","));
    for (const t of summary.teachers_detail) {
      lines.push(
        [t.full_name, t.email ?? "", t.course_count, t.courses.map((c) => c.title).join("; ")]
          .map((c) => escapeCsvCell(String(c)))
          .join(",")
      );
    }
    lines.push("");
    lines.push(["Студент", "Email", "Курсов", "Курсы"].map(escapeCsvCell).join(","));
    for (const s of summary.students_detail) {
      lines.push(
        [s.full_name, s.email ?? "", s.course_count, s.courses.map((c) => c.title).join("; ")]
          .map((c) => escapeCsvCell(String(c)))
          .join(",")
      );
    }
    downloadCsv(`analytics_${csvDateStamp()}.csv`, lines.join("\r\n"));
  }

  const roleBarData = useMemo(
    () => [
      { role: "Студенты", count: summary.students, fill: "var(--color-students)" },
      { role: "Преподаватели", count: summary.teachers, fill: "var(--color-teachers)" },
    ],
    [summary.students, summary.teachers]
  );

  const cards = [
    { label: "Всего пользователей", value: summary.total_users },
    { label: "Студенты", value: summary.students },
    { label: "Преподаватели", value: summary.teachers },
    { label: "Администраторы", value: summary.admins },
    { label: "Активных курсов", value: summary.active_courses },
    { label: "Удалённые", value: summary.deleted_users },
    { label: "Заблокированные", value: summary.blocked_users },
    { label: "Неактивные", value: summary.inactive_users },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold">Аналитика</h1>
            <p className="text-sm text-muted-foreground mt-1">Сводка по пользователям и курсам платформы</p>
          </div>
          <Button type="button" variant="outline" className="rounded-xl gap-2 shrink-0" onClick={exportCsv} disabled={loading}>
            <FileDown className="w-4 h-4" />
            Скачать CSV
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Загрузка…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {cards.map((c) => (
                <div key={c.label} className="glass card-elevated rounded-xl p-4">
                  <p className="text-2xl font-heading font-bold tabular-nums">{c.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{c.label}</p>
                </div>
              ))}
            </div>

            <div className="glass card-elevated rounded-2xl p-6">
              <h2 className="font-heading font-semibold mb-4">Студенты и преподаватели</h2>
              <ChartContainer config={roleChartConfig} className="h-[280px] w-full aspect-auto">
                <BarChart data={roleBarData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="role" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </div>

            <PersonList
              title="Курсы по преподавателям"
              rows={summary.teachers_detail}
              open={openTeachers}
              onToggle={() => setOpenTeachers((v) => !v)}
            />
            <PersonList
              title="Курсы по студентам"
              rows={summary.students_detail}
              open={openStudents}
              onToggle={() => setOpenStudents((v) => !v)}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
