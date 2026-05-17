import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatCard } from "@/components/SharedUI";
import { Button } from "@/components/ui/button";
import { BookOpen, ClipboardList, CheckCircle2, FileDown, ChevronDown, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { csvDateStamp, downloadCsv, escapeCsvCell } from "@/lib/downloadCsv";

type WorkRow = {
  assignment_id: number;
  title: string;
  course_id: string;
  course_title: string;
  course_slug: string;
};

type AnalyticsData = {
  courses_count: number;
  courses: { id: string; title: string; slug: string }[];
  submitted_count: number;
  missing_count: number;
  submitted: WorkRow[];
  missing: WorkRow[];
  submission_ratio_percent: number;
};

export default function StudentAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [openSubmitted, setOpenSubmitted] = useState(false);
  const [openMissing, setOpenMissing] = useState(false);
  const [openCourses, setOpenCourses] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void api
      .get<AnalyticsData>("/api/student/analytics/")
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

  const d = data ?? {
    courses_count: 0,
    courses: [],
    submitted_count: 0,
    missing_count: 0,
    submitted: [],
    missing: [],
    submission_ratio_percent: 0,
  };

  function exportCsv() {
    const lines: string[] = [];
    lines.push(["Показатель", "Значение"].map(escapeCsvCell).join(","));
    lines.push(["Курсов", d.courses_count].map(escapeCsvCell).join(","));
    lines.push(["Сдано работ", d.submitted_count].map(escapeCsvCell).join(","));
    lines.push(["Не сдано", d.missing_count].map(escapeCsvCell).join(","));
    lines.push(["% сданных", d.submission_ratio_percent].map(escapeCsvCell).join(","));
    lines.push("");
    lines.push(["Курс", "Slug"].map(escapeCsvCell).join(","));
    for (const c of d.courses) {
      lines.push([c.title, c.slug].map(escapeCsvCell).join(","));
    }
    lines.push("");
    lines.push(["Задание", "Курс", "Статус"].map(escapeCsvCell).join(","));
    for (const w of d.submitted) {
      lines.push([w.title, w.course_title, "сдано"].map(escapeCsvCell).join(","));
    }
    for (const w of d.missing) {
      lines.push([w.title, w.course_title, "не сдано"].map(escapeCsvCell).join(","));
    }
    downloadCsv(`student_analytics_${csvDateStamp()}.csv`, lines.join("\r\n"));
  }

  function WorkList({ rows, label }: { rows: WorkRow[]; label: string }) {
    if (!rows.length) return <p className="px-4 pb-3 text-sm text-muted-foreground">Нет записей</p>;
    return (
      <ul className="px-4 pb-3 space-y-2 max-h-48 overflow-y-auto">
        {rows.map((w) => (
          <li key={`${w.course_id}-${w.assignment_id}`} className="text-sm border-l-2 border-primary/30 pl-2">
            <span className="font-medium">{w.title}</span>
            <span className="block text-xs text-muted-foreground">{w.course_title}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold">Аналитика</h1>
            <p className="text-muted-foreground text-sm mt-1">Ваши курсы и статус заданий</p>
          </div>
          <Button type="button" variant="outline" className="rounded-xl gap-2" onClick={exportCsv} disabled={loading}>
            <FileDown className="w-4 h-4" />
            CSV
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Загрузка…</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard label="Курсов" value={d.courses_count} icon={BookOpen} />
              <StatCard
                label="Сдано / не сдано"
                value={`${d.submitted_count} / ${d.missing_count}`}
                icon={ClipboardList}
              />
              <StatCard label="Сдано работ" value={d.submitted_count} icon={CheckCircle2} />
              <StatCard
                label="Доля сданных"
                value={`${d.submission_ratio_percent}%`}
                icon={ClipboardList}
              />
            </div>

            <div className="glass card-elevated rounded-2xl overflow-hidden">
              <button
                type="button"
                className="w-full flex items-center justify-between p-4 hover:bg-secondary/30"
                onClick={() => setOpenCourses((v) => !v)}
              >
                <span className="font-medium">Мои курсы ({d.courses_count})</span>
                {openCourses ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {openCourses ? (
                <ul className="border-t border-border/50 divide-y max-h-48 overflow-y-auto">
                  {d.courses.map((c) => (
                    <li key={c.id} className="px-4 py-2 text-sm">
                      {c.title}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="glass card-elevated rounded-2xl overflow-hidden">
              <button
                type="button"
                className="w-full flex items-center justify-between p-4 hover:bg-secondary/30"
                onClick={() => setOpenSubmitted((v) => !v)}
              >
                <span className="font-medium">Сданные работы ({d.submitted_count})</span>
                {openSubmitted ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {openSubmitted ? <WorkList rows={d.submitted} label="сдано" /> : null}
            </div>

            <div className="glass card-elevated rounded-2xl overflow-hidden">
              <button
                type="button"
                className="w-full flex items-center justify-between p-4 hover:bg-secondary/30"
                onClick={() => setOpenMissing((v) => !v)}
              >
                <span className="font-medium">Не сданные работы ({d.missing_count})</span>
                {openMissing ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {openMissing ? <WorkList rows={d.missing} label="не сдано" /> : null}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
