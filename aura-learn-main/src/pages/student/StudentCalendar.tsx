import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { parseISO, isSameDay, startOfDay, format } from "date-fns";
import { ru } from "date-fns/locale";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Calendar } from "@/components/ui/calendar";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { cn } from "@/lib/utils";

type CourseDeadlineEvent = {
  key: string;
  courseId: string;
  courseTitle: string;
  assignmentId: string;
  title: string;
  dueDateISO: string;
  gradingType: "pass_fail" | "points";
  status: "submitted" | "not_submitted" | "in_progress";
  score?: number;
  maxScore?: number;
};

type ApiCourseSummary = { slug: string; title?: string };
type ApiAssignmentSummary = {
  id: string | number;
  title?: string;
  due_date?: string | null;
  max_points?: string | number;
  grading_type?: string;
};

type ApiSub = {
  assignment: number | string | { id: number };
  status?: string;
  grade?: { points_earned?: string | number } | null;
};

type CampusEvent = { key: string; id: number; title: string; startISO: string; location: string };

type ApiCommunityEvent = {
  id: number;
  title?: string;
  start_datetime?: string;
  location?: string;
  is_registered?: boolean;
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

function mapAssignmentToEvent(
  a: ApiAssignmentSummary,
  course: ApiCourseSummary,
  sub?: { status: string; points?: number }
): CourseDeadlineEvent | null {
  const due = a.due_date;
  if (due == null || String(due).trim() === "") return null;
  const d = new Date(String(due));
  if (Number.isNaN(d.getTime())) return null;
  const dueDateISO = d.toISOString();
  const gtRaw = String(a.grading_type || "SCORE").toUpperCase();
  const gradingType: CourseDeadlineEvent["gradingType"] = gtRaw === "PASS_FAIL" ? "pass_fail" : "points";
  let status: CourseDeadlineEvent["status"] = "not_submitted";
  let score: number | undefined;
  if (sub) {
    const st = sub.status.toUpperCase();
    if (st === "GRADED" || st === "RETURNED") {
      status = "submitted";
      if (gradingType === "points" && sub.points != null) score = sub.points;
    } else {
      status = "in_progress";
    }
  }
  return {
    key: `${course.slug}-${a.id}`,
    courseId: String(course.slug),
    courseTitle: String(course.title || ""),
    assignmentId: String(a.id),
    title: String(a.title || ""),
    dueDateISO,
    gradingType,
    status,
    score,
    maxScore: Number(a.max_points ?? 100),
  };
}

function startDay(d: Date) {
  return startOfDay(d);
}

function buildDeadlineModifiers(deadlines: CourseDeadlineEvent[], today: Date) {
  const t = startDay(today).getTime();
  const byIso = new Map<string, CourseDeadlineEvent[]>();
  for (const d of deadlines) {
    if (!byIso.has(d.dueDateISO)) byIso.set(d.dueDateISO, []);
    byIso.get(d.dueDateISO)!.push(d);
  }
  const overdue: Date[] = [];
  const upcoming: Date[] = [];
  const doneOnly: Date[] = [];
  for (const [iso, list] of byIso) {
    const day = startDay(parseISO(iso));
    const dayT = day.getTime();
    const hasOverdue = list.some((x) => x.status === "not_submitted" && dayT < t);
    const allSubmitted = list.length > 0 && list.every((x) => x.status === "submitted");
    const hasOpen = list.some((x) => x.status === "not_submitted" || x.status === "in_progress");
    if (hasOverdue) overdue.push(day);
    else if (hasOpen && dayT >= t) upcoming.push(day);
    else if (allSubmitted) doneOnly.push(day);
    else if (hasOpen) upcoming.push(day);
  }
  return { overdue, upcoming, doneOnly };
}

function GradingTag({ g }: { g: CourseDeadlineEvent["gradingType"] }) {
  return (
    <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full border", g === "pass_fail" ? "badge-draft" : "badge-completed")}>
      {g === "pass_fail" ? "Зачёт / Незачёт" : "Баллы"}
    </span>
  );
}

function StatusLine({ e }: { e: CourseDeadlineEvent }) {
  if (e.gradingType === "pass_fail") {
    if (e.status === "submitted") return <span className="text-success text-xs">Сдано</span>;
    if (e.status === "not_submitted") return <span className="text-destructive text-xs">Не сдано</span>;
    return <span className="text-warning text-xs">В процессе</span>;
  }
  const max = e.maxScore ?? 100;
  if (e.score != null) return <span className="text-xs tabular-nums">{e.score} / {max}</span>;
  if (e.status === "submitted") return <span className="text-success text-xs">Сдано</span>;
  return <span className="text-muted-foreground text-xs">Не сдано</span>;
}

export default function StudentCalendar() {
  const [selected, setSelected] = useState<Date | undefined>(() => new Date());
  const [deadlines, setDeadlines] = useState<CourseDeadlineEvent[]>([]);
  const [campusEvents, setCampusEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const out: CourseDeadlineEvent[] = [];
      try {
        const subRes = await api.get("/api/my-submissions/");
        const subIdx = buildSubmissionIndex(asList<ApiSub>(subRes.data));
        const my = await api.get("/api/my-courses/");
        const enrollments = asList<{ course?: ApiCourseSummary }>(my.data);
        const evRes = await api.get("/api/community-events/", { params: { page_size: 200 } }).catch(() => ({ data: [] }));
        const rawEv = asList<ApiCommunityEvent>(evRes.data);
        const reg = rawEv
          .filter((x) => x.is_registered && x.start_datetime)
          .map((x) => ({
            key: `ev-${x.id}`,
            id: x.id,
            title: String(x.title || ""),
            startISO: new Date(String(x.start_datetime)).toISOString(),
            location: String(x.location || ""),
          }));
        if (!cancelled) setCampusEvents(reg);
        for (const en of enrollments) {
          const course = en?.course;
          if (!course?.slug) continue;
          const ar = await api.get(`/api/courses/${course.slug}/assignments/`);
          const list = asList<ApiAssignmentSummary>(ar.data);
          for (const a of list) {
            const ev = mapAssignmentToEvent(a, course, subIdx.get(String(a.id)));
            if (ev) out.push(ev);
          }
        }
        if (!cancelled) setDeadlines(out);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const today = useMemo(() => new Date(), []);

  const { overdue, upcoming, doneOnly } = useMemo(
    () => buildDeadlineModifiers(deadlines, today),
    [deadlines, today]
  );

  const eventDays = useMemo(() => {
    const days: Date[] = [];
    for (const e of campusEvents) {
      const d = startDay(parseISO(e.startISO));
      days.push(d);
    }
    return days;
  }, [campusEvents]);

  const selectedItems = useMemo(() => {
    if (!selected) return [];
    return deadlines.filter((d) => isSameDay(startDay(parseISO(d.dueDateISO)), startDay(selected)));
  }, [deadlines, selected]);

  const selectedCampus = useMemo(() => {
    if (!selected) return [];
    return campusEvents.filter((e) => isSameDay(startDay(parseISO(e.startISO)), startDay(selected)));
  }, [campusEvents, selected]);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-heading font-bold">Календарь</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Дедлайны заданий, записанные мероприятия и важные даты. Красный — просроченные задания без сдачи, жёлтый —
            открытые сроки, зелёный — всё сдано, синяя обводка — есть мероприятие.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="glass card-elevated rounded-2xl p-4 w-full md:w-auto shrink-0">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={setSelected}
              locale={ru}
              className="rounded-xl"
              modifiers={{ overdue, upcoming, done: doneOnly, event: eventDays }}
              modifiersClassNames={{
                overdue: "bg-destructive/15 text-destructive ring-1 ring-destructive/30",
                upcoming: "bg-warning/15 text-foreground ring-1 ring-warning/40",
                done: "bg-success/15 text-success ring-1 ring-success/30",
                event: "ring-2 ring-primary/50",
              }}
            />
          </div>

          <div className="glass card-elevated rounded-2xl p-4 flex-1 min-h-[200px] w-full">
            <h3 className="font-heading font-semibold text-sm mb-3">
              {selected ? format(selected, "d MMMM yyyy", { locale: ru }) : "Выберите дату"}
            </h3>
            {loading ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
            {!loading && deadlines.length === 0 && campusEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">Нет дедлайнов и записанных мероприятий.</p>
            ) : null}
            {!loading &&
            (deadlines.length > 0 || campusEvents.length > 0) &&
            selectedItems.length === 0 &&
            selectedCampus.length === 0 ? (
              <p className="text-sm text-muted-foreground">На эту дату событий нет.</p>
            ) : null}
            {!loading && selectedCampus.length > 0 ? (
              <ul className="space-y-3 mb-4">
                {selectedCampus.map((e) => (
                  <li key={e.key}>
                    <Link
                      to="/student/events"
                      className="block rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-1 hover:bg-primary/10 transition-colors"
                    >
                      <p className="text-xs font-medium text-primary">Мероприятие</p>
                      <p className="text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.location}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {!loading && selectedItems.length > 0 ? (
              <ul className="space-y-3">
                {selectedItems.map((e) => (
                  <li key={e.key}>
                    <Link
                      to={`/student/courses/${e.courseId}/assignments/${e.assignmentId}`}
                      className="block rounded-xl border border-border/50 p-3 space-y-2 hover:bg-secondary/40 transition-colors"
                    >
                      <p className="text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.courseTitle}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <GradingTag g={e.gradingType} />
                        <StatusLine e={e} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
