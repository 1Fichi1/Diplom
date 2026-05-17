import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import type { CourseStatus } from "@/stores/adminMockStore";
import { useAdminMockStore } from "@/stores/adminMockStore";
import { ChevronDown, Plus } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { SearchInputField } from "@/components/SearchInputField";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Draft = {
  title: string;
  description: string;
  teacherIds: string[];
  enrolledStudentIds: string[];
  status: CourseStatus;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string | null;
};

function mapApiCourseStatus(s: string): CourseStatus {
  const u = String(s || "").toUpperCase();
  if (u === "DRAFT") return "draft";
  if (u === "ARCHIVED" || u === "SUSPENDED") return "archived";
  return "active";
}

export function AdminCourseEditorDialog({ open, onOpenChange, courseId }: Props) {
  const { t } = useLanguage();
  const users = useAdminMockStore((s) => s.users);
  const updateCourse = useAdminMockStore((s) => s.updateCourse);
  const deleteCourse = useAdminMockStore((s) => s.deleteCourse);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [studentOpen, setStudentOpen] = useState(false);
  const [teacherQ, setTeacherQ] = useState("");
  const [studentQ, setStudentQ] = useState("");
  const [teacherErr, setTeacherErr] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const teachers = useMemo(() => users.filter((u) => u.role === "teacher"), [users]);
  const students = useMemo(() => users.filter((u) => u.role === "student"), [users]);

  useEffect(() => {
    if (!open || !courseId) {
      if (!open) setDraft(null);
      return;
    }
    let cancelled = false;
    const fillFromLocal = () => {
      const loc = useAdminMockStore.getState().courses.find((c) => c.id === courseId);
      if (!loc) {
        setDraft(null);
        return;
      }
      setDraft({
        title: loc.title,
        description: loc.description,
        teacherIds: [...loc.teacherIds],
        enrolledStudentIds: [...loc.enrolledStudentIds],
        status: loc.status,
      });
      setTeacherErr(null);
      setTeacherQ("");
      setStudentQ("");
    };
    void api
      .get(`/api/courses/${courseId}/`)
      .then((res) => {
        if (cancelled) return;
        const c = res.data as Record<string, unknown>;
        const tid = (c.teacher_ids as unknown[]) || [];
        const eid = (c.enrolled_student_ids as unknown[]) || [];
        setDraft({
          title: String(c.title || ""),
          description: String(c.description || ""),
          teacherIds: Array.isArray(tid) ? tid.map(String) : [],
          enrolledStudentIds: Array.isArray(eid) ? eid.map(String) : [],
          status: mapApiCourseStatus(String(c.status || "PUBLISHED")),
        });
        setTeacherErr(null);
        setTeacherQ("");
        setStudentQ("");
      })
      .catch(() => {
        if (!cancelled) fillFromLocal();
      });
    return () => {
      cancelled = true;
    };
  }, [open, courseId]);

  const filteredTeachers = useMemo(() => {
    const q = teacherQ.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [teachers, teacherQ]);

  const filteredStudents = useMemo(() => {
    const q = studentQ.trim().toLowerCase();
    let list = students;
    if (draft) list = list.filter((s) => !draft.enrolledStudentIds.includes(s.id));
    if (!q) return list;
    return list.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [students, studentQ, draft]);

  function onSave() {
    if (!courseId || !draft) return;
    if (draft.teacherIds.length === 0) {
      setTeacherErr("Нужен хотя бы один преподаватель.");
      return;
    }
    setTeacherErr(null);
    updateCourse(courseId, {
      title: draft.title.trim(),
      description: draft.description.trim(),
      teacherIds: draft.teacherIds,
      enrolledStudentIds: draft.enrolledStudentIds,
      status: draft.status,
    });
    onOpenChange(false);
  }

  function removeTeacher(id: string) {
    if (!draft) return;
    if (draft.teacherIds.length <= 1) {
      setTeacherErr("Нельзя удалить последнего преподавателя.");
      return;
    }
    setTeacherErr(null);
    setDraft({ ...draft, teacherIds: draft.teacherIds.filter((t) => t !== id) });
  }

  function addTeacher(id: string) {
    if (!draft || draft.teacherIds.includes(id)) return;
    setTeacherErr(null);
    setDraft({ ...draft, teacherIds: [...draft.teacherIds, id] });
    setTeacherOpen(false);
    setTeacherQ("");
  }

  function removeStudent(id: string) {
    if (!draft) return;
    setDraft({ ...draft, enrolledStudentIds: draft.enrolledStudentIds.filter((s) => s !== id) });
  }

  function addStudent(id: string) {
    if (!draft || draft.enrolledStudentIds.includes(id)) return;
    setDraft({ ...draft, enrolledStudentIds: [...draft.enrolledStudentIds, id] });
    setStudentOpen(false);
    setStudentQ("");
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {draft && courseId ? (
          <>
            <DialogHeader>
              <DialogTitle>Редактор курса</DialogTitle>
              <DialogDescription>Изменения сохраняются в базе данных.</DialogDescription>
            </DialogHeader>
            <div className="space-y-5 py-2">
              <div>
                <label className="text-sm font-medium mb-1.5 block" htmlFor="acd-title">
                  Название
                </label>
                <input
                  id="acd-title"
                  value={draft.title}
                  onChange={(e) => setDraft((d) => (d ? { ...d, title: e.target.value } : d))}
                  className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block" htmlFor="acd-desc">
                  Описание
                </label>
                <textarea
                  id="acd-desc"
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft((d) => (d ? { ...d, description: e.target.value } : d))}
                  className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y min-h-[100px]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-medium">Преподаватели</span>
                  <Popover open={teacherOpen} onOpenChange={setTeacherOpen}>
                    <PopoverTrigger asChild>
                      <Button type="button" variant="outline" size="sm" className="rounded-xl gap-1">
                        Добавить преподавателя <ChevronDown className="w-3.5 h-3.5" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 p-0" align="end">
                      <div className="p-2 border-b border-border">
                        <SearchInputField
                          value={teacherQ}
                          onChange={setTeacherQ}
                          placeholder={t("search.users")}
                          inputClassName="h-9 rounded-lg text-sm"
                        />
                      </div>
                      <ul className="max-h-48 overflow-y-auto py-1">
                        {filteredTeachers
                          .filter((t) => !draft.teacherIds.includes(t.id))
                          .map((t) => (
                            <li key={t.id}>
                              <button
                                type="button"
                                className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60"
                                onClick={() => addTeacher(t.id)}
                              >
                                {t.fullName}
                                <span className="block text-xs text-muted-foreground">@{t.username}</span>
                              </button>
                            </li>
                          ))}
                        {filteredTeachers.every((t) => draft.teacherIds.includes(t.id)) ? (
                          <li className="px-3 py-2 text-xs text-muted-foreground">Все преподаватели уже добавлены.</li>
                        ) : null}
                      </ul>
                    </PopoverContent>
                  </Popover>
                </div>
                {teacherErr ? <p className="text-xs text-destructive mb-2">{teacherErr}</p> : null}
                <div className="flex flex-wrap gap-2">
                  {draft.teacherIds.map((tid) => {
                    const t = users.find((u) => u.id === tid);
                    return (
                      <span
                        key={tid}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs"
                      >
                        {t?.fullName ?? tid}
                        <button
                          type="button"
                          className="rounded-md px-1.5 py-0.5 hover:bg-secondary text-muted-foreground hover:text-foreground text-[11px] font-medium"
                          onClick={() => removeTeacher(tid)}
                        >
                          ✕ Убрать
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-medium">Студенты</span>
                  <Popover open={studentOpen} onOpenChange={setStudentOpen}>
                    <PopoverTrigger asChild>
                      <Button type="button" variant="outline" size="sm" className="rounded-xl gap-1">
                        <Plus className="w-3.5 h-3.5" /> Добавить студента
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 p-0" align="end">
                      <div className="p-2 border-b border-border">
                        <SearchInputField
                          value={studentQ}
                          onChange={setStudentQ}
                          placeholder={t("search.users")}
                          inputClassName="h-9 rounded-lg text-sm"
                        />
                      </div>
                      <ul className="max-h-48 overflow-y-auto py-1">
                        {filteredStudents.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60"
                              onClick={() => addStudent(s.id)}
                            >
                              {s.fullName}
                              <span className="block text-xs text-muted-foreground">@{s.username}</span>
                            </button>
                          </li>
                        ))}
                        {filteredStudents.length === 0 ? (
                          <li className="px-3 py-2 text-xs text-muted-foreground">Нет доступных студентов.</li>
                        ) : null}
                      </ul>
                    </PopoverContent>
                  </Popover>
                </div>
                {draft.enrolledStudentIds.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Нет записанных студентов.</p>
                ) : (
                  <ul className="space-y-2">
                    {draft.enrolledStudentIds.map((sid) => {
                      const st = users.find((u) => u.id === sid);
                      return (
                        <li key={sid} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                          <span>
                            {st?.fullName ?? sid}{" "}
                            <span className="text-muted-foreground">@{st?.username ?? "—"}</span>
                          </span>
                          <Button type="button" variant="ghost" size="sm" className="text-destructive shrink-0 h-8 px-2" onClick={() => removeStudent(sid)}>
                            ✕ Убрать
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block" htmlFor="acd-status">
                  Статус
                </label>
                <select
                  id="acd-status"
                  value={draft.status}
                  onChange={(e) => setDraft((d) => (d ? { ...d, status: e.target.value as CourseStatus } : d))}
                  className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="active">Активен</option>
                  <option value="draft">Черновик</option>
                  <option value="archived">Архив</option>
                </select>
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-0 flex-col sm:flex-row sm:justify-between">
              <Button type="button" variant="destructive" className="rounded-xl sm:mr-auto" onClick={() => setDeleteOpen(true)}>
                В архив
              </Button>
              <div className="flex gap-2 sm:justify-end">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Отмена
                </Button>
                <Button type="button" onClick={onSave}>
                  Сохранить
                </Button>
              </div>
            </DialogFooter>
          </>
        ) : null}
        </DialogContent>
      </Dialog>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Отправить курс в архив?</AlertDialogTitle>
            <AlertDialogDescription>
              Курс получит статус «Архив» и исчезнет из активных списков. Данные сохраняются на сервере.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!courseId) return;
                void deleteCourse(courseId).then(() => {
                  setDeleteOpen(false);
                  onOpenChange(false);
                });
              }}
            >
              В архив
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
