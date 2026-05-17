import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
import { useAdminMockStore } from "@/stores/adminMockStore";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { SearchInputField } from "@/components/SearchInputField";

export default function AdminGroupDetail() {
  const { t } = useLanguage();
  const { groupId } = useParams<{ groupId: string }>();
  const groups = useAdminMockStore((s) => s.groups);
  const users = useAdminMockStore((s) => s.users);
  const addStudentToGroup = useAdminMockStore((s) => s.addStudentToGroup);
  const removeStudentFromGroup = useAdminMockStore((s) => s.removeStudentFromGroup);

  const group = useMemo(() => groups.find((g) => g.id === groupId), [groups, groupId]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [q, setQ] = useState("");
  const [removeSid, setRemoveSid] = useState<string | null>(null);

  const studentsInGroup = useMemo(() => {
    if (!group) return [];
    return group.studentIds
      .map((id) => users.find((u) => u.id === id))
      .filter(Boolean) as typeof users;
  }, [group, users]);

  const availableStudents = useMemo(() => {
    if (!group) return [];
    const qv = q.trim().toLowerCase();
    let list = users.filter((u) => u.role === "student" && !group.studentIds.includes(u.id));
    if (qv) {
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(qv) ||
          u.username.toLowerCase().includes(qv) ||
          u.email.toLowerCase().includes(qv)
      );
    }
    return list;
  }, [group, users, q]);

  if (!groupId) return null;

  if (!group) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Группа не найдена.</p>
        <Button asChild variant="outline" className="mt-4 rounded-xl">
          <Link to="/admin/groups?sub=groups">← Группы</Link>
        </Button>
      </DashboardLayout>
    );
  }

  function onConfirmRemove() {
    if (!removeSid) return;
    removeStudentFromGroup(group.id, removeSid);
    setRemoveSid(null);
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground hover:text-foreground">
          <Link to="/admin/groups?sub=groups">← Группы</Link>
        </Button>
        <h1 className="text-2xl font-heading font-bold">{group.name}</h1>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Студентов в группе: {group.studentIds.length}</p>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="rounded-xl gap-1">
                Добавить студента <ChevronDown className="w-3.5 h-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-0" align="end">
              <div className="p-2 border-b border-border">
                <SearchInputField value={q} onChange={setQ} placeholder={t("search.users")} inputClassName="h-9 rounded-lg text-sm" />
              </div>
              <ul className="max-h-52 overflow-y-auto py-1">
                {availableStudents.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60"
                      onClick={() => {
                        addStudentToGroup(group.id, s.id);
                        setPickerOpen(false);
                        setQ("");
                      }}
                    >
                      {s.fullName}
                      <span className="block text-xs text-muted-foreground">@{s.username}</span>
                    </button>
                  </li>
                ))}
                {availableStudents.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-muted-foreground">Нет студентов для добавления.</li>
                ) : null}
              </ul>
            </PopoverContent>
          </Popover>
        </div>

        <div className="glass card-elevated rounded-2xl overflow-hidden divide-y divide-border/30">
          {studentsInGroup.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">В этой группе пока нет студентов.</p>
          ) : (
            studentsInGroup.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-medium">{s.fullName}</p>
                  <p className="text-xs text-muted-foreground">@{s.username}</p>
                </div>
                <div className="flex items-center gap-2">
                  {s.accountStatus === "active" ? (
                    <span className="text-xs px-2.5 py-1 rounded-full badge-active">Активен</span>
                  ) : (
                    <span className="text-xs px-2.5 py-1 rounded-full bg-destructive/15 text-destructive border border-destructive/20">
                      Заблокирован
                    </span>
                  )}
                  <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => setRemoveSid(s.id)}>
                    Убрать
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <AlertDialog open={!!removeSid} onOpenChange={(o) => !o && setRemoveSid(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Убрать студента из группы?</AlertDialogTitle>
            <AlertDialogDescription>Подтвердите удаление студента из этой группы.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirmRemove}>Убрать</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
