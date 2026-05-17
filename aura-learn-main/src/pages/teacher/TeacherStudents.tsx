import { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "@/components/ui/button";
import { SearchInputField } from "@/components/SearchInputField";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { isAxiosError } from "axios";
import { toast } from "sonner";

type RosterCourse = { id: string; title: string; slug: string };
type RosterRow = { id: string; full_name: string; username: string; courses: RosterCourse[]; study_groups?: { id: string; name: string }[] };

export default function TeacherStudents() {
  const { t } = useLanguage();
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableSearch, setTableSearch] = useState("");

  const loadRoster = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<RosterRow[]>("/api/teacher/roster/");
      setRows(Array.isArray(data) ? data : []);
    } catch {
      toast.error(t("common.error"));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadRoster();
  }, [loadRoster]);

  const [openId, setOpenId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{ slug: string; courseTitle: string; studentId: string } | null>(null);

  const filteredRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        (row.full_name ?? "").toLowerCase().includes(q) ||
        (row.username ?? "").toLowerCase().includes(q) ||
        row.courses.some((c) => (c.title ?? "").toLowerCase().includes(q))
    );
  }, [rows, tableSearch]);

  const active = useMemo(() => (openId ? rows.find((a) => a.id === openId) : undefined), [openId, rows]);

  useEffect(() => {
    if (openId && !rows.some((a) => a.id === openId)) setOpenId(null);
  }, [rows, openId]);

  async function confirmRemove() {
    if (!removeTarget) return;
    try {
      await api.delete(`/api/courses/${removeTarget.slug}/students/${removeTarget.studentId}/`);
      setRemoveTarget(null);
      await loadRoster();
    } catch (e) {
      if (isAxiosError(e) && e.response?.status === 404) toast.error(t("common.error"));
      else toast.error(t("common.error"));
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-heading font-bold mb-1">{t("teacher.students.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("teacher.students.subtitle")}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link to="/teacher/schedule">{t("nav.schedule")}</Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link to="/teacher/schedule" state={{ openCreate: true }}>
              {t("schedule.newScheduleGroup")}
            </Link>
          </Button>
        </div>

        <div className="max-w-md mb-2">
          <SearchInputField value={tableSearch} onChange={setTableSearch} placeholder={t("search.students")} />
        </div>

        <div className="glass card-elevated rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-border/50 text-xs text-muted-foreground uppercase tracking-wider">
                <th className="p-4 text-left font-medium">{t("teacher.students.col.name")}</th>
                <th className="p-4 text-left font-medium">{t("teacher.students.col.username")}</th>
                <th className="p-4 text-left font-medium">{t("teacher.students.col.courses")}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="p-6 text-muted-foreground">
                    {t("common.loading")}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border/30 hover:bg-secondary/40 cursor-pointer transition-colors"
                    onClick={() => setOpenId(row.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOpenId(row.id);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                  >
                    <td className="p-4 font-medium">{row.full_name}</td>
                    <td className="p-4 text-muted-foreground">@{row.username}</td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {row.courses.map((c) => (
                          <span key={c.id} className="text-xs px-2 py-1 rounded-full border border-border bg-secondary/40">
                            {c.title}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!openId && !!active} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {active ? (
            <>
              <DialogHeader>
                <DialogTitle>{active.full_name}</DialogTitle>
                <DialogDescription className="sr-only">{t("teacher.students.title")}</DialogDescription>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">@{active.username}</p>
              {active.study_groups && active.study_groups.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {active.study_groups.map((g) => (
                    <span key={g.id} className="text-xs px-2.5 py-1 rounded-full badge-active border">
                      {t("dashboard.student.groups")} {g.name}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="space-y-3 pt-2">
                <p className="text-sm font-medium">{t("teacher.students.detail.courses")}</p>
                <ul className="space-y-2">
                  {active.courses.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
                    >
                      <span className="text-sm font-medium">{c.title}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-xl shrink-0"
                        onClick={() => setRemoveTarget({ slug: c.slug, courseTitle: c.title, studentId: active.id })}
                      >
                        {t("teacher.students.removeFromCourse")}
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setOpenId(null)}>
                  {t("common.cancel")}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removeTarget} onOpenChange={(o) => !o && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("teacher.students.removeFromCourse")}</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget ? t("teacher.students.removeConfirm", { course: removeTarget.courseTitle }) : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className={cn("bg-destructive text-destructive-foreground hover:bg-destructive/90")}
              onClick={() => void confirmRemove()}
            >
              {t("common.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
