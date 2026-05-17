import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StatusBadge } from "@/components/SharedUI";
import { MoreVertical, UserPlus, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { csvDateStamp, downloadCsv, escapeCsvCell } from "@/lib/downloadCsv";
import type { AdminCreateUserInput, AdminRole, AdminUser } from "@/stores/adminMockStore";
import { useAdminMockStore } from "@/stores/adminMockStore";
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
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/components/LanguageProvider";
import { SearchInputField } from "@/components/SearchInputField";

function roleLabel(role: AdminRole) {
  if (role === "student") return "Студент";
  if (role === "teacher") return "Преподаватель";
  return "Администратор";
}

function formatJoined(iso: string) {
  try {
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatJoinedCsv(iso: string) {
  try {
    return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function splitFullName(fullName: string): { first: string; last: string } {
  const p = fullName.trim().split(/\s+/);
  if (p.length === 0) return { first: "", last: "" };
  if (p.length === 1) return { first: p[0], last: "" };
  return { first: p[0], last: p.slice(1).join(" ") };
}

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

function accountStatusLabel(status: AdminUser["accountStatus"]) {
  if (status === "inactive") return "Неактивен";
  if (status === "blocked") return "Заблокирован";
  if (status === "deleted") return "Удалён";
  return "Активен";
}

function AccountStatusBadge({ status }: { status: AdminUser["accountStatus"] }) {
  if (status === "active") return <StatusBadge status="active">{accountStatusLabel(status)}</StatusBadge>;
  if (status === "inactive") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full badge-draft">
        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
        {accountStatusLabel(status)}
      </span>
    );
  }
  if (status === "deleted") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-muted/50 text-muted-foreground border border-border">
        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
        {accountStatusLabel(status)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-destructive/15 text-destructive border border-destructive/20">
      <span className="w-1.5 h-1.5 rounded-full bg-destructive" />
      {accountStatusLabel(status)}
    </span>
  );
}

type FilterKey = "all" | AdminRole;

export default function AdminUsers() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlRole = searchParams.get("role") as AdminRole | null;
  const roleFilter: FilterKey =
    urlRole === "student" || urlRole === "teacher" || urlRole === "admin" ? urlRole : "all";

  const users = useAdminMockStore((s) => s.users);
  const loadAll = useAdminMockStore((s) => s.loadAll);
  const addUser = useAdminMockStore((s) => s.addUser);
  const setUserBlocked = useAdminMockStore((s) => s.setUserBlocked);
  const [query, setQuery] = useState("");

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const [addOpen, setAddOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState<AdminRole>("student");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function setFilter(next: FilterKey) {
    const p = new URLSearchParams(searchParams);
    if (next === "all") p.delete("role");
    else p.set("role", next);
    setSearchParams(p, { replace: true });
  }

  const filtered = useMemo(() => {
    let list = users;
    if (roleFilter !== "all") {
      list = list.filter((u) => u.role === roleFilter);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q)
      );
    }
    return list;
  }, [users, roleFilter, query]);

  function resetAddForm() {
    setFirstName("");
    setLastName("");
    setEmail("");
    setUsername("");
    setPassword("");
    setNewRole("student");
    setErrors({});
  }

  function validateCreate(): boolean {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = "Укажите имя.";
    if (!lastName.trim()) e.lastName = "Укажите фамилию.";
    if (!email.trim()) e.email = "Укажите email.";
    else if (!emailOk(email)) e.email = "Некорректный формат email.";
    if (!username.trim()) e.username = "Укажите логин.";
    if (!password) e.password = "Укажите пароль.";
    else if (password.length < 8) e.password = "Минимум 8 символов.";
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) e.email = "Такой email уже есть.";
    if (users.some((u) => u.username.toLowerCase() === username.trim().toLowerCase())) e.username = "Такой логин уже занят.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function onCreate() {
    if (!validateCreate()) return;
    const payload: AdminCreateUserInput = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      username: username.trim(),
      role: newRole,
      password: password,
    };
    addUser(payload);
    toast.success("Пользователь создан");
    setAddOpen(false);
    resetAddForm();
  }

  function onToggleBlock(u: AdminUser, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const block = u.accountStatus === "active" || u.accountStatus === "inactive";
    setUserBlocked(u.id, block);
    toast.success(block ? t("admin.userBlocked") : t("admin.userUnblocked"));
  }

  function onExportCsv() {
    const header = ["Имя", "Фамилия", "Email", "Логин", "Роль", "Статус", "Дата регистрации"].map(escapeCsvCell).join(",");
    const lines = [header];
    for (const u of filtered) {
      const { first, last } = splitFullName(u.fullName);
      const status = accountStatusLabel(u.accountStatus);
      lines.push(
        [
          escapeCsvCell(first),
          escapeCsvCell(last),
          escapeCsvCell(u.email),
          escapeCsvCell(u.username),
          escapeCsvCell(roleLabel(u.role)),
          escapeCsvCell(status),
          escapeCsvCell(formatJoinedCsv(u.registrationDate)),
        ].join(",")
      );
    }
    downloadCsv(`polzovateli_${csvDateStamp()}.csv`, lines.join("\r\n"));
  }

  const filterBtn = (key: FilterKey, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => setFilter(key)}
      className={cn("tab-secondary-btn", roleFilter === key && "tab-secondary-btn-active")}
    >
      {label}
    </button>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-heading font-bold">Пользователи</h1>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onExportCsv}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm hover:bg-secondary/50"
            >
              <Download className="w-4 h-4" /> Экспорт
            </button>
            <button
              type="button"
              onClick={() => {
                resetAddForm();
                setAddOpen(true);
              }}
              className="flex items-center gap-2 gradient-bg text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90"
            >
              <UserPlus className="w-4 h-4" /> Добавить
            </button>
          </div>
        </div>

        <div className="tabs-secondary-row">
          {filterBtn("all", "Все")}
          {filterBtn("student", "Студенты")}
          {filterBtn("teacher", "Преподаватели")}
          {filterBtn("admin", "Администраторы")}
        </div>

        <div className="relative w-72 max-w-full">
          <SearchInputField value={query} onChange={setQuery} placeholder={t("search.users")} />
        </div>

        <div className="glass card-elevated rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-border/50 text-xs text-muted-foreground uppercase tracking-wider">
                <th className="p-4 text-left font-medium">Пользователь</th>
                <th className="p-4 text-left font-medium">Роль</th>
                <th className="p-4 text-left font-medium">Статус</th>
                <th className="p-4 text-left font-medium">Регистрация</th>
                <th className="p-4 text-right font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-b border-border/30 hover:bg-secondary/30 transition-colors">
                  <td className="p-4">
                    <Link to={`/admin/users/${u.id}`} className="flex items-center gap-3 min-w-0 group">
                      <div className="w-9 h-9 rounded-full gradient-bg flex items-center justify-center text-xs font-bold text-primary-foreground shrink-0">
                        {u.fullName[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium group-hover:text-primary transition-colors truncate flex flex-wrap items-center gap-2">
                          <span>{u.fullName}</span>
                          <span
                            className={cn(
                              "text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0",
                              u.accountStatus === "active" && "badge-active",
                              u.accountStatus === "inactive" && "badge-draft",
                              u.accountStatus === "blocked" && "bg-destructive/15 text-destructive border border-destructive/20",
                              u.accountStatus === "deleted" && "bg-muted/50 text-muted-foreground border border-border"
                            )}
                          >
                            {accountStatusLabel(u.accountStatus)}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                      </div>
                    </Link>
                  </td>
                  <td className="p-4 text-muted-foreground">{roleLabel(u.role)}</td>
                  <td className="p-4">
                    <AccountStatusBadge status={u.accountStatus} />
                  </td>
                  <td className="p-4 text-muted-foreground">{formatJoined(u.registrationDate)}</td>
                  <td className="p-4 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-xl shrink-0 h-8 text-xs"
                        onClick={(e) => onToggleBlock(u, e)}
                      >
                        {u.accountStatus === "blocked" ? "Разблокировать" : "Заблокировать"}
                      </Button>
                      <Link
                        to={`/admin/users/${u.id}`}
                        className={cn("inline-flex text-muted-foreground hover:text-foreground")}
                        aria-label="Открыть профиль"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={addOpen}
        onOpenChange={(o) => {
          if (!o) {
            setAddOpen(false);
            resetAddForm();
          }
        }}
      >
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Добавить пользователя</DialogTitle>
            <DialogDescription>Создайте пользователя на сервере.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="au-fn">Имя *</Label>
                <Input id="au-fn" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="rounded-xl mt-1.5" />
                {errors.firstName ? <p className="text-xs text-destructive mt-1">{errors.firstName}</p> : null}
              </div>
              <div>
                <Label htmlFor="au-ln">Фамилия *</Label>
                <Input id="au-ln" value={lastName} onChange={(e) => setLastName(e.target.value)} className="rounded-xl mt-1.5" />
                {errors.lastName ? <p className="text-xs text-destructive mt-1">{errors.lastName}</p> : null}
              </div>
            </div>
            <div>
              <Label htmlFor="au-em">Email *</Label>
              <Input id="au-em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl mt-1.5" />
              {errors.email ? <p className="text-xs text-destructive mt-1">{errors.email}</p> : null}
            </div>
            <div>
              <Label htmlFor="au-un">Логин *</Label>
              <Input id="au-un" value={username} onChange={(e) => setUsername(e.target.value)} className="rounded-xl mt-1.5" autoComplete="off" />
              {errors.username ? <p className="text-xs text-destructive mt-1">{errors.username}</p> : null}
            </div>
            <div>
              <Label htmlFor="au-pw">Пароль *</Label>
              <Input id="au-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-xl mt-1.5" autoComplete="new-password" />
              {errors.password ? <p className="text-xs text-destructive mt-1">{errors.password}</p> : null}
            </div>
            <div>
              <Label htmlFor="au-role">Роль</Label>
              <select
                id="au-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as AdminRole)}
                className="mt-1.5 w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="student">{roleLabel("student")}</option>
                <option value="teacher">{roleLabel("teacher")}</option>
                <option value="admin">{roleLabel("admin")}</option>
              </select>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAddOpen(false);
                resetAddForm();
              }}
            >
              Отмена
            </Button>
            <Button type="button" onClick={onCreate}>
              Создать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
