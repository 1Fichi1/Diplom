import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

type GroupApi = { id: string; name: string; description?: string; student_ids: string[] };
type DirStudent = { id: string; full_name?: string; username?: string; email?: string };

export default function TeacherGroupDetail() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<GroupApi | null>(null);
  const [loading, setLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [q, setQ] = useState("");
  const [dirStudents, setDirStudents] = useState<DirStudent[]>([]);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [studentLabels, setStudentLabels] = useState<Record<string, string>>({});

  const loadGroup = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const { data } = await api.get<GroupApi>(`/api/groups/${groupId}/`);
      setGroup(data);
    } catch {
      setGroup(null);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  useEffect(() => {
    if (!group?.student_ids?.length) {
      setStudentLabels({});
      return;
    }
    let cancelled = false;
    void api.get<DirStudent[]>("/api/teacher/students-directory/").then((r) => {
      if (cancelled) return;
      const list = Array.isArray(r.data) ? r.data : asList<DirStudent>(r.data);
      const map: Record<string, string> = {};
      for (const u of list) {
        map[String(u.id)] = u.full_name?.trim() || u.username || u.email || String(u.id);
      }
      setStudentLabels(map);
    });
    return () => {
      cancelled = true;
    };
  }, [group]);

  useEffect(() => {
    if (!pickerOpen) return;
    let cancelled = false;
    void api
      .get<DirStudent[]>("/api/teacher/students-directory/", { params: { q: q.trim() || undefined } })
      .then((r) => {
        if (!cancelled) setDirStudents(Array.isArray(r.data) ? r.data : asList<DirStudent>(r.data));
      })
      .catch(() => {
        if (!cancelled) setDirStudents([]);
      });
    return () => {
      cancelled = true;
    };
  }, [pickerOpen, q]);

  const memberIds = useMemo(() => new Set((group?.student_ids ?? []).map(String)), [group]);

  const pickable = useMemo(
    () => dirStudents.filter((s) => !memberIds.has(String(s.id))),
    [dirStudents, memberIds]
  );

  async function addStudent(studentId: string) {
    if (!groupId) return;
    await api.post(`/api/groups/${groupId}/students/`, { studentId });
    toast.success("Студент добавлен");
    setPickerOpen(false);
    setQ("");
    await loadGroup();
  }

  async function removeStudent(studentId: string) {
    if (!groupId) return;
    await api.delete(`/api/groups/${groupId}/students/${studentId}/`);
    toast.success("Студент убран");
    await loadGroup();
  }

  async function deleteGroup() {
    if (!groupId) return;
    await api.delete(`/api/groups/${groupId}/`);
    toast.success("Группа удалена");
    navigate("/teacher/groups");
  }

  if (!groupId) return null;

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      </DashboardLayout>
    );
  }

  if (!group) {
    return (
      <DashboardLayout>
        <p className="text-muted-foreground">Группа не найдена.</p>
        <Button asChild variant="outline" className="mt-4 rounded-xl">
          <Link to="/teacher/groups">← Группы</Link>
        </Button>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground hover:text-foreground">
          <Link to="/teacher/groups">← Группы</Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-heading font-bold">{group.name}</h1>
            {group.description ? <p className="text-sm text-muted-foreground mt-1">{group.description}</p> : null}
          </div>
          <Button type="button" variant="destructive" size="sm" className="rounded-xl" onClick={() => setDeleteOpen(true)}>
            Удалить группу
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Студентов: {group.student_ids.length}</p>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="rounded-xl gap-1">
                Добавить студента <ChevronDown className="w-3.5 h-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-0" align="end">
              <div className="p-2 border-b border-border">
                <Input placeholder="Поиск…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 rounded-lg" />
              </div>
              <ul className="max-h-52 overflow-y-auto py-1">
                {pickable.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60"
                      onClick={() => void addStudent(String(s.id))}
                    >
                      {s.full_name?.trim() || s.username}
                      <span className="block text-xs text-muted-foreground">@{s.username}</span>
                    </button>
                  </li>
                ))}
                {pickable.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-muted-foreground">Нет студентов для добавления.</li>
                ) : null}
              </ul>
            </PopoverContent>
          </Popover>
        </div>

        <div className="glass card-elevated rounded-2xl overflow-hidden divide-y divide-border/30">
          {group.student_ids.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">В группе пока нет студентов.</p>
          ) : (
            group.student_ids.map((sid) => (
              <div key={sid} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <p className="text-sm font-medium">{studentLabels[sid] ?? sid}</p>
                <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => void removeStudent(sid)}>
                  Убрать
                </Button>
              </div>
            ))
          )}
        </div>

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Удалить группу?</AlertDialogTitle>
              <AlertDialogDescription>Это действие нельзя отменить.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction onClick={() => void deleteGroup()}>Удалить</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
