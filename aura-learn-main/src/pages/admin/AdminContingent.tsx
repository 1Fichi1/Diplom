import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { csvDateStamp, downloadCsv, escapeCsvCell } from "@/lib/downloadCsv";
import { Button } from "@/components/ui/button";
import { SearchInputField } from "@/components/SearchInputField";
import { Download } from "lucide-react";

type GroupRow = { id: string; name: string; student_ids: string[] };
type UserRow = { id: string; username: string; full_name: string; email: string; role: string };

export default function AdminContingent() {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [students, setStudents] = useState<UserRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([api.get("/api/groups/"), api.get("/api/users/", { params: { role: "STUDENT" } })])
      .then(([g, u]) => {
        if (cancelled) return;
        setGroups(asList<GroupRow>(g.data));
        setStudents(asList<UserRow>(u.data));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const groupNameByStudent = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const g of groups) {
      for (const sid of g.student_ids || []) {
        const prev = m.get(sid) ?? [];
        prev.push(g.name);
        m.set(sid, prev);
      }
    }
    return m;
  }, [groups]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return students.filter((s) => {
      if (!needle) return true;
      const blob = `${s.full_name} ${s.username} ${s.email}`.toLowerCase();
      return blob.includes(needle);
    });
  }, [students, q]);

  const exportCsv = () => {
    const header = ["id", "username", "full_name", "email", "groups"].map(escapeCsvCell).join(",");
    const body = rows
      .map((s) => {
        const g = (groupNameByStudent.get(s.id) || []).join("; ");
        return [s.id, s.username, s.full_name, s.email, g].map((c) => escapeCsvCell(String(c))).join(",");
      })
      .join("\n");
    downloadCsv(`contingent-${csvDateStamp()}.csv`, `${header}\n${body}`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold">Контингент</h1>
            <p className="text-sm text-muted-foreground mt-1">Студенты и учебные группы (для администратора).</p>
          </div>
          <Button type="button" variant="outline" className="gap-2 shrink-0" onClick={exportCsv} disabled={!rows.length}>
            <Download className="w-4 h-4" />
            Скачать CSV
          </Button>
        </div>
        <div className="max-w-md">
          <SearchInputField value={q} onChange={setQ} placeholder="Поиск по имени, логину, email…" />
        </div>
        {loading ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
        {!loading ? (
          <div className="glass card-elevated rounded-2xl overflow-hidden border border-border/50">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 border-b border-border">
                <tr>
                  <th className="text-left p-3 font-medium">ФИО</th>
                  <th className="text-left p-3 font-medium">Логин</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Email</th>
                  <th className="text-left p-3 font-medium">Группы</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="border-b border-border/40 last:border-0">
                    <td className="p-3">{s.full_name || "—"}</td>
                    <td className="p-3 text-muted-foreground">@{s.username}</td>
                    <td className="p-3 text-muted-foreground hidden md:table-cell">{s.email}</td>
                    <td className="p-3 text-xs">{(groupNameByStudent.get(s.id) || []).join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 ? <p className="p-6 text-sm text-muted-foreground text-center">Никого не найдено.</p> : null}
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
