import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Users, BookOpen, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAdminMockStore } from "@/stores/adminMockStore";
import { AdminCourseEditorDialog } from "@/components/admin/AdminCourseEditorDialog";
import { AdminCreateCourseDialog } from "@/components/admin/AdminCreateCourseDialog";
import { AdminCreateGroupDialog } from "@/components/admin/AdminCreateGroupDialog";
import { Button } from "@/components/ui/button";
import { SearchInputField } from "@/components/SearchInputField";
import { useLanguage } from "@/components/LanguageProvider";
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
import { api } from "@/lib/api";
import { toast } from "sonner";
import { isAxiosError } from "axios";

function courseStatusRu(s: string) {
  if (s === "active") return "Активен";
  if (s === "draft") return "Черновик";
  return "Архив";
}

function courseStatusBadgeClass(s: string) {
  if (s === "active") return "badge-active";
  if (s === "draft") return "badge-draft";
  return "badge-pending";
}

export default function AdminGroupsHub() {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const sub = searchParams.get("sub") === "groups" ? "groups" : "courses";
  const loadAll = useAdminMockStore((s) => s.loadAll);
  const groups = useAdminMockStore((s) => s.groups);
  const courses = useAdminMockStore((s) => s.courses);
  const [editorId, setEditorId] = useState<string | null>(null);
  const [createCourseOpen, setCreateCourseOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [courseQ, setCourseQ] = useState("");
  const [groupQ, setGroupQ] = useState("");
  const [groupDeleteId, setGroupDeleteId] = useState<string | null>(null);
  const [deletingGroup, setDeletingGroup] = useState(false);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeCourses = useMemo(() => courses.filter((c) => c.status === "active").length, [courses]);

  const filteredCourses = useMemo(() => {
    const q = courseQ.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => c.title.toLowerCase().includes(q));
  }, [courses, courseQ]);

  const filteredGroups = useMemo(() => {
    const q = groupQ.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => g.name.toLowerCase().includes(q));
  }, [groups, groupQ]);

  function setSub(next: "courses" | "groups") {
    const p = new URLSearchParams(searchParams);
    p.set("sub", next);
    setSearchParams(p, { replace: true });
  }

  async function confirmDeleteGroup() {
    if (!groupDeleteId) return;
    setDeletingGroup(true);
    try {
      await api.delete(`/api/groups/${groupDeleteId}/`);
      await loadAll();
      toast.success(language === "en" ? "Group deleted." : "Группа удалена.");
      setGroupDeleteId(null);
    } catch (e) {
      const msg = isAxiosError(e) ? String(e.response?.data?.detail || e.response?.data?.error || "") : "";
      toast.error(msg || t("common.error"));
    } finally {
      setDeletingGroup(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <h1 className="text-2xl font-heading font-bold">Группы и курсы</h1>

        <div className="grid grid-cols-2 md:grid-cols-2 gap-4 max-w-xl">
          <div className="stat-card">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
            </div>
            <p className="text-2xl font-bold font-heading">{groups.length}</p>
            <p className="text-sm text-muted-foreground mt-1">Количество групп</p>
          </div>
          <div className="stat-card">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
            </div>
            <p className="text-2xl font-bold font-heading">{activeCourses}</p>
            <p className="text-sm text-muted-foreground mt-1">Количество курсов</p>
          </div>
        </div>

        <div className="tabs-secondary-row border-b border-border/50 pb-3">
          <button
            type="button"
            onClick={() => setSub("courses")}
            className={cn("tab-secondary-btn", sub === "courses" && "tab-secondary-btn-active")}
          >
            {t("groupsHub.subCourses")}
          </button>
          <button
            type="button"
            onClick={() => setSub("groups")}
            className={cn("tab-secondary-btn", sub === "groups" && "tab-secondary-btn-active")}
          >
            {t("groupsHub.subGroups")}
          </button>
        </div>

        {sub === "courses" ? (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button type="button" className="rounded-xl" onClick={() => setCreateCourseOpen(true)}>
                Создать курс
              </Button>
            </div>
            <div className="max-w-md">
              <SearchInputField value={courseQ} onChange={setCourseQ} placeholder={t("search.courses")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((c) => (
              <div
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => setEditorId(c.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setEditorId(c.id);
                  }
                }}
                className="text-left glass card-elevated rounded-2xl p-5 hover:shadow-xl hover:-translate-y-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <h2 className="font-heading font-semibold text-base mb-3 line-clamp-2">{c.title}</h2>
                <p className="text-xs text-muted-foreground mb-1">Преподавателей: {c.teacherCount}</p>
                <p className="text-xs text-muted-foreground mb-3">Студентов: {c.studentCount}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium", courseStatusBadgeClass(c.status))}>
                    {courseStatusRu(c.status)}
                  </span>
                  <Link
                    to={`/admin/courses/${c.id}/manage`}
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Интерфейс курса
                  </Link>
                </div>
              </div>
            ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button type="button" className="rounded-xl" onClick={() => setCreateGroupOpen(true)}>
                Создать группу
              </Button>
            </div>
            <div className="max-w-md">
              <SearchInputField value={groupQ} onChange={setGroupQ} placeholder={t("search.groups")} />
            </div>
            <div className="glass card-elevated rounded-2xl overflow-hidden divide-y divide-border/30">
            {filteredGroups.map((g) => (
              <div key={g.id} className="flex items-center gap-1 min-w-0">
                <Link
                  to={`/admin/groups/${g.id}`}
                  className="flex flex-1 min-w-0 items-center justify-between gap-3 p-4 hover:bg-secondary/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span className="font-medium truncate">{g.name}</span>
                  <span className="text-sm text-muted-foreground shrink-0">Студентов: {g.studentIds.length}</span>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 mr-1 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
                  aria-label={t("common.delete")}
                  onClick={(e) => {
                    e.preventDefault();
                    setGroupDeleteId(g.id);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            </div>
          </div>
        )}
      </div>

      <AdminCourseEditorDialog open={!!editorId} onOpenChange={(o) => !o && setEditorId(null)} courseId={editorId} />
      <AdminCreateCourseDialog open={createCourseOpen} onOpenChange={setCreateCourseOpen} />
      <AdminCreateGroupDialog open={createGroupOpen} onOpenChange={setCreateGroupOpen} />

      <AlertDialog open={!!groupDeleteId} onOpenChange={(o) => !o && setGroupDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{language === "en" ? "Delete this group?" : "Удалить эту группу?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {language === "en"
                ? "Students will be removed from the group. This cannot be undone."
                : "Студенты будут отвязаны от группы. Действие нельзя отменить."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingGroup}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingGroup}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void confirmDeleteGroup();
              }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
