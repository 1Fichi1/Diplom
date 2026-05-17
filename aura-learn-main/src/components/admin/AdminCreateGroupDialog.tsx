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
import { useLanguage } from "@/components/LanguageProvider";
import { SearchInputField } from "@/components/SearchInputField";
import { useAdminMockStore } from "@/stores/adminMockStore";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AdminCreateGroupDialog({ open, onOpenChange }: Props) {
  const { t } = useLanguage();
  const users = useAdminMockStore((s) => s.users);
  const addGroup = useAdminMockStore((s) => s.addGroup);

  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [studentOpen, setStudentOpen] = useState(false);
  const [studentQ, setStudentQ] = useState("");
  const [nameErr, setNameErr] = useState<string | null>(null);

  const students = useMemo(() => users.filter((u) => u.role === "student"), [users]);
  const filteredStudents = useMemo(() => {
    const q = studentQ.trim().toLowerCase();
    const list = students.filter((s) => !studentIds.includes(s.id));
    if (!q) return list;
    return list.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [students, studentQ, studentIds]);

  function reset() {
    setName("");
    setSpecialty("");
    setStudentIds([]);
    setStudentQ("");
    setNameErr(null);
    setStudentOpen(false);
  }

  function addStudent(id: string) {
    if (studentIds.includes(id)) return;
    setStudentIds((prev) => [...prev, id]);
    setStudentOpen(false);
    setStudentQ("");
  }

  function removeStudent(id: string) {
    setStudentIds((prev) => prev.filter((s) => s !== id));
  }

  function onCreate() {
    if (!name.trim()) {
      setNameErr("Укажите название группы.");
      return;
    }
    setNameErr(null);
    addGroup({
      name: name.trim(),
      specialty: specialty.trim(),
      studentIds,
    });
    reset();
    onOpenChange(false);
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
          <DialogTitle>Создать группу</DialogTitle>
          <DialogDescription>Группа будет добавлена в демо-данные на этом устройстве.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <div>
            <label className="text-sm font-medium mb-1.5 block" htmlFor="cg-name">
              Название группы *
            </label>
            <Input id="cg-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl" placeholder="Например, ИВТ-301" />
            {nameErr ? <p className="text-xs text-destructive mt-1">{nameErr}</p> : null}
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block" htmlFor="cg-spec">
              Специальность
            </label>
            <Input id="cg-spec" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="rounded-xl" placeholder="Например, Информатика" />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-medium">Студенты</span>
              <Popover open={studentOpen} onOpenChange={setStudentOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="rounded-xl gap-1">
                    Добавить <ChevronDown className="w-3.5 h-3.5" />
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
                        <button type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/60" onClick={() => addStudent(s.id)}>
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
            <div className="flex flex-wrap gap-2">
              {studentIds.map((sid) => {
                const s = users.find((u) => u.id === sid);
                return (
                  <span key={sid} className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs">
                    {s?.fullName ?? sid}
                    <button
                      type="button"
                      className="rounded-md px-1.5 py-0.5 hover:bg-secondary text-muted-foreground hover:text-foreground text-[11px] font-medium"
                      onClick={() => removeStudent(sid)}
                    >
                      ✕
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button type="button" onClick={onCreate}>
            Создать
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
