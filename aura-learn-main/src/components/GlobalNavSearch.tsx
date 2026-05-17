import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { useLanguage } from "@/components/LanguageProvider";
import { useAdminMockStore } from "@/stores/adminMockStore";
import { cn } from "@/lib/utils";
import { SearchInputField } from "@/components/SearchInputField";

type TeacherCourse = { id: string; slug: string; title: string };
type RosterRow = { id: string; full_name: string; username: string };
type AssignmentRow = { id: number; title: string };
type LectureRow = { id: number; title: string; courseSlug: string; courseTitle: string };
type TaRow = { id: number; title: string; courseId: string; courseSlug: string; courseTitle: string };

type Props = { role: string };

export function GlobalNavSearch({ role }: Props) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  const adminUsers = useAdminMockStore((s) => s.users);
  const adminCourses = useAdminMockStore((s) => s.courses);
  const adminGroups = useAdminMockStore((s) => s.groups);
  const adminLoaded = useAdminMockStore((s) => s.loaded);
  const adminLoadAll = useAdminMockStore((s) => s.loadAll);

  const [teacherBundle, setTeacherBundle] = useState<{
    courses: TeacherCourse[];
    students: RosterRow[];
    assignments: TaRow[];
  } | null>(null);
  const [studentBundle, setStudentBundle] = useState<{
    courses: { slug: string; title: string }[];
    assignments: TaRow[];
    lectures: LectureRow[];
  } | null>(null);

  const loadTeacher = useCallback(async () => {
    try {
      const { data: raw } = await api.get("/api/teacher/courses/");
      const courses = asList<TeacherCourse>(raw);
      const { data: rosterRaw } = await api.get("/api/teacher/roster/");
      const students = Array.isArray(rosterRaw) ? (rosterRaw as RosterRow[]) : [];
      const assignmentChunks = await Promise.all(
        courses.map(async (c) => {
          try {
            const r = await api.get(`/api/courses/${c.slug}/assignments/`);
            const rows = asList<AssignmentRow>(r.data);
            return rows.map(
              (a): TaRow => ({
                id: a.id,
                title: a.title,
                courseId: String(c.id),
                courseSlug: c.slug,
                courseTitle: c.title,
              })
            );
          } catch {
            return [] as TaRow[];
          }
        })
      );
      setTeacherBundle({
        courses,
        students,
        assignments: assignmentChunks.flat(),
      });
    } catch {
      setTeacherBundle({ courses: [], students: [], assignments: [] });
    }
  }, []);

  const loadStudent = useCallback(async () => {
    try {
      type En = { course: { id: string; slug: string; title: string } };
      const { data } = await api.get("/api/my-courses/");
      const list = asList<En>(data);
      const courses = list.map((e) => ({ slug: e.course.slug, title: e.course.title }));
      const assignmentChunks = await Promise.all(
        courses.map(async (c) => {
          try {
            const r = await api.get(`/api/courses/${c.slug}/assignments/`);
            const rows = asList<AssignmentRow>(r.data);
            return rows.map(
              (a): TaRow => ({
                id: a.id,
                title: a.title,
                courseId: c.slug,
                courseSlug: c.slug,
                courseTitle: c.title,
              })
            );
          } catch {
            return [] as TaRow[];
          }
        })
      );
      const lectureChunks = await Promise.all(
        courses.map(async (c) => {
          try {
            const sec = await api.get(`/api/courses/${c.slug}/sections/`);
            const sections = asList<{ id: number; title?: string }>(sec.data);
            const pairs = await Promise.all(
              sections.map(async (s) => {
                try {
                  const lr = await api.get(`/api/sections/${s.id}/lessons/`);
                  const lessons = asList<{ id: number; title?: string }>(lr.data);
                  return lessons.map(
                    (l): LectureRow => ({
                      id: l.id,
                      title: String(l.title || ""),
                      courseSlug: c.slug,
                      courseTitle: c.title,
                    })
                  );
                } catch {
                  return [] as LectureRow[];
                }
              })
            );
            return pairs.flat();
          } catch {
            return [] as LectureRow[];
          }
        })
      );
      setStudentBundle({
        courses,
        assignments: assignmentChunks.flat(),
        lectures: lectureChunks.flat(),
      });
    } catch {
      setStudentBundle({ courses: [], assignments: [], lectures: [] });
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (role === "admin" && !adminLoaded) void adminLoadAll();
  }, [open, role, adminLoaded, adminLoadAll]);

  useEffect(() => {
    if (!open) return;
    if (role === "teacher" && !teacherBundle) void loadTeacher();
    if (role === "student" && !studentBundle) void loadStudent();
  }, [open, role, teacherBundle, studentBundle, loadTeacher, loadStudent]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const needle = q.trim().toLowerCase();

  const adminResults = useMemo(() => {
    if (role !== "admin" || !needle)
      return { users: [] as typeof adminUsers, courses: [] as typeof adminCourses, groups: [] as typeof adminGroups };
    return {
      users: adminUsers.filter(
        (u) =>
          (u.fullName ?? "").toLowerCase().includes(needle) ||
          (u.email ?? "").toLowerCase().includes(needle) ||
          (u.username ?? "").toLowerCase().includes(needle)
      ),
      courses: adminCourses.filter((c) => c.title.toLowerCase().includes(needle)),
      groups: adminGroups.filter((g) => g.name.toLowerCase().includes(needle)),
    };
  }, [role, needle, adminUsers, adminCourses, adminGroups]);

  const teacherResults = useMemo(() => {
    if (role !== "teacher" || !teacherBundle || !needle) {
      return { courses: [] as TeacherCourse[], students: [] as RosterRow[], assignments: [] as TaRow[] };
    }
    return {
      courses: teacherBundle.courses.filter((c) => c.title.toLowerCase().includes(needle)),
      students: teacherBundle.students.filter(
        (s) =>
          (s.full_name ?? "").toLowerCase().includes(needle) ||
          (s.username ?? "").toLowerCase().includes(needle)
      ),
      assignments: teacherBundle.assignments.filter((a) => a.title.toLowerCase().includes(needle)),
    };
  }, [role, needle, teacherBundle]);

  const studentResults = useMemo(() => {
    if (role !== "student" || !studentBundle || !needle) {
      return { courses: [] as { slug: string; title: string }[], assignments: [] as TaRow[], lectures: [] as LectureRow[] };
    }
    return {
      courses: studentBundle.courses.filter((c) => c.title.toLowerCase().includes(needle)),
      assignments: studentBundle.assignments.filter((a) => a.title.toLowerCase().includes(needle)),
      lectures: studentBundle.lectures.filter((l) => l.title.toLowerCase().includes(needle)),
    };
  }, [role, needle, studentBundle]);

  const hasResults =
    role === "admin"
      ? adminResults.users.length + adminResults.courses.length + adminResults.groups.length > 0
      : role === "teacher"
        ? teacherResults.courses.length + teacherResults.students.length + teacherResults.assignments.length > 0
        : role === "student"
          ? studentResults.courses.length + studentResults.assignments.length + studentResults.lectures.length > 0
          : false;

  function go(to: string) {
    navigate(to);
    setOpen(false);
    setQ("");
  }

  if (role !== "admin" && role !== "teacher" && role !== "student") {
    return null;
  }

  return (
    <div ref={wrapRef} className="relative flex-1 max-w-md min-w-0">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground md:w-auto md:min-w-[120px] md:justify-start md:gap-2 md:px-3"
          aria-label={t("search.search")}
        >
          <Search className="h-4 w-4" />
          <span className="hidden text-sm md:inline">{t("search.search")}</span>
        </button>
      ) : (
        <div className="w-full space-y-1">
          <SearchInputField
            value={q}
            onChange={setQ}
            placeholder={t("search.globalPlaceholder")}
            className="w-full"
            inputClassName="pr-10"
          />
          {needle ? (
            <div
              className={cn(
                "absolute left-0 right-0 top-full z-40 mt-1 max-h-[min(70vh,420px)] overflow-y-auto rounded-xl border border-border bg-card py-2 shadow-lg"
              )}
            >
              {!hasResults ? (
                <p className="px-3 py-2 text-sm text-muted-foreground">{t("search.noResults")}</p>
              ) : null}
              {role === "admin" ? (
                <>
                  {adminResults.users.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.users")}
                      </p>
                      {adminResults.users.slice(0, 12).map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/admin/users/${u.id}`)}
                        >
                          {u.fullName}
                          <span className="block text-xs text-muted-foreground">{u.email}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {adminResults.courses.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.courses")}
                      </p>
                      {adminResults.courses.slice(0, 12).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/admin/courses/${c.id}/manage`)}
                        >
                          {c.title}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {adminResults.groups.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.groups")}
                      </p>
                      {adminResults.groups.slice(0, 12).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/admin/schedule?group=${encodeURIComponent(g.id)}`)}
                        >
                          {g.name}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : null}
              {role === "teacher" ? (
                <>
                  {teacherResults.courses.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.courses")}
                      </p>
                      {teacherResults.courses.slice(0, 12).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/teacher/courses/${c.id}/manage`)}
                        >
                          {c.title}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {teacherResults.students.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.students")}
                      </p>
                      {teacherResults.students.slice(0, 12).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go("/teacher/students")}
                        >
                          {s.full_name}
                          <span className="block text-xs text-muted-foreground">@{s.username}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {teacherResults.assignments.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.assignments")}
                      </p>
                      {teacherResults.assignments.slice(0, 15).map((a) => (
                        <button
                          key={`${a.courseId}-${a.id}`}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/teacher/courses/${a.courseId}/manage/assignments/${a.id}`)}
                        >
                          {a.title}
                          <span className="block text-xs text-muted-foreground">{a.courseTitle}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : null}
              {role === "student" ? (
                <>
                  {studentResults.courses.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.courses")}
                      </p>
                      {studentResults.courses.slice(0, 12).map((c) => (
                        <button
                          key={c.slug}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/student/courses/${c.slug}`)}
                        >
                          {c.title}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {studentResults.assignments.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.assignments")}
                      </p>
                      {studentResults.assignments.slice(0, 15).map((a) => (
                        <button
                          key={`${a.courseSlug}-${a.id}`}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/student/courses/${a.courseSlug}/assignments/${a.id}`)}
                        >
                          {a.title}
                          <span className="block text-xs text-muted-foreground">{a.courseTitle}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {studentResults.lectures.length ? (
                    <div className="px-2 py-1">
                      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("search.category.lectures")}
                      </p>
                      {studentResults.lectures.slice(0, 20).map((l) => (
                        <button
                          key={`${l.courseSlug}-${l.id}`}
                          type="button"
                          className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-secondary/60"
                          onClick={() => go(`/student/courses/${l.courseSlug}/lectures/${l.id}`)}
                        >
                          {l.title || "—"}
                          <span className="block text-xs text-muted-foreground">{l.courseTitle}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
