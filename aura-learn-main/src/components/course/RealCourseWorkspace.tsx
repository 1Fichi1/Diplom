import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Link, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLanguage } from "@/components/LanguageProvider";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { cn } from "@/lib/utils";
import { ChevronDown, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAdminMockStore } from "@/stores/adminMockStore";
import { SearchInputField } from "@/components/SearchInputField";

function assignmentApiErrorMessage(err: unknown, fallback: string): string {
  if (!isAxiosError(err)) return fallback;
  const data = err.response?.data;
  if (!data || typeof data !== "object") return fallback;
  const d = data as Record<string, unknown>;
  if (typeof d.detail === "string") return d.detail;
  if (typeof d.error === "string") return d.error;
  for (const v of Object.values(d)) {
    if (typeof v === "string") return v;
    if (Array.isArray(v) && v.length && typeof v[0] === "string") return String(v[0]);
  }
  return fallback;
}

type Section = { id: number; title: string };
type LessonDetail = {
  title?: string;
  content?: string;
  file?: string | null;
  attachment_url?: string;
  private_comment?: string;
  student_notes?: string;
};
type LessonListItem = { id: number; title: string };
type Assignment = {
  id: number;
  title: string;
  instructions?: string;
  due_date?: string | null;
  max_points?: string | number | null;
  maxScore?: string | number | null;
  grading_type?: string;
  gradingType?: string;
  private_comment?: string;
  student_notes?: string;
  instruction_attachment_url?: string;
};
type MemberUser = { id: string; full_name?: string; username?: string; email?: string };
type DirStudent = { id: string; full_name?: string; username?: string; email?: string };
type SubmissionAttachment = {
  id: number;
  file_url: string;
  file_name?: string;
  file_type?: string;
  uploaded_at?: string;
};
type SubmissionGrade = {
  points_earned?: string | number | null;
  feedback?: string | null;
  passed?: boolean | null;
  graded_at?: string | null;
  rubric_scores?: Record<string, unknown>;
};
type StudentDisplay = {
  id?: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  full_name?: string;
};
type Submission = {
  id: number;
  student?: string;
  text_content?: string;
  file?: string | null;
  submitted_at?: string;
  student_comment?: string;
  status?: string;
  student_display?: StudentDisplay | null;
  attachment_history?: SubmissionAttachment[];
  grade?: SubmissionGrade | null;
};

function assignGradingType(a: Assignment | null): "PASS_FAIL" | "SCORE" {
  if (!a) return "SCORE";
  const g = String(a.gradingType ?? a.grading_type ?? "SCORE").toUpperCase();
  return g === "PASS_FAIL" ? "PASS_FAIL" : "SCORE";
}

function assignMaxPointsNum(a: Assignment | null): number {
  if (!a) return 0;
  const raw = a.maxScore ?? a.max_points;
  if (raw == null || raw === "") return 0;
  const n = typeof raw === "string" ? parseFloat(raw) : Number(raw);
  return Number.isFinite(n) ? n : 0;
}

function submissionStudentLabel(s: Submission): string {
  const d = s.student_display;
  const full = d?.full_name?.trim();
  if (full) return full;
  const fn = [d?.first_name, d?.last_name].filter(Boolean).join(" ").trim();
  if (fn) return fn;
  if (d?.username) return `@${d.username}`;
  return "—";
}

function gradePassFromSubmissionGrade(g: SubmissionGrade | null | undefined): boolean | null {
  if (!g) return null;
  if (typeof g.passed === "boolean") return g.passed;
  const rs = g.rubric_scores as { pass_fail?: boolean } | undefined;
  if (rs && typeof rs.pass_fail === "boolean") return rs.pass_fail;
  return null;
}

export function RealCourseWorkspace({
  courseSlug,
  mode,
  listBackHref,
  listBackLabel,
  pathBase,
  lectureId,
  assignmentId,
  reviewStudentId,
}: {
  courseSlug: string;
  mode: "student" | "teacher" | "admin";
  listBackHref: string;
  listBackLabel: string;
  pathBase: string;
  lectureId?: string;
  assignmentId?: string;
  reviewStudentId?: string;
}) {
  const [courseTitle, setCourseTitle] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [lessonsBySection, setLessonsBySection] = useState<Record<number, LessonListItem[]>>({});
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [mySubmission, setMySubmission] = useState<Submission | null>(null);
  const [submitText, setSubmitText] = useState("");
  const [submitFile, setSubmitFile] = useState<File | null>(null);
  const [gradePoints, setGradePoints] = useState("");
  const [teacherReply, setTeacherReply] = useState("");
  const [gradePass, setGradePass] = useState<boolean | null>(null);
  const [gradeSavedToast, setGradeSavedToast] = useState(false);
  const [editingGrade, setEditingGrade] = useState(true);
  const [lecturesQuery, setLecturesQuery] = useState("");
  const [assignmentsListQuery, setAssignmentsListQuery] = useState("");
  const [submissionSearchQuery, setSubmissionSearchQuery] = useState("");
  const navigate = useNavigate();
  const canManage = mode === "teacher" || mode === "admin";
  const [workspaceTab, setWorkspaceTab] = useState<"main" | "students" | "settings">("main");
  const [members, setMembers] = useState<MemberUser[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [stSearch, setStSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dirStudents, setDirStudents] = useState<DirStudent[]>([]);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState("DRAFT");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [lectureModalOpen, setLectureModalOpen] = useState(false);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [lectureTitle, setLectureTitle] = useState("");
  const [lectureDesc, setLectureDesc] = useState("");
  const [lecturePrivate, setLecturePrivate] = useState("");
  const [lectureStudentNotes, setLectureStudentNotes] = useState("");
  const [lectureFile, setLectureFile] = useState<File | null>(null);
  const [assignTitle, setAssignTitle] = useState("");
  const [assignInstructions, setAssignInstructions] = useState("");
  const [assignPrivate, setAssignPrivate] = useState("");
  const [assignStudentNotes, setAssignStudentNotes] = useState("");
  const [assignGrading, setAssignGrading] = useState<"PASS_FAIL" | "SCORE">("SCORE");
  const [assignDue, setAssignDue] = useState("");
  const [assignMaxPoints, setAssignMaxPoints] = useState("");
  const [assignInstrFile, setAssignInstrFile] = useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "lesson" | "assignment"; id: number } | null>(null);
  const [studentComment, setStudentComment] = useState("");
  const [reattachFile, setReattachFile] = useState<File | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const { t, language } = useLanguage();

  const loadCourseContent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, s, a] = await Promise.all([
        api.get(`/api/courses/${courseSlug}/`),
        api.get(`/api/courses/${courseSlug}/sections/`),
        api.get(`/api/courses/${courseSlug}/assignments/`),
      ]);
      setCourseTitle(String(c.data?.title || ""));
      setEditTitle(String(c.data?.title || ""));
      setEditDesc(String(c.data?.description || ""));
      setEditStatus(String(c.data?.status || "DRAFT"));
      setSections(asList<Section>(s.data));
      setAssignments(asList<Assignment>(a.data));
      const sectionList = asList<Section>(s.data);
      const entries = await Promise.all(
        sectionList.map(async (sec: Section) => {
          try {
            const lr = await api.get(`/api/sections/${sec.id}/lessons/`);
            const rows = asList<{ id: number; title?: string }>(lr.data);
            const mapped: LessonListItem[] = rows.map((x: { id: number; title?: string }) => ({
              id: x.id,
              title: String(x.title || ""),
            }));
            return [Number(sec.id), mapped] as const;
          } catch {
            return [Number(sec.id), []] as const;
          }
        })
      );
      setLessonsBySection(Object.fromEntries(entries));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }, [courseSlug]);

  useEffect(() => {
    void loadCourseContent();
  }, [loadCourseContent]);

  useEffect(() => {
    if (!lectureId) {
      setLesson(null);
      return;
    }
    void api.get(`/api/lessons/${lectureId}/`).then((r) => setLesson(r.data)).catch(() => setLesson(null));
  }, [lectureId]);

  useEffect(() => {
    if (!assignmentId) {
      setAssignment(null);
      setSubmissions([]);
      setMySubmission(null);
      return;
    }
    void api.get(`/api/assignments/${assignmentId}/`).then((r) => setAssignment(r.data)).catch(() => setAssignment(null));
    if (mode === "student") {
      void api.get(`/api/assignments/${assignmentId}/my-submission/`).then((r) => setMySubmission(r.data)).catch(() => setMySubmission(null));
    } else {
      void api.get(`/api/assignments/${assignmentId}/submissions/`).then((r) => setSubmissions(asList<Submission>(r.data))).catch(() => setSubmissions([]));
    }
  }, [assignmentId, mode]);

  const pickedSubmission = useMemo(
    () => (reviewStudentId ? submissions.find((s) => String(s.student) === String(reviewStudentId)) : null),
    [submissions, reviewStudentId]
  );

  useEffect(() => {
    if (!reviewStudentId || !pickedSubmission || !assignment) return;
    const g = pickedSubmission.grade;
    const gt = assignGradingType(assignment);
    if (gt === "PASS_FAIL") {
      let pf: boolean | undefined;
      if (g && typeof g.passed === "boolean") pf = g.passed;
      else {
        const rs = g?.rubric_scores as { pass_fail?: boolean } | undefined;
        if (rs && typeof rs.pass_fail === "boolean") pf = rs.pass_fail;
      }
      setGradePass(typeof pf === "boolean" ? pf : null);
      setGradePoints("");
    } else {
      setGradePass(null);
      const pe = g?.points_earned;
      setGradePoints(pe != null && pe !== "" ? String(pe) : "");
    }
    setTeacherReply(String(g?.feedback ?? ""));
    const graded = pickedSubmission.status === "GRADED" || !!g?.graded_at;
    setEditingGrade(!graded);
    setGradeSavedToast(false);
  }, [reviewStudentId, pickedSubmission, assignment]);

  useEffect(() => {
    if (mode === "student" && mySubmission) {
      setStudentComment(String(mySubmission.student_comment ?? ""));
    } else if (mode !== "student") {
      setStudentComment("");
    }
  }, [mySubmission, mode]);

  const submissionsFiltered = useMemo(() => {
    const q = submissionSearchQuery.trim().toLowerCase();
    if (!q) return submissions;
    return submissions.filter((s) => {
      const d = s.student_display;
      const name = [d?.first_name, d?.last_name].filter(Boolean).join(" ").toLowerCase();
      const full = (d?.full_name || "").toLowerCase();
      const un = (d?.username || "").toLowerCase();
      return name.includes(q) || full.includes(q) || un.includes(q);
    });
  }, [submissions, submissionSearchQuery]);

  const filteredAssignmentsForList = useMemo(() => {
    const q = assignmentsListQuery.trim().toLowerCase();
    if (!q) return assignments;
    return assignments.filter((a) => (a.title || "").toLowerCase().includes(q));
  }, [assignments, assignmentsListQuery]);

  const lectureSectionBlocks = useMemo(() => {
    const q = lecturesQuery.trim().toLowerCase();
    return sections
      .map((s) => {
        const all = lessonsBySection[s.id] ?? [];
        if (!q) return { section: s, lessons: all };
        const titleHit = (s.title || "").toLowerCase().includes(q);
        const les = all.filter((l) => (l.title || "").toLowerCase().includes(q));
        if (!titleHit && les.length === 0) return null;
        return { section: s, lessons: titleHit ? all : les };
      })
      .filter(Boolean) as { section: Section; lessons: LessonListItem[] }[];
  }, [sections, lessonsBySection, lecturesQuery]);

  const canSubmitGrade = useMemo(() => {
    if (!assignment || !pickedSubmission) return false;
    const gt = assignGradingType(assignment);
    if (gt === "PASS_FAIL") return gradePass !== null;
    const raw = gradePoints.trim();
    if (raw === "") return false;
    const n = Number(raw);
    const max = assignMaxPointsNum(assignment);
    return Number.isFinite(n) && n >= 0 && n <= max;
  }, [assignment, pickedSubmission, gradePass, gradePoints]);

  const sortedHistory = useCallback((s: Submission | null) => {
    if (!s?.attachment_history?.length) return [];
    return [...s.attachment_history].sort((a, b) => {
      const ta = new Date(a.uploaded_at || 0).getTime();
      const tb = new Date(b.uploaded_at || 0).getTime();
      return ta - tb;
    });
  }, []);

  const latestFileUrl = useCallback(
    (s: Submission | null) => {
      const hist = sortedHistory(s);
      if (hist.length) return hist[hist.length - 1]?.file_url || null;
      return s?.file ? String(s.file) : null;
    },
    [sortedHistory]
  );

  async function uploadFileGetUrl(f: File) {
    const fd = new FormData();
    fd.append("file", f);
    const r = await api.post<{ file_url: string; file_name?: string; file_type?: string }>("/api/upload/", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return {
      file_url: String(r.data.file_url),
      file_name: String(r.data.file_name || f.name),
      file_type: String(r.data.file_type || f.type),
    };
  }

  async function createLecture() {
    if (!lectureTitle.trim()) return;
    let attachment_url = "";
    if (lectureFile) {
      const u = await uploadFileGetUrl(lectureFile);
      attachment_url = u.file_url;
    }
    await api.post(`/api/courses/${courseSlug}/lectures/`, {
      title: lectureTitle.trim(),
      description: lectureDesc,
      private_comment: lecturePrivate,
      student_notes: lectureStudentNotes,
      attachment_url,
    });
    setLectureModalOpen(false);
    setLectureTitle("");
    setLectureDesc("");
    setLecturePrivate("");
    setLectureStudentNotes("");
    setLectureFile(null);
    await loadCourseContent();
    toast.success(t("settings.saved"));
  }

  function openAssignmentModal() {
    setAssignTitle("");
    setAssignInstructions("");
    setAssignPrivate("");
    setAssignStudentNotes("");
    setAssignGrading("SCORE");
    setAssignDue("");
    setAssignMaxPoints("");
    setAssignInstrFile(null);
    setAssignmentModalOpen(true);
  }

  async function createAssignment() {
    if (!assignTitle.trim()) {
      toast.error(t("courseWorkspace.assignmentTitle"));
      return;
    }
    if (assignGrading === "SCORE") {
      const raw = assignMaxPoints.trim();
      if (!/^[1-9]\d*$/.test(raw)) {
        toast.error(t("courseWorkspace.maxScoreInvalid"));
        return;
      }
    }
    try {
      let instruction_attachment_url: string | undefined;
      if (assignInstrFile) {
        const u = await uploadFileGetUrl(assignInstrFile);
        instruction_attachment_url = u.file_url;
      }
      const body: Record<string, unknown> = {
        title: assignTitle.trim(),
        instructions: assignInstructions,
        private_comment: assignPrivate,
        student_notes: assignStudentNotes,
        grading_type: assignGrading,
        due_date: assignDue.trim() || null,
        submission_type: "BOTH",
      };
      if (assignGrading === "SCORE") {
        body.max_points = Number.parseInt(assignMaxPoints.trim(), 10);
      }
      if (instruction_attachment_url) {
        body.instruction_attachment_url = instruction_attachment_url;
      }
      await api.post(`/api/courses/${courseSlug}/assignments/`, body);
      setAssignmentModalOpen(false);
      setAssignTitle("");
      setAssignInstructions("");
      setAssignPrivate("");
      setAssignStudentNotes("");
      setAssignGrading("SCORE");
      setAssignDue("");
      setAssignMaxPoints("");
      setAssignInstrFile(null);
      await loadCourseContent();
      if (mode === "admin") await useAdminMockStore.getState().loadAll();
      toast.success(t("settings.saved"));
    } catch (err) {
      toast.error(assignmentApiErrorMessage(err, t("courseWorkspace.assignmentCreateFailed")));
    }
  }

  async function confirmDeleteItem() {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "lesson") {
      await api.delete(`/api/courses/${courseSlug}/lectures/${deleteTarget.id}/`);
    } else {
      await api.delete(`/api/assignments/${deleteTarget.id}/`);
    }
    setDeleteTarget(null);
    await loadCourseContent();
    toast.success(t("settings.saved"));
  }

  async function saveStudentComment() {
    if (!mySubmission || !assignmentId) return;
    await api.patch(`/api/submissions/${mySubmission.id}/`, { student_comment: studentComment });
    toast.success(t("courseWorkspace.submissionCommentSaved"));
    const r = await api.get(`/api/assignments/${assignmentId}/my-submission/`);
    setMySubmission(r.data);
  }

  async function reattachSubmission() {
    if (!mySubmission || !reattachFile || !assignmentId) return;
    const u = await uploadFileGetUrl(reattachFile);
    await api.post(`/api/submissions/${mySubmission.id}/files/`, u);
    toast.success(t("courseWorkspace.fileUpdated"));
    setReattachFile(null);
    const r = await api.get(`/api/assignments/${assignmentId}/my-submission/`);
    setMySubmission(r.data);
  }

  async function submitWork() {
    if (!assignmentId) return;
    const form = new FormData();
    form.append("text_content", submitText);
    if (submitFile) form.append("file", submitFile);
    await api.post(`/api/assignments/${assignmentId}/submit/`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const r = await api.get(`/api/assignments/${assignmentId}/my-submission/`);
    setMySubmission(r.data);
    setSubmitFile(null);
    setSubmitText("");
  }

  async function saveGrade(targetSubmissionId: number) {
    if (!assignmentId || !assignment) return;
    const gt = assignGradingType(assignment);
    const body: Record<string, unknown> = { teacher_reply: teacherReply };
    if (gt === "PASS_FAIL") {
      if (gradePass === null) return;
      body.passed = gradePass;
    } else {
      const raw = gradePoints.trim();
      if (raw === "") return;
      const n = Number(raw);
      if (!Number.isFinite(n)) return;
      body.points_earned = n;
    }
    try {
      await api.patch(`/api/submissions/${targetSubmissionId}/grade/`, body);
      const r = await api.get(`/api/assignments/${assignmentId}/submissions/`);
      setSubmissions(asList<Submission>(r.data));
      setGradeSavedToast(true);
      setEditingGrade(false);
      toast.success(t("grading.gradeSuccess"));
    } catch (err) {
      toast.error(assignmentApiErrorMessage(err, t("common.error")));
    }
  }

  const loadMembers = useCallback(async () => {
    setMembersLoading(true);
    try {
      const r = await api.get<MemberUser[]>(`/api/courses/${courseSlug}/members/`);
      setMembers(Array.isArray(r.data) ? r.data : asList<MemberUser>(r.data));
    } catch {
      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  }, [courseSlug]);

  useEffect(() => {
    if (!canManage || workspaceTab !== "students") return;
    void loadMembers();
  }, [canManage, workspaceTab, loadMembers]);

  useEffect(() => {
    if (!pickerOpen || !canManage) return;
    let cancelled = false;
    void api
      .get<DirStudent[]>("/api/teacher/students-directory/", { params: { q: stSearch.trim() || undefined } })
      .then((r) => {
        if (!cancelled) setDirStudents(Array.isArray(r.data) ? r.data : asList<DirStudent>(r.data));
      })
      .catch(() => {
        if (!cancelled) setDirStudents([]);
      });
    return () => {
      cancelled = true;
    };
  }, [pickerOpen, stSearch, canManage]);

  const enrolledIds = useMemo(() => new Set(members.map((m) => String(m.id))), [members]);
  const pickableStudents = useMemo(
    () => dirStudents.filter((s) => !enrolledIds.has(String(s.id))),
    [dirStudents, enrolledIds]
  );

  async function addStudentToCourse(studentId: string) {
    try {
      await api.post(`/api/courses/${courseSlug}/students/`, { studentId });
      toast.success("Студент добавлен");
      setPickerOpen(false);
      setStSearch("");
      await loadMembers();
      if (mode === "admin") await useAdminMockStore.getState().loadAll();
    } catch (err) {
      toast.error(assignmentApiErrorMessage(err, "Не удалось добавить студента"));
    }
  }

  async function removeStudentFromCourse(studentId: string) {
    try {
      await api.delete(`/api/courses/${courseSlug}/students/${studentId}/`);
      toast.success("Студент убран из курса");
      await loadMembers();
      if (mode === "admin") await useAdminMockStore.getState().loadAll();
    } catch (err) {
      toast.error(assignmentApiErrorMessage(err, "Не удалось удалить студента"));
    }
  }

  async function saveCourseSettings() {
    await api.patch(`/api/courses/${courseSlug}/`, {
      title: editTitle.trim(),
      description: editDesc,
      status: editStatus,
    });
    setCourseTitle(editTitle.trim());
    toast.success("Сохранено");
  }

  async function deleteCourse() {
    await api.patch(`/api/courses/${courseSlug}/`, { status: "ARCHIVED" });
    toast.success("Курс отправлен в архив");
    navigate(mode === "admin" ? "/admin/courses" : "/teacher/courses");
  }

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <p className="text-sm text-destructive">{error}</p>
      </DashboardLayout>
    );
  }

  if (lectureId) {
    const fileHref = lesson?.file || lesson?.attachment_url;
    return (
      <DashboardLayout>
        <div className="space-y-4">
          <Button asChild variant="outline">
            <Link to={pathBase}>Назад</Link>
          </Button>
          <h1 className="text-xl font-bold">{lesson?.title ?? "Лекция"}</h1>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{lesson?.content ?? "Нет контента"}</p>
          {fileHref ? (
            <a className="text-primary underline text-sm" href={fileHref} target="_blank" rel="noreferrer">
              Скачать файл
            </a>
          ) : null}
          {lesson?.student_notes?.trim() ? (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm space-y-1">
              <p className="text-xs font-medium text-primary">Комментарий для студентов</p>
              <p className="whitespace-pre-wrap">{lesson.student_notes}</p>
            </div>
          ) : null}
          {canManage && lesson?.private_comment ? (
            <div className="rounded-xl border bg-muted/40 p-3 text-sm space-y-1">
              <p className="text-xs font-medium text-muted-foreground">{t("courseWorkspace.privateCommentViewAdmin")}</p>
              <p className="whitespace-pre-wrap text-muted-foreground">{lesson.private_comment}</p>
            </div>
          ) : null}
        </div>
      </DashboardLayout>
    );
  }

  if (assignmentId) {
    const instUrl = assignment?.instruction_attachment_url;
    return (
      <DashboardLayout>
        <div className="space-y-4">
          <Button asChild variant="outline">
            <Link to={pathBase}>Назад</Link>
          </Button>
          <h1 className="text-xl font-bold">{assignment?.title ?? "Задание"}</h1>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{assignment?.instructions ?? "Нет описания"}</p>
          {instUrl ? (
            <a className="text-primary underline text-sm" href={instUrl} target="_blank" rel="noreferrer">
              Скачать файл
            </a>
          ) : null}
          {assignment?.student_notes?.trim() ? (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm space-y-1">
              <p className="text-xs font-medium text-primary">Комментарий для студентов</p>
              <p className="whitespace-pre-wrap">{assignment.student_notes}</p>
            </div>
          ) : null}
          {canManage && assignment?.private_comment ? (
            <div className="rounded-xl border bg-muted/40 p-3 text-sm space-y-1">
              <p className="text-xs font-medium text-muted-foreground">{t("courseWorkspace.privateCommentViewAdmin")}</p>
              <p className="whitespace-pre-wrap text-muted-foreground">{assignment.private_comment}</p>
            </div>
          ) : null}
          {mode === "student" ? (
            <div className="space-y-4 rounded-xl border p-4">
              <div className="space-y-2">
                <textarea
                  value={submitText}
                  onChange={(e) => setSubmitText(e.target.value)}
                  className="w-full min-h-[100px] rounded-lg border p-2"
                  placeholder="Комментарий к работе"
                />
                <input type="file" onChange={(e) => setSubmitFile(e.target.files?.[0] ?? null)} />
                <Button onClick={() => void submitWork()}>Отправить</Button>
                {mySubmission ? (
                  <p className="text-xs text-muted-foreground">
                    Сдано: {mySubmission.submitted_at ? new Date(mySubmission.submitted_at).toLocaleString("ru-RU") : "—"}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">Работа еще не сдана</p>
                )}
              </div>
              {mySubmission ? (
                <div className="space-y-2 border-t border-border/50 pt-4">
                  <p className="text-sm font-medium">{t("courseWorkspace.submissionStudentComment")}</p>
                  <textarea
                    value={studentComment}
                    onChange={(e) => setStudentComment(e.target.value)}
                    className="w-full min-h-[80px] rounded-lg border p-2 text-sm"
                    placeholder={t("courseWorkspace.submissionStudentCommentPlaceholder")}
                  />
                  <p className="text-xs text-muted-foreground">
                    {language === "en"
                      ? t("courseWorkspace.submissionStudentCommentHintEn")
                      : t("courseWorkspace.submissionStudentCommentHint")}
                  </p>
                  <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => void saveStudentComment()}>
                    {t("common.save")}
                  </Button>
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-medium text-muted-foreground">{t("courseWorkspace.currentFile")}</p>
                    {latestFileUrl(mySubmission) ? (
                      <a
                        href={latestFileUrl(mySubmission) || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline text-sm break-all"
                      >
                        {sortedHistory(mySubmission).at(-1)?.file_name || t("courseWorkspace.attachFile")}
                      </a>
                    ) : (
                      <p className="text-xs text-muted-foreground">—</p>
                    )}
                    <input
                      type="file"
                      className="text-sm w-full min-w-0"
                      onChange={(e) => setReattachFile(e.target.files?.[0] ?? null)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      disabled={!reattachFile}
                      onClick={() => void reattachSubmission()}
                    >
                      {t("courseWorkspace.attachAnotherFile")}
                    </Button>
                  </div>
                  {sortedHistory(mySubmission).length > 1 ? (
                    <details open={historyOpen} onToggle={(e) => setHistoryOpen((e.target as HTMLDetailsElement).open)} className="text-sm">
                      <summary className="cursor-pointer text-muted-foreground">{t("courseWorkspace.fileHistory")}</summary>
                      <ul className="mt-2 space-y-1 list-disc pl-5">
                        {sortedHistory(mySubmission).map((h) => (
                          <li key={h.id}>
                            <a href={h.file_url} target="_blank" rel="noreferrer" className="text-primary underline break-all">
                              {h.file_name || h.file_url}
                            </a>
                            <span className="text-xs text-muted-foreground ml-2">
                              {h.uploaded_at ? new Date(h.uploaded_at).toLocaleString("ru-RU") : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                  {assignment && (mySubmission.grade || mySubmission.status === "GRADED") ? (
                    <div className="space-y-2 border-t border-border/50 pt-4 mt-2">
                      <p className="text-sm font-medium">{t("grading.yourGrade")}</p>
                      {assignGradingType(assignment) === "PASS_FAIL" ? (
                        gradePassFromSubmissionGrade(mySubmission.grade) === true ? (
                          <span className="text-sm font-medium text-emerald-600">{t("grading.pass")}</span>
                        ) : gradePassFromSubmissionGrade(mySubmission.grade) === false ? (
                          <span className="text-sm font-medium text-red-600">{t("grading.fail")}</span>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )
                      ) : (
                        <p className="text-sm">
                          {t("grading.scoreLine", {
                            earned: String(mySubmission.grade?.points_earned ?? "—"),
                            max: String(assignMaxPointsNum(assignment)),
                          })}
                        </p>
                      )}
                      {mySubmission.grade?.feedback ? (
                        <div className="rounded-lg border-l-2 border-primary/40 bg-muted/30 pl-3 py-2 text-sm">
                          <p className="text-xs font-medium text-muted-foreground mb-1">{t("grading.teacherReplyLabel")}</p>
                          <p className="whitespace-pre-wrap">{mySubmission.grade.feedback}</p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border p-4">
              {reviewStudentId ? (
                pickedSubmission ? (
                  <div className="rounded-lg border p-3 space-y-3">
                    <div>
                      <p className="text-sm font-medium">{submissionStudentLabel(pickedSubmission)}</p>
                      <p className="text-xs text-muted-foreground">
                        {t("grading.submittedAt")}:{" "}
                        {pickedSubmission.submitted_at
                          ? new Date(pickedSubmission.submitted_at).toLocaleString(language === "en" ? "en-US" : "ru-RU")
                          : "—"}
                      </p>
                    </div>
                    {pickedSubmission.student_comment ? (
                      <div className="rounded-lg border-l-2 border-primary/40 bg-muted/30 pl-3 py-2 text-sm">
                        <p className="text-xs font-medium text-muted-foreground mb-1">{t("courseWorkspace.studentSubmissionComment")}</p>
                        <p className="whitespace-pre-wrap italic">{pickedSubmission.student_comment}</p>
                      </div>
                    ) : null}
                    {(() => {
                      const hist = sortedHistory(pickedSubmission);
                      const last = hist.length ? hist[hist.length - 1] : null;
                      if (!hist.length && !pickedSubmission.file) return null;
                      return (
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-muted-foreground">{t("courseWorkspace.attachedFilesHistory")}</p>
                          {hist.length
                            ? hist.map((h) => (
                                <div
                                  key={h.id}
                                  className={cn(
                                    "flex flex-wrap items-center gap-2 text-xs rounded-md border px-2 py-1.5",
                                    last && h.id === last.id ? "border-primary/30 bg-primary/5" : "border-border/60"
                                  )}
                                >
                                  <a href={h.file_url} target="_blank" rel="noreferrer" className="text-primary underline break-all">
                                    {h.file_name || "file"}
                                  </a>
                                  <span className="text-muted-foreground">
                                    {h.uploaded_at ? new Date(h.uploaded_at).toLocaleString(language === "en" ? "en-US" : "ru-RU") : ""}
                                  </span>
                                  {last && h.id === last.id ? (
                                    <span className="text-[10px] uppercase tracking-wide text-primary">{t("courseWorkspace.currentFile")}</span>
                                  ) : null}
                                </div>
                              ))
                            : pickedSubmission.file ? (
                                <a href={pickedSubmission.file} target="_blank" rel="noreferrer" className="text-primary underline text-sm">
                                  {t("courseWorkspace.attachFile")}
                                </a>
                              ) : null}
                        </div>
                      );
                    })()}
                    {assignment ? (
                      <div className="space-y-3 border-t border-border/50 pt-3">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t("grading.system")}:{" "}
                          {assignGradingType(assignment) === "PASS_FAIL"
                            ? t("courseWorkspace.gradingPassFail")
                            : `${t("courseWorkspace.gradingScore")} (${t("courseWorkspace.maxScoreLabel")}: ${assignMaxPointsNum(assignment)})`}
                        </p>
                        {!editingGrade && (pickedSubmission.status === "GRADED" || pickedSubmission.grade?.graded_at) ? (
                          <div className="space-y-2">
                            {assignGradingType(assignment) === "PASS_FAIL" ? (
                              gradePassFromSubmissionGrade(pickedSubmission.grade) === true ? (
                                <span className="text-sm font-medium text-emerald-600">{t("grading.pass")}</span>
                              ) : gradePassFromSubmissionGrade(pickedSubmission.grade) === false ? (
                                <span className="text-sm font-medium text-red-600">{t("grading.fail")}</span>
                              ) : (
                                <span className="text-sm text-muted-foreground">—</span>
                              )
                            ) : (
                              <p className="text-sm">
                                {t("grading.scoreLine", {
                                  earned: String(pickedSubmission.grade?.points_earned ?? "—"),
                                  max: String(assignMaxPointsNum(assignment)),
                                })}
                              </p>
                            )}
                            {pickedSubmission.grade?.feedback ? (
                              <div className="rounded-lg border-l-2 border-primary/40 bg-muted/30 pl-3 py-2 text-sm">
                                <p className="text-xs font-medium text-muted-foreground mb-1">{t("grading.teacherReplyLabel")}</p>
                                <p className="whitespace-pre-wrap">{pickedSubmission.grade.feedback}</p>
                              </div>
                            ) : null}
                            <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => setEditingGrade(true)}>
                              {t("grading.changeGrade")}
                            </Button>
                          </div>
                        ) : (
                          <>
                            {assignGradingType(assignment) === "PASS_FAIL" ? (
                              <div className="space-y-2">
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setGradePass(true)}
                                    className={cn(
                                      "flex-1 min-w-[120px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
                                      gradePass === true ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary/50"
                                    )}
                                  >
                                    {t("grading.pass")}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setGradePass(false)}
                                    className={cn(
                                      "flex-1 min-w-[120px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
                                      gradePass === false ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary/50"
                                    )}
                                  >
                                    {t("grading.fail")}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  className="h-9 rounded border px-2 w-24 min-w-0 text-sm bg-background"
                                  type="number"
                                  min={0}
                                  max={assignMaxPointsNum(assignment)}
                                  inputMode="numeric"
                                  value={gradePoints}
                                  onChange={(e) => setGradePoints(e.target.value)}
                                  placeholder="0"
                                />
                                <span className="text-sm text-muted-foreground">
                                  {t("grading.scoreOutOf", { max: String(assignMaxPointsNum(assignment)) })}
                                </span>
                              </div>
                            )}
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-muted-foreground" htmlFor="teacher-reply-area">
                                {t("grading.teacherReplyLabel")}
                              </label>
                              <textarea
                                id="teacher-reply-area"
                                value={teacherReply}
                                onChange={(e) => setTeacherReply(e.target.value)}
                                className="w-full min-h-[80px] rounded-lg border p-2 text-sm bg-background"
                              />
                            </div>
                            {gradeSavedToast ? <p className="text-sm text-emerald-600">{t("grading.gradeSuccess")}</p> : null}
                            <Button
                              type="button"
                              size="sm"
                              className="rounded-xl"
                              disabled={!canSubmitGrade}
                              onClick={() => void saveGrade(pickedSubmission.id)}
                            >
                              {t("grading.saveGrade")}
                            </Button>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">{t("courseWorkspace.submissionNotFound")}</p>
                )
              ) : (
                <>
                  <SearchInputField
                    value={submissionSearchQuery}
                    onChange={setSubmissionSearchQuery}
                    placeholder={t("search.students")}
                    className="max-w-md"
                  />
                  {submissionsFiltered.map((s) => {
                    const hist = sortedHistory(s);
                    const last = hist.length ? hist[hist.length - 1] : null;
                    const graded = s.status === "GRADED" || !!s.grade?.graded_at;
                    return (
                      <div key={s.id} className="rounded-lg border p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{submissionStudentLabel(s)}</p>
                            <p className="text-xs text-muted-foreground">
                              {t("grading.submittedAt")}:{" "}
                              {s.submitted_at ? new Date(s.submitted_at).toLocaleString(language === "en" ? "en-US" : "ru-RU") : "—"}
                            </p>
                          </div>
                          <Link
                            to={`${pathBase}/assignments/${assignmentId}/review/${s.student}`}
                            className="text-xs font-medium text-primary hover:underline shrink-0"
                          >
                            {t("grading.reviewSubmission")}
                          </Link>
                        </div>
                        {graded && assignment ? (
                          <p className="text-xs text-muted-foreground">
                            {assignGradingType(assignment) === "PASS_FAIL"
                              ? gradePassFromSubmissionGrade(s.grade) === true
                                ? t("grading.pass")
                                : t("grading.fail")
                              : t("grading.scoreLine", {
                                  earned: String(s.grade?.points_earned ?? "—"),
                                  max: String(assignMaxPointsNum(assignment)),
                                })}
                          </p>
                        ) : null}
                        {s.student_comment ? (
                          <div className="rounded-lg border-l-2 border-primary/40 bg-muted/30 pl-3 py-2 text-sm">
                            <p className="text-xs font-medium text-muted-foreground mb-1">{t("courseWorkspace.studentSubmissionComment")}</p>
                            <p className="whitespace-pre-wrap italic line-clamp-3">{s.student_comment}</p>
                          </div>
                        ) : null}
                        {hist.length ? (
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">{t("courseWorkspace.attachedFilesHistory")}</p>
                            {hist.map((h) => (
                              <div
                                key={h.id}
                                className={cn(
                                  "flex flex-wrap items-center gap-2 text-xs rounded-md border px-2 py-1.5",
                                  last && h.id === last.id ? "border-primary/30 bg-primary/5" : "border-border/60"
                                )}
                              >
                                <a href={h.file_url} target="_blank" rel="noreferrer" className="text-primary underline break-all">
                                  {h.file_name || "file"}
                                </a>
                                {last && h.id === last.id ? (
                                  <span className="text-[10px] uppercase tracking-wide text-primary">{t("courseWorkspace.currentFile")}</span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        ) : s.file ? (
                          <a href={s.file} target="_blank" rel="noreferrer" className="text-primary underline text-sm">
                            {t("courseWorkspace.attachFile")}
                          </a>
                        ) : null}
                      </div>
                    );
                  })}
                  {submissions.length === 0 ? <p className="text-sm text-muted-foreground">Пока нет сдач</p> : null}
                  {submissions.length > 0 && submissionsFiltered.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t("search.noResults")}</p>
                  ) : null}
                </>
              )}
            </div>
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Button asChild variant="outline">
          <Link to={listBackHref}>{listBackLabel}</Link>
        </Button>
        <h1 className="text-2xl font-heading font-bold">{courseTitle || "Курс"}</h1>

        {canManage ? (
          <div className="tabs-primary-row">
            {(["main", "students", "settings"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setWorkspaceTab(tab)}
                className={cn("tab-primary-btn", workspaceTab === tab && "tab-primary-btn-active")}
              >
                {tab === "main" ? (
                  t("workspace.tabContent")
                ) : tab === "students" ? (
                  <>
                    {t("workspace.students")}
                    <span className="tab-badge">{members.length}</span>
                  </>
                ) : (
                  t("workspace.tabCourseSettings")
                )}
              </button>
            ))}
          </div>
        ) : null}

        {canManage && workspaceTab === "students" ? (
          <div className="rounded-2xl border p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">Студенты курса ({members.length})</h2>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="rounded-xl gap-1">
                    Добавить студента <ChevronDown className="w-3.5 h-3.5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-72 p-0" align="end">
                  <div className="p-2 border-b border-border">
                    <SearchInputField
                      value={stSearch}
                      onChange={setStSearch}
                      placeholder={t("search.students")}
                      inputClassName="h-9 rounded-lg text-sm"
                    />
                  </div>
                  <ul className="max-h-52 overflow-y-auto py-1">
                    {pickableStudents.map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60"
                          onClick={() => void addStudentToCourse(String(s.id))}
                        >
                          {s.full_name?.trim() || s.username}
                          <span className="block text-xs text-muted-foreground">@{s.username}</span>
                        </button>
                      </li>
                    ))}
                    {pickableStudents.length === 0 ? (
                      <li className="px-3 py-2 text-xs text-muted-foreground">Нет студентов для добавления.</li>
                    ) : null}
                  </ul>
                </PopoverContent>
              </Popover>
            </div>
            {membersLoading ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
            <div className="divide-y divide-border/30 rounded-xl border">
              {!membersLoading && members.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">Пока никто не зачислен.</p>
              ) : null}
              {members.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="text-sm font-medium">{m.full_name?.trim() || m.username || m.email}</p>
                    <p className="text-xs text-muted-foreground">@{m.username}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-xl"
                    onClick={() => void removeStudentFromCourse(String(m.id))}
                  >
                    Убрать
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {canManage && workspaceTab === "settings" ? (
          <div className="rounded-2xl border p-4 space-y-4 max-w-lg">
            <h2 className="font-semibold">Курс</h2>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Название</p>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="rounded-lg" />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Описание</p>
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full min-h-[120px] rounded-lg border bg-background p-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Статус</p>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full h-10 rounded-lg border bg-background px-3 text-sm"
              >
                <option value="PUBLISHED">Активный (PUBLISHED)</option>
                <option value="DRAFT">Черновик (DRAFT)</option>
                <option value="ARCHIVED">Архив (ARCHIVED)</option>
                <option value="SUSPENDED">Приостановлен (SUSPENDED)</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" className="rounded-xl" onClick={() => void saveCourseSettings()}>
                Сохранить
              </Button>
              <Button type="button" variant="destructive" className="rounded-xl" onClick={() => setDeleteOpen(true)}>
                Удалить курс
              </Button>
            </div>
          </div>
        ) : null}

        {!canManage || workspaceTab === "main" ? (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-semibold">Лекции</h2>
                {canManage ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => {
                      setLectureStudentNotes("");
                      setLecturePrivate("");
                      setLectureTitle("");
                      setLectureDesc("");
                      setLectureFile(null);
                      setLectureModalOpen(true);
                    }}
                  >
                    {t("courseWorkspace.addLecture")}
                  </Button>
                ) : null}
              </div>
              <div className="mb-3 max-w-full">
                <SearchInputField
                  value={lecturesQuery}
                  onChange={setLecturesQuery}
                  placeholder={t("search.lectures")}
                  className="max-w-md"
                />
              </div>
              <div className="space-y-2">
                {sections.length === 0 ? <p className="text-sm text-muted-foreground">Лекций пока нет</p> : null}
                {sections.length > 0 && lectureSectionBlocks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("search.noResults")}</p>
                ) : null}
                {lectureSectionBlocks.map(({ section: s, lessons }) => (
                  <div key={s.id} className="space-y-1">
                    <p className="text-xs text-muted-foreground">{s.title}</p>
                    {lessons.map((l) => (
                      <div key={l.id} className="flex flex-wrap items-center gap-2 min-w-0">
                        <Link to={`${pathBase}/lectures/${l.id}`} className="text-sm text-primary hover:underline min-w-0 flex-1 truncate">
                          {l.title}
                        </Link>
                        {canManage ? (
                          <button
                            type="button"
                            className="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            aria-label={t("courseWorkspace.deleteLecture")}
                            onClick={() => setDeleteTarget({ kind: "lesson", id: l.id })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-semibold">Задания</h2>
                {canManage ? (
                  <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={openAssignmentModal}>
                    {t("courseWorkspace.addAssignment")}
                  </Button>
                ) : null}
              </div>
              <div className="mb-3 max-w-full">
                <SearchInputField
                  value={assignmentsListQuery}
                  onChange={setAssignmentsListQuery}
                  placeholder={t("search.assignments")}
                  className="max-w-md"
                />
              </div>
              <div className="space-y-2">
                {assignments.length === 0 ? <p className="text-sm text-muted-foreground">Заданий пока нет</p> : null}
                {assignments.length > 0 && filteredAssignmentsForList.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("search.noResults")}</p>
                ) : null}
                {filteredAssignmentsForList.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-2 min-w-0">
                    <Link to={`${pathBase}/assignments/${a.id}`} className="text-sm text-primary hover:underline min-w-0 flex-1 truncate">
                      {a.title}
                    </Link>
                    {canManage ? (
                      <button
                        type="button"
                        className="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        aria-label={t("courseWorkspace.deleteAssignment")}
                        onClick={() => setDeleteTarget({ kind: "assignment", id: a.id })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <Dialog open={lectureModalOpen} onOpenChange={setLectureModalOpen}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("courseWorkspace.addLecture")}</DialogTitle>
              <DialogDescription className="sr-only">{t("courseWorkspace.addLecture")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>{t("courseWorkspace.lectureTitle")}</Label>
                <Input className="mt-1 rounded-lg" value={lectureTitle} onChange={(e) => setLectureTitle(e.target.value)} />
              </div>
              <div>
                <Label>{t("courseWorkspace.lectureDescription")}</Label>
                <textarea
                  className="mt-1 w-full min-h-[88px] rounded-lg border bg-background p-2 text-sm"
                  value={lectureDesc}
                  onChange={(e) => setLectureDesc(e.target.value)}
                />
              </div>
              <div>
                <Label>{t("courseWorkspace.attachFile")}</Label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.mp4,.webm,.mov,video/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*,application/zip"
                  className="mt-1 block w-full text-sm"
                  onChange={(e) => setLectureFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div>
                <Label>{mode === "admin" ? t("courseWorkspace.privateCommentAdmin") : t("courseWorkspace.privateCommentTeacher")}</Label>
                <textarea
                  className="mt-1 w-full min-h-[72px] rounded-lg border bg-background p-2 text-sm"
                  value={lecturePrivate}
                  onChange={(e) => setLecturePrivate(e.target.value)}
                />
              </div>
              <div>
                <Label>Комментарий для студентов</Label>
                <textarea
                  className="mt-1 w-full min-h-[72px] rounded-lg border bg-background p-2 text-sm"
                  value={lectureStudentNotes}
                  onChange={(e) => setLectureStudentNotes(e.target.value)}
                  placeholder="Виден всем записанным на курс студентам"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setLectureModalOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="button" className="rounded-xl" onClick={() => void createLecture()}>
                {t("courseWorkspace.createLecture")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={assignmentModalOpen} onOpenChange={setAssignmentModalOpen}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("courseWorkspace.addAssignment")}</DialogTitle>
              <DialogDescription className="sr-only">{t("courseWorkspace.addAssignment")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div>
                <Label>{t("courseWorkspace.assignmentTitle")}</Label>
                <Input className="mt-1 rounded-lg" value={assignTitle} onChange={(e) => setAssignTitle(e.target.value)} />
              </div>
              <div>
                <Label>{t("courseWorkspace.assignmentDescription")}</Label>
                <textarea
                  className="mt-1 w-full min-h-[88px] rounded-lg border bg-background p-2 text-sm"
                  value={assignInstructions}
                  onChange={(e) => setAssignInstructions(e.target.value)}
                />
              </div>
              <div>
                <Label>{t("courseWorkspace.attachFile")}</Label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip,.mp4,.webm,.mov,video/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*,application/zip"
                  className="mt-1 block w-full text-sm"
                  onChange={(e) => setAssignInstrFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div className="space-y-2">
                <Label>{t("courseWorkspace.gradingType")}</Label>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="grading" checked={assignGrading === "PASS_FAIL"} onChange={() => setAssignGrading("PASS_FAIL")} />
                    {t("courseWorkspace.gradingPassFail")}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="grading" checked={assignGrading === "SCORE"} onChange={() => setAssignGrading("SCORE")} />
                    {t("courseWorkspace.gradingScore")}
                  </label>
                </div>
              </div>
              {assignGrading === "SCORE" ? (
                <div>
                  <Label>{t("courseWorkspace.maxScoreLabel")}</Label>
                  <Input
                    className="mt-1 rounded-lg"
                    type="text"
                    inputMode="numeric"
                    placeholder={t("courseWorkspace.maxScorePlaceholder")}
                    value={assignMaxPoints}
                    onChange={(e) => setAssignMaxPoints(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
              ) : null}
              <div>
                <Label>{t("courseWorkspace.deadline")}</Label>
                <Input
                  className="mt-1 rounded-lg"
                  type="datetime-local"
                  value={assignDue}
                  onChange={(e) => setAssignDue(e.target.value)}
                />
              </div>
              <div>
                <Label>{mode === "admin" ? t("courseWorkspace.privateCommentAdmin") : t("courseWorkspace.privateCommentTeacher")}</Label>
                <textarea
                  className="mt-1 w-full min-h-[72px] rounded-lg border bg-background p-2 text-sm"
                  value={assignPrivate}
                  onChange={(e) => setAssignPrivate(e.target.value)}
                />
              </div>
              <div>
                <Label>Комментарий для студентов</Label>
                <textarea
                  className="mt-1 w-full min-h-[72px] rounded-lg border bg-background p-2 text-sm"
                  value={assignStudentNotes}
                  onChange={(e) => setAssignStudentNotes(e.target.value)}
                  placeholder="Виден студентам на странице задания"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setAssignmentModalOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button type="button" className="rounded-xl" onClick={() => void createAssignment()}>
                {t("courseWorkspace.createAssignment")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {deleteTarget?.kind === "lesson"
                  ? t("courseWorkspace.deleteLectureConfirm")
                  : t("courseWorkspace.deleteAssignmentConfirm")}
              </AlertDialogTitle>
              <AlertDialogDescription className="sr-only">confirm</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => void confirmDeleteItem()}>
                {t("common.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Отправить курс в архив?</AlertDialogTitle>
              <AlertDialogDescription>
                Курс будет скрыт из активных и помечен как архивный. Данные сохраняются; при необходимости статус можно
                сменить через администратора.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction onClick={() => void deleteCourse()}>В архив</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
