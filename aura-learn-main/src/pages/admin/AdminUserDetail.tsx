import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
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
import { useLanguage } from "@/components/LanguageProvider";
import type { AdminRole } from "@/stores/adminMockStore";
import { useAdminMockStore } from "@/stores/adminMockStore";

function roleLabel(role: AdminRole) {
  if (role === "student") return "Студент";
  if (role === "teacher") return "Преподаватель";
  return "Администратор";
}

export default function AdminUserDetail() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const user = useAdminMockStore((s) => s.users.find((u) => u.id === userId));
  const updateUser = useAdminMockStore((s) => s.updateUser);
  const setUserBlocked = useAdminMockStore((s) => s.setUserBlocked);
  const setUserAccountStatus = useAdminMockStore((s) => s.setUserAccountStatus);
  const deleteUser = useAdminMockStore((s) => s.deleteUser);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<AdminRole>("student");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [apiCourses, setApiCourses] = useState<{
    enrolled: { id: string; title: string }[];
    teaching: { id: string; title: string }[];
  } | null>(null);

  const loadRemoteProfile = useCallback(() => {
    if (!userId) return Promise.resolve();
    return api.get(`/api/admin/users/${userId}/`).then((r) => {
      const d = r.data as Record<string, unknown>;
      const mapRows = (arr: unknown) =>
        Array.isArray(arr)
          ? (arr as Record<string, unknown>[]).map((x) => ({
              id: String(x.id ?? ""),
              title: String(x.title ?? ""),
            }))
          : [];
      setApiCourses({
        enrolled: mapRows(d.enrolled_courses),
        teaching: mapRows(d.teaching_courses),
      });
    });
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    void loadRemoteProfile().catch(() => setApiCourses(null));
  }, [userId, loadRemoteProfile]);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setUsername(user.username);
    setRole(user.role);
  }, [user]);

  const regDisplay = useMemo(() => {
    if (!user) return "";
    try {
      return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(user.registrationDate));
    } catch {
      return user.registrationDate;
    }
  }, [user]);

  if (!userId) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Пользователь не найден.</p>
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground mb-4">Пользователь не найден.</p>
        <Button variant="outline" asChild>
          <Link to="/admin/users">К списку</Link>
        </Button>
      </DashboardLayout>
    );
  }

  const blocked = user.accountStatus === "blocked";
  const inactive = user.accountStatus === "inactive";
  const deleted = user.accountStatus === "deleted";

  const statusLabel =
    deleted ? "Удалён" : blocked ? "Заблокирован" : inactive ? "Неактивен" : "Активен";

  const enrolledList = apiCourses?.enrolled ?? [];
  const teachingList = apiCourses?.teaching ?? [];

  function onSave() {
    void updateUser(user.id, { fullName: fullName.trim() || user.fullName, username: username.trim() || user.username, role })
      .then(() => {
        toast.success(t("admin.userUpdated"));
      })
      .catch(() => {
        toast.error(t("common.error"));
      });
  }

  function onConfirmBlock() {
    void setUserBlocked(user.id, true)
      .then(() => loadRemoteProfile())
      .catch(() => {});
    setBlockOpen(false);
    toast.success(t("admin.userBlocked"));
  }

  function onUnblock() {
    void setUserBlocked(user.id, false)
      .then(() => loadRemoteProfile())
      .catch(() => {});
    toast.success(t("admin.userUnblocked"));
  }

  function onConfirmDelete() {
    deleteUser(user.id);
    setDeleteOpen(false);
    toast.success("Учётная запись деактивирована");
    navigate("/admin/users");
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/users">← Назад</Link>
          </Button>
        </div>

        <div className="glass card-elevated rounded-2xl p-6 space-y-6">
          <div>
            <h1 className="text-xl font-heading font-bold">{user.fullName}</h1>
            <p className="text-sm text-muted-foreground mt-1">Управление учётной записью</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-sm font-medium mb-1.5 block" htmlFor="fullName">
                Полное имя
              </label>
              <input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block" htmlFor="username">
                Логин
              </label>
              <input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Email</label>
              <input
                readOnly
                value={user.email}
                className="w-full h-11 px-4 rounded-xl bg-muted/50 border border-border text-sm text-muted-foreground cursor-not-allowed"
                aria-readonly
              />
              <p className="text-xs text-muted-foreground mt-1">Email нельзя изменить.</p>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block" htmlFor="role">
                Роль
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="student">{roleLabel("student")}</option>
                <option value="teacher">{roleLabel("teacher")}</option>
                <option value="admin">{roleLabel("admin")}</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Дата регистрации</label>
              <p className="text-sm text-muted-foreground py-2.5">{regDisplay}</p>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block" htmlFor="acc-st">
                Статус аккаунта
              </label>
              <select
                id="acc-st"
                className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm"
                value={
                  deleted ? "DELETED" : blocked ? "BLOCKED" : inactive ? "INACTIVE" : "ACTIVE"
                }
                onChange={(e) => {
                  const v = e.target.value as "ACTIVE" | "INACTIVE" | "BLOCKED" | "DELETED";
                  void setUserAccountStatus(user.id, v)
                    .then(() => loadRemoteProfile())
                    .then(() => toast.success("Статус обновлён"))
                    .catch(() => toast.error(t("common.error")));
                }}
              >
                <option value="ACTIVE">Активен</option>
                <option value="INACTIVE">Неактивен</option>
                <option value="BLOCKED">Заблокирован</option>
                <option value="DELETED">Удалён</option>
              </select>
              <p className="text-xs text-muted-foreground mt-1">Текущий: {statusLabel}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Курсы</label>
              <p className="text-xs text-muted-foreground mb-1">Записан на курсы:</p>
              {apiCourses === null ? (
                <p className="text-sm text-muted-foreground">Загрузка…</p>
              ) : enrolledList.length === 0 ? (
                <p className="text-sm text-muted-foreground">Не записан ни на один курс</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {enrolledList.map((c) => (
                    <li key={c.id} className="text-xs px-3 py-1.5 rounded-full border border-border bg-secondary/40">
                      {c.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Ведёт курсы:</p>
              {apiCourses === null ? (
                <p className="text-sm text-muted-foreground">Загрузка…</p>
              ) : teachingList.length === 0 ? (
                <p className="text-sm text-muted-foreground">Не ведёт курсов</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {teachingList.map((c) => (
                    <li key={c.id} className="text-xs px-3 py-1.5 rounded-full border border-border bg-secondary/40">
                      {c.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 border-t border-border/50">
            <Button type="button" onClick={onSave}>
              Сохранить изменения
            </Button>
            {blocked ? (
              <Button type="button" className="rounded-xl badge-active border" onClick={onUnblock}>
                Разблокировать
              </Button>
            ) : (
              <Button type="button" variant="destructive" onClick={() => setBlockOpen(true)}>
                Заблокировать
              </Button>
            )}
            <Button type="button" variant="outline" className="text-destructive border-destructive/40 hover:bg-destructive/10" onClick={() => setDeleteOpen(true)}>
              Удалить пользователя
            </Button>
          </div>
        </div>
      </div>

      <AlertDialog open={blockOpen} onOpenChange={setBlockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Заблокировать пользователя?</AlertDialogTitle>
            <AlertDialogDescription>{t("admin.userBlockConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onConfirmBlock}>
              Заблокировать
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить пользователя?</AlertDialogTitle>
            <AlertDialogDescription>
              Учётная запись будет помечена как удалённая (логическое удаление). Её можно восстановить, сменив статус на «Активен».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onConfirmDelete}>
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
