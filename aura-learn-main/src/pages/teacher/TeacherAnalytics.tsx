import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatCard } from "@/components/SharedUI";
import { Button } from "@/components/ui/button";
import { Users, BookOpen, ClipboardList, FileDown, ChevronDown, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { csvDateStamp, downloadCsv, escapeCsvCell } from "@/lib/downloadCsv";

type CourseRow = {
  id: string;
  slug: string;
  title: string;
  status?: string;
  student_count: number;
  students: { id: string; full_name: string; username: string }[];
};

type StudentRow = {
  id: string;
  full_name: string;
  username: string;
  courses: { id: string; title: string; slug: string }[];
};

type AssignmentItem = {
  assignment_id: number;
  assignment_title: string;
  course_id: string;
  course_title: string;
  course_slug: string;
  submitted: boolean;
  status: string | null;
};

type AnalyticsData = {
  total_students: number;
  total_courses: number;
  pending_submissions: number;
  students: StudentRow[];
  courses: CourseRow[];
  student_assignments: {
    student_id: string;
    student_name: string;
    username: string;
    items: AssignmentItem[];
  }[];
};

export default function TeacherAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [openStudents, setOpenStudents] = useState(false);
  const [openCourses, setOpenCourses] = useState(false);
  const [openStudentId, setOpenStudentId] = useState<string | null>(null);
  const [openCourseId, setOpenCourseId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api
      .get<AnalyticsData>("/api/teacher/analytics/")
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
    total_students: 0,
    total_courses: 0,
    pending_submissions: 0,
    students: [],
    courses: [],
    student_assignments: [],
  };

  function exportCsv() {
    const lines: string[] = [];
    lines.push(["Показатель", "Значение"].map(escapeCsvCell).join(","));
    lines.push(["Студентов", d.total_students].map(escapeCsvCell).join(","));
    lines.push(["Курсов", d.total_courses].map(escapeCsvCell).join(","));
    lines.push(["На проверке", d.pending_submissions].map(escapeCsvCell).join(","));
    lines.push("");
    lines.push(["Студент", "Логин", "Курсы"].map(escapeCsvCell).join(","));
    for (const s of d.students) {
      lines.push(
        [s.full_name, s.username, s.courses.map((c) => c.title).join("; ")]
          .map((c) => escapeCsvCell(String(c)))
          .join(",")
      );
    }
    lines.push("");
    lines.push(["Курс", "Slug", "Студентов", "Студенты"].map(escapeCsvCell).join(","));
    for (const c of d.courses) {
      lines.push(
        [c.title, c.slug, c.student_count, c.students.map((s) => s.full_name).join("; ")]
          .map((x) => escapeCsvCell(String(x)))
          .join(",")
      );
    }
    lines.push("");
    lines.push(["Студент", "Курс", "Задание", "Сдано"].map(escapeCsvCell).join(","));
    for (const block of d.student_assignments) {
      for (const item of block.items) {
        lines.push(
          [block.student_name, item.course_title, item.assignment_title, item.submitted ? "да" : "нет"]
            .map((x) => escapeCsvCell(String(x)))
            .join(",")
        );
      }
    }
    downloadCsv(`teacher_analytics_${csvDateStamp()}.csv`, lines.join("\r\n"));
  }

  const studentWork = openStudentId
    ? d.student_assignments.find((x) => x.student_id === openStudentId)
    : null;

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold">Аналитика преподавателя</h1>
            <p className="text-muted-foreground text-sm mt-1">Студенты, курсы и статус заданий</p>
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard label="Студентов" value={d.total_students} icon={Users} />
              <StatCard label="Курсов" value={d.total_courses} icon={BookOpen} />
              <StatCard label="На проверке" value={d.pending_submissions} icon={ClipboardList} />
            </div>

            <div className="glass card-elevated rounded-2xl overflow-hidden">
              <button
                type="button"
                className="w-full flex items-center justify-between p-4 hover:bg-secondary/30"
                onClick={() => setOpenStudents((v) => !v)}
              >
                <span className="font-medium">Студенты и их курсы</span>
                {openStudents ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {openStudents ? (
                <ul className="border-t border-border/50 divide-y max-h-64 overflow-y-auto">
                  {d.students.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        className="w-full text-left px-4 py-2 text-sm hover:bg-secondary/20"
                        onClick={() => setOpenStudentId((id) => (id === s.id ? null : s.id))}
                      >
                        {s.full_name} <span className="text-muted-foreground">@{s.username}</span>
                      </button>
                      {openStudentId === s.id ? (
                        <ul className="px-4 pb-2 space-y-1">
                          {s.courses.map((c) => (
                            <li key={c.id} className="text-xs text-muted-foreground border-l-2 border-primary/30 pl-2">
                              {c.title}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="glass card-elevated rounded-2xl overflow-hidden">
              <button
                type="button"
                className="w-full flex items-center justify-between p-4 hover:bg-secondary/30"
                onClick={() => setOpenCourses((v) => !v)}
              >
                <span className="font-medium">Курсы и студенты</span>
                {openCourses ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {openCourses ? (
                <ul className="border-t border-border/50 divide-y max-h-64 overflow-y-auto">
                  {d.courses.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        className="w-full text-left px-4 py-2 text-sm hover:bg-secondary/20 flex justify-between gap-2"
                        onClick={() => setOpenCourseId((id) => (id === c.id ? null : c.id))}
                      >
                        <Link to={`/teacher/courses/${c.slug}/manage`} className="font-medium hover:text-primary" onClick={(e) => e.stopPropagation()}>
                          {c.title}
                        </Link>
                        <span className="text-muted-foreground tabular-nums">{c.student_count}</span>
                      </button>
                      {openCourseId === c.id ? (
                        <ul className="px-4 pb-2 space-y-1">
                          {c.students.map((st) => (
                            <li key={st.id} className="text-xs text-muted-foreground pl-2">
                              {st.full_name}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {studentWork ? (
              <div className="glass card-elevated rounded-2xl p-4 space-y-2">
                <h3 className="font-medium">Задания: {studentWork.student_name}</h3>
                <ul className="text-sm space-y-1 max-h-48 overflow-y-auto">
                  {studentWork.items.map((item) => (
                    <li key={`${item.course_id}-${item.assignment_id}`} className="flex justify-between gap-2 border-b border-border/30 pb-1">
                      <span>
                        {item.assignment_title}
                        <span className="block text-xs text-muted-foreground">{item.course_title}</span>
                      </span>
                      <span className={item.submitted ? "text-success text-xs shrink-0" : "text-destructive text-xs shrink-0"}>
                        {item.submitted ? "Сдано" : "Не сдано"}
                      </span>
                    </li>
                  ))}
                  {studentWork.items.length === 0 ? <li className="text-muted-foreground">Нет заданий</li> : null}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
