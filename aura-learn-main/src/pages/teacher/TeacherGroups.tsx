import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { toast } from "sonner";

type GroupRow = { id: string; name: string; description?: string };

export default function TeacherGroups() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [gName, setGName] = useState("");
  const [gSpec, setGSpec] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    void api
      .get("/api/groups/")
      .then((r) => {
        setGroups(asList<GroupRow>(r.data));
      })
      .catch((e) => {
        const msg = e instanceof Error ? e.message : "Failed to load groups";
        setError(msg);
        toast.error(msg);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void api
      .get("/api/groups/")
      .then((r) => {
        if (!cancelled) setGroups(asList<GroupRow>(r.data));
      })
      .catch((e) => {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : "Failed to load groups";
        setError(msg);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const st = location.state as { openCreate?: boolean } | null;
    if (st?.openCreate) {
      setCreateOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  async function onCreateGroup() {
    const name = gName.trim();
    if (!name) {
      toast.error("Укажите название группы");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post<GroupRow>("/api/groups/", {
        name,
        description: gSpec.trim(),
      });
      toast.success("Группа создана");
      setCreateOpen(false);
      setGName("");
      setGSpec("");
      load();
      if (data?.id) navigate(`/teacher/groups/${data.id}`);
    } catch {
      toast.error("Не удалось создать группу");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-heading font-bold">{t("nav.teacherGroups")}</h1>
            <p className="text-muted-foreground text-sm mt-1">{t("teacher.groups.subtitle")}</p>
          </div>
          <Button type="button" className="rounded-xl" onClick={() => setCreateOpen(true)}>
            Создать группу
          </Button>
        </div>
        {loading ? <p className="text-sm text-muted-foreground">Загрузка…</p> : null}
        {!loading && error ? <p className="text-sm text-destructive">{error}</p> : null}
        {!loading && groups.length === 0 ? <p className="text-sm text-muted-foreground">Групп пока нет.</p> : null}
        <div className="space-y-2">
          {groups.map((g) => (
            <Link
              key={g.id}
              to={`/teacher/groups/${g.id}`}
              className="block glass card-elevated rounded-2xl p-4 hover:bg-secondary/30 transition-colors"
            >
              <p className="font-medium">{g.name}</p>
              {g.description ? <p className="text-xs text-muted-foreground mt-1">{g.description}</p> : null}
            </Link>
          ))}
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Новая группа</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Название группы *</p>
                <Input value={gName} onChange={(e) => setGName(e.target.value)} className="rounded-lg" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Специальность (опционально)</p>
                <Input value={gSpec} onChange={(e) => setGSpec(e.target.value)} className="rounded-lg" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setCreateOpen(false)}>
                Отмена
              </Button>
              <Button type="button" className="rounded-xl" disabled={saving} onClick={() => void onCreateGroup()}>
                Создать
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
