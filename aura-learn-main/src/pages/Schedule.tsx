import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { useAuthStore } from "@/stores/authStore";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const SLOT_LABELS: Record<number, string> = {
  1: "08:30 – 10:05",
  2: "10:15 – 11:50",
  3: "12:10 – 13:45",
  4: "14:15 – 15:50",
  5: "16:00 – 17:35",
  6: "17:45 – 19:20",
};

const WEEKDAY_KEYS = [
  "schedule.day.mon",
  "schedule.day.tue",
  "schedule.day.wed",
  "schedule.day.thu",
  "schedule.day.fri",
  "schedule.day.sat",
  "schedule.day.sun",
] as const;

type StudyGroupRow = { id: string; name: string; description?: string; created_by?: string | null };
type SlotRow = {
  id?: number;
  weekday: number;
  slot_index: number;
  subject: string;
  teacher_name: string;
  room: string;
};

function slotRowLabel(n: number, t: (key: string, vars?: Record<string, string | number>) => string) {
  return SLOT_LABELS[n] ?? t("schedule.slotN", { n });
}

export default function Schedule() {
  const { t } = useLanguage();
  const { role } = useAuth();
  const apiUser = useAuthStore((s) => s.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [groups, setGroups] = useState<StudyGroupRow[]>([]);
  const [groupId, setGroupId] = useState("");
  const [slots, setSlots] = useState<SlotRow[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [creatingGroup, setCreatingGroup] = useState(false);
  const newGroupInputRef = useRef<HTMLInputElement>(null);

  const canEdit = role === "admin" || role === "teacher";

  const filteredGroups = useMemo(() => {
    if (role === "admin") return groups;
    if (role === "teacher") {
      const uid = apiUser?.id;
      if (!uid) return [];
      return groups.filter((g) => g.created_by === uid);
    }
    return groups;
  }, [groups, role, apiUser?.id]);

  const pickerGroups = role === "teacher" ? filteredGroups : groups;

  const selectGroup = useCallback(
    (id: string) => {
      setGroupId(id);
      if (id) setSearchParams({ group: id }, { replace: true });
      else setSearchParams({}, { replace: true });
    },
    [setSearchParams]
  );

  useEffect(() => {
    const st = location.state as { openCreate?: boolean } | null;
    if (st?.openCreate) {
      newGroupInputRef.current?.focus();
      navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: {} });
    }
  }, [location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoadingGroups(true);
      try {
        const { data } = await api.get("/api/groups/");
        const list = asList<StudyGroupRow>(data);
        if (cancelled) return;
        setGroups(list);
        const fromUrl = searchParams.get("group");
        setGroupId((prev) => {
          if (fromUrl && list.some((g) => g.id === fromUrl)) return fromUrl;
          if (prev && list.some((g) => g.id === prev)) return prev;
          if (role === "teacher") {
            const uid = apiUser?.id;
            const mine = uid ? list.find((g) => g.created_by === uid) : undefined;
            return (mine ?? list[0])?.id ?? "";
          }
          return list[0]?.id ?? "";
        });
      } catch {
        if (!cancelled) toast.error(t("common.error"));
        if (!cancelled) setGroups([]);
      } finally {
        if (!cancelled) setLoadingGroups(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [role, apiUser?.id, t]);

  useEffect(() => {
    const g = searchParams.get("group");
    if (g && groups.some((x) => x.id === g)) setGroupId(g);
  }, [searchParams, groups]);

  useEffect(() => {
    if (!groupId) return;
    if (searchParams.get("group") !== groupId) {
      setSearchParams({ group: groupId }, { replace: true });
    }
  }, [groupId, searchParams, setSearchParams]);

  const loadSlots = useCallback(async () => {
    if (!groupId) {
      setSlots([]);
      return;
    }
    setLoadingSlots(true);
    try {
      const { data } = await api.get<SlotRow[]>(`/api/groups/${groupId}/schedule/`);
      setSlots(Array.isArray(data) ? data : asList<SlotRow>(data));
    } catch {
      toast.error(t("common.error"));
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [groupId, t]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const cellMap = useMemo(() => {
    const m = new Map<string, SlotRow>();
    for (const s of slots) {
      m.set(`${s.weekday}-${s.slot_index}`, s);
    }
    return m;
  }, [slots]);

  const slotNums = useMemo(() => {
    const set = new Set<number>();
    for (const s of slots) set.add(s.slot_index);
    for (let i = 1; i <= 6; i++) set.add(i);
    return Array.from(set).sort((a, b) => a - b);
  }, [slots]);

  const todayCol = useMemo(() => {
    const js = new Date().getDay();
    const map = [6, 0, 1, 2, 3, 4, 5];
    return map[js];
  }, []);

  function setCell(weekday: number, slotIndex: number, field: "subject" | "teacher_name" | "room", value: string) {
    if (!canEdit) return;
    const key = `${weekday}-${slotIndex}`;
    const prev = cellMap.get(key);
    const next: SlotRow = {
      weekday,
      slot_index: slotIndex,
      subject: prev?.subject ?? "",
      teacher_name: prev?.teacher_name ?? "",
      room: prev?.room ?? "",
      id: prev?.id,
      [field]: value,
    };
    const rest = slots.filter((s) => !(s.weekday === weekday && s.slot_index === slotIndex));
    setSlots([...rest, next]);
  }

  async function saveSchedule() {
    if (!groupId || !canEdit) return;
    setSaving(true);
    try {
      const payload: SlotRow[] = [];
      for (let wd = 0; wd < 7; wd++) {
        for (const si of slotNums) {
          const c = cellMap.get(`${wd}-${si}`);
          if (!c) continue;
          const sub = (c.subject || "").trim();
          const teach = (c.teacher_name || "").trim();
          const room = (c.room || "").trim();
          if (!sub && !teach && !room) continue;
          payload.push({
            weekday: wd,
            slot_index: si,
            subject: sub || "—",
            teacher_name: teach,
            room,
          });
        }
      }
      const { data } = await api.put<SlotRow[]>(`/api/groups/${groupId}/schedule/`, payload);
      setSlots(Array.isArray(data) ? data : asList<SlotRow>(data));
      toast.success(t("common.save"));
    } catch {
      toast.error(t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  async function createScheduleGroup() {
    const name = newGroupName.trim();
    if (!name || !canEdit) return;
    setCreatingGroup(true);
    try {
      const { data } = await api.post<StudyGroupRow>("/api/groups/", { name });
      const row = data as StudyGroupRow;
      setGroups((prev) => [...prev, row]);
      selectGroup(row.id);
      setNewGroupName("");
      toast.success(t("common.save"));
    } catch {
      toast.error(t("common.error"));
    } finally {
      setCreatingGroup(false);
    }
  }

  const subtitle =
    role === "student"
      ? t("schedule.platformSubtitleStudent")
      : canEdit
        ? t("schedule.platformSubtitleAdmin")
        : t("schedule.platformSubtitleRead");

  const tabsValue = groupId && pickerGroups.some((g) => g.id === groupId) ? groupId : pickerGroups[0]?.id ?? "";

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-bold">{t("schedule.title")}</h1>
            <p className="text-muted-foreground text-sm mt-1 max-w-xl">{subtitle}</p>
          </div>
          {canEdit && groupId ? (
            <Button type="button" className="rounded-xl shrink-0 gap-2" onClick={() => void saveSchedule()} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {t("schedule.saveSchedule")}
            </Button>
          ) : null}
        </div>

        {loadingGroups ? (
          <div className="glass card-elevated rounded-2xl p-8 flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> {t("common.loading")}
          </div>
        ) : (
          <div className="glass card-elevated rounded-2xl p-4 sm:p-6 space-y-4">
            {canEdit ? (
              <div className="flex flex-col sm:flex-row gap-3 sm:items-end max-w-xl">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="new-grp">{t("schedule.newScheduleGroup")}</Label>
                  <Input
                    id="new-grp"
                    ref={newGroupInputRef}
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder={t("schedule.newGroupPlaceholder")}
                    className="rounded-xl"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void createScheduleGroup();
                      }
                    }}
                  />
                </div>
                <Button
                  type="button"
                  className="rounded-xl shrink-0"
                  disabled={creatingGroup || !newGroupName.trim()}
                  onClick={() => void createScheduleGroup()}
                >
                  {creatingGroup ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {t("schedule.addGroupButton")}
                </Button>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label className="text-sm font-medium">{t("schedule.selectStudyGroup")}</Label>
              {pickerGroups.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("schedule.noStudyGroup")}</p>
              ) : (
                <Tabs value={tabsValue} onValueChange={(v) => selectGroup(v)} className="w-full">
                  <TabsList className="h-auto min-h-10 flex flex-wrap justify-start gap-1 p-2 bg-secondary/50 w-full max-w-full">
                    {pickerGroups.map((g) => (
                      <TabsTrigger key={g.id} value={g.id} className="rounded-lg shrink-0 data-[state=active]:shadow-sm">
                        {g.name}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              )}
            </div>

            {!groupId ? (
              <p className="text-sm text-muted-foreground">{t("schedule.noGroupSelected")}</p>
            ) : loadingSlots ? (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> {t("common.loading")}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border/50">
                <table className="w-full text-xs sm:text-sm min-w-[720px]">
                  <thead>
                    <tr className="border-b border-border/50 bg-secondary/30">
                      <th className="p-2 sm:p-3 text-left font-medium text-muted-foreground w-36 sm:w-44">
                        {t("schedule.time")}
                      </th>
                      {WEEKDAY_KEYS.map((key, i) => (
                        <th
                          key={key}
                          className={cn(
                            "p-2 sm:p-3 text-left font-medium text-muted-foreground min-w-[120px]",
                            i === todayCol && "bg-primary/10 text-primary"
                          )}
                        >
                          {t(key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {slotNums.map((n) => (
                      <tr key={n} className="border-b border-border/30">
                        <td className="p-2 sm:p-3 text-muted-foreground align-top whitespace-nowrap">
                          {slotRowLabel(n, t)}
                        </td>
                        {WEEKDAY_KEYS.map((_, di) => {
                          const c = cellMap.get(`${di}-${n}`) ?? {
                            weekday: di,
                            slot_index: n,
                            subject: "",
                            teacher_name: "",
                            room: "",
                          };
                          return (
                            <td
                              key={`${n}-${di}`}
                              className={cn(
                                "p-2 sm:p-3 align-top",
                                di === todayCol && "bg-primary/5 border-x border-primary/10"
                              )}
                            >
                              {canEdit ? (
                                <div className="space-y-1">
                                  <input
                                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs"
                                    placeholder={t("schedule.cellSubject")}
                                    value={c.subject === "—" ? "" : c.subject}
                                    onChange={(e) => setCell(di, n, "subject", e.target.value)}
                                  />
                                  <input
                                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs"
                                    placeholder={t("schedule.cellTeacher")}
                                    value={c.teacher_name}
                                    onChange={(e) => setCell(di, n, "teacher_name", e.target.value)}
                                  />
                                  <input
                                    className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs"
                                    placeholder={t("schedule.cellRoom")}
                                    value={c.room}
                                    onChange={(e) => setCell(di, n, "room", e.target.value)}
                                  />
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <p className="font-medium leading-snug">{c.subject && c.subject !== "—" ? c.subject : "—"}</p>
                                  <p className="text-muted-foreground leading-snug">{c.teacher_name || "—"}</p>
                                  <p className="text-muted-foreground text-[11px]">{c.room || "—"}</p>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
