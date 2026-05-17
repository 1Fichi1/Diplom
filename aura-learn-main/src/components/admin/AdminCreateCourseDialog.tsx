import { useMemo, useState } from "react";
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
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/LanguageProvider";
import { SearchInputField } from "@/components/SearchInputField";
import { useAdminMockStore } from "@/stores/adminMockStore";
import { api } from "@/lib/api";
import { isAxiosError } from "axios";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AdminCreateCourseDialog({ open, onOpenChange }: Props) {
  const { t, language } = useLanguage();
  const en = language === "en";
  const users = useAdminMockStore((s) => s.users);
  const loadAll = useAdminMockStore((s) => s.loadAll);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [teacherIds, setTeacherIds] = useState<string[]>([]);
  const [status, setStatus] = useState<"active" | "draft">("active");
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [teacherQ, setTeacherQ] = useState("");
  const [titleErr, setTitleErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const teachers = useMemo(() => users.filter((u) => u.role === "teacher"), [users]);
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

  function reset() {
    setTitle("");
    setDescription("");
    setTeacherIds([]);
    setStatus("active");
    setTeacherQ("");
    setTitleErr(null);
    setTeacherOpen(false);
    setSubmitting(false);
  }

  function addTeacher(id: string) {
    if (teacherIds.includes(id)) return;
    setTeacherIds((prev) => [...prev, id]);
    setTeacherOpen(false);
    setTeacherQ("");
  }

  function removeTeacher(id: string) {
    setTeacherIds((prev) => prev.filter((tid) => tid !== id));
  }

  async function onCreate() {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleErr(en ? "Enter a title." : "Укажите название.");
      return;
    }
    setTitleErr(null);
    setSubmitting(true);
    try {
      await api.post("/api/admin/courses/", {
        title: trimmed,
        description: description.trim(),
        status: status === "draft" ? "DRAFT" : "PUBLISHED",
        teacher_id: teacherIds[0] ?? null,
      });
      await loadAll();
      toast.success(en ? "Course created." : "Курс создан.");
      reset();
      onOpenChange(false);
    } catch (e) {
      const msg = isAxiosError(e) ? String(e.response?.data?.detail || e.response?.data?.slug?.[0] || "") : "";
      toast.error(msg || (en ? "Could not create course." : "Не удалось создать курс."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{en ? "Create course" : "Создать курс"}</DialogTitle>
          <DialogDescription>
            {en
              ? "If no teacher is selected, you will be recorded as the course instructor (same as for a teacher account)."
              : "Если преподаватель не выбран, вы будете указаны как ведущий курс (как при создании от имени преподавателя)."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <div>
            <label className="text-sm font-medium mb-1.5 block" htmlFor="cc-title">
              {en ? "Course title *" : "Название курса *"}
            </label>
            <Input id="cc-title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl" placeholder="Например, Основы веб-разработки" />
            {titleErr ? <p className="text-xs text-destructive mt-1">{titleErr}</p> : null}
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block" htmlFor="cc-desc">
              {en ? "Description" : "Описание"}
            </label>
            <textarea
              id="cc-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y min-h-[100px]"
              placeholder="Кратко опишите содержание курса"
            />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-medium">{en ? "Instructor (optional)" : "Преподаватель (необязательно)"}</span>
              <Popover open={teacherOpen} onOpenChange={setTeacherOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="rounded-xl gap-1">
                    {en ? "Add" : "Добавить"} <ChevronDown className="w-3.5 h-3.5" />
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
                      .filter((te) => !teacherIds.includes(te.id))
                      .map((te) => (
                        <li key={te.id}>
                          <button
                            type="button"
                            className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60"
                            onClick={() => addTeacher(te.id)}
                          >
                            {te.fullName}
                            <span className="block text-xs text-muted-foreground">@{te.username}</span>
                          </button>
                        </li>
                      ))}
                    {teachers.length === 0 ? (
                      <li className="px-3 py-2 text-xs text-muted-foreground">
                        {en ? "No teachers in the directory yet." : "В списке пока нет преподавателей — курс будет создан на вас."}
                      </li>
                    ) : filteredTeachers.every((te) => teacherIds.includes(te.id)) ? (
                      <li className="px-3 py-2 text-xs text-muted-foreground">{en ? "All listed teachers are added." : "Все преподаватели из списка уже добавлены."}</li>
                    ) : null}
                  </ul>
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex flex-wrap gap-2">
              {teacherIds.map((tid) => {
                const te = users.find((u) => u.id === tid);
                return (
                  <span key={tid} className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs">
                    {te?.fullName ?? tid}
                    <button
                      type="button"
                      className="rounded-md px-1.5 py-0.5 hover:bg-secondary text-muted-foreground hover:text-foreground text-[11px] font-medium"
                      onClick={() => removeTeacher(tid)}
                    >
                      ✕
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block" htmlFor="cc-status">
              {en ? "Status" : "Статус"}
            </label>
            <select
              id="cc-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "draft")}
              className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="active">{en ? "Published" : "Активный"}</option>
              <option value="draft">{en ? "Draft" : "Черновик"}</option>
            </select>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={() => void onCreate()} disabled={submitting}>
            {en ? "Create" : "Создать"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
