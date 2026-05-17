import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { enUS, ru } from "date-fns/locale";
import { Pencil, Trash2, UserPlus, Download } from "lucide-react";
import { toast } from "sonner";
import { csvDateStamp, downloadCsv, escapeCsvCell } from "@/lib/downloadCsv";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ApiUser } from "@/stores/authStore";

type CommunityEventRegistration = {
  student_id: string;
  username: string;
  full_name: string;
  first_name: string;
  last_name: string;
  joined_at: string;
};

export type CommunityEventRow = {
  id: number;
  title: string;
  description: string | null;
  location: string;
  start_datetime: string;
  created_at: string;
  updated_at: string;
  attendee_count: number;
  is_registered: boolean;
  registrations: CommunityEventRegistration[];
  organizer_name?: string;
};

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function emptyForm() {
  return { title: "", description: "", location: "", startLocal: "" };
}

export default function AdminEvents() {
  const { t, language } = useLanguage();
  const dateLocale = language === "en" ? enUS : ru;
  const [events, setEvents] = useState<CommunityEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [detailEvent, setDetailEvent] = useState<CommunityEventRow | null>(null);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<CommunityEventRow | null>(null);
  const [form, setForm] = useState(() => emptyForm());
  const [editingId, setEditingId] = useState<number | null>(null);
  const [students, setStudents] = useState<ApiUser[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/community-events/", { params: { page_size: 100 } });
      setEvents(asList<CommunityEventRow>(data));
    } catch (e) {
      console.error(e);
      toast.error("Failed to load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const loadStudents = useCallback(async () => {
    try {
      const { data } = await api.get("/api/users/", { params: { role: "STUDENT" } });
      setStudents(asList<ApiUser>(data));
    } catch {
      toast.error("Failed to load students");
    }
  }, []);

  useEffect(() => {
    if (detailEvent) void loadStudents();
  }, [detailEvent, loadStudents]);

  const formatEventDate = (iso: string) => {
    try {
      return format(new Date(iso), "d MMMM yyyy, HH:mm", { locale: dateLocale });
    } catch {
      return iso;
    }
  };

  const openCreate = () => {
    setForm(emptyForm());
    setCreateOpen(true);
  };

  const openEdit = (ev: CommunityEventRow) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      description: ev.description || "",
      location: ev.location,
      startLocal: toDatetimeLocalValue(ev.start_datetime),
    });
    setEditOpen(true);
  };

  const upsertPayload = () => ({
    title: form.title.trim(),
    description: form.description.trim() || null,
    location: form.location.trim(),
    start_datetime: new Date(form.startLocal).toISOString(),
  });

  const mergeEvent = (updated: CommunityEventRow) => {
    setEvents((list) => list.map((e) => (e.id === updated.id ? updated : e)));
    setDetailEvent((d) => (d && d.id === updated.id ? { ...d, ...updated, registrations: updated.registrations } : d));
  };

  const refreshEvent = async (id: number) => {
    const { data } = await api.get<CommunityEventRow>(`/api/community-events/${id}/`);
    mergeEvent(data);
    return data;
  };

  const openDetail = async (ev: CommunityEventRow) => {
    setDetailEvent(ev);
    setStudentSearch("");
    try {
      const full = await refreshEvent(ev.id);
      setDetailEvent(full);
    } catch {
      toast.error("Не удалось загрузить участников");
    }
  };

  const handleCreate = async () => {
    if (!form.title.trim() || !form.location.trim() || !form.startLocal) {
      toast.error(t("events.eventTitle") + " / " + t("events.eventDate") + " / " + t("events.eventLocation"));
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/api/community-events/", upsertPayload());
      toast.success(t("common.save"));
      setCreateOpen(false);
      setForm(emptyForm());
      await loadEvents();
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "response" in e ? String((e as { response?: { data?: { detail?: string } } }).response?.data?.detail) : "";
      toast.error(msg || "Create failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (editingId == null) return;
    const id = editingId;
    if (!form.title.trim() || !form.location.trim() || !form.startLocal) {
      toast.error(t("events.eventTitle") + " / " + t("events.eventDate") + " / " + t("events.eventLocation"));
      return;
    }
    setSubmitting(true);
    try {
      await api.patch(`/api/community-events/${id}/`, upsertPayload());
      toast.success(t("common.save"));
      setEditOpen(false);
      setEditingId(null);
      await loadEvents();
      if (detailEvent?.id === id) await refreshEvent(id);
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "response" in e ? String((e as { response?: { data?: { detail?: string } } }).response?.data?.detail) : "";
      toast.error(msg || "Update failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await api.delete(`/api/community-events/${deleteTarget.id}/`);
      toast.success(t("common.delete"));
      setDeleteTarget(null);
      if (detailEvent?.id === deleteTarget.id) setDetailEvent(null);
      await loadEvents();
    } catch {
      toast.error("Delete failed");
    } finally {
      setSubmitting(false);
    }
  };

  const addAttendee = async (studentId: string) => {
    if (!detailEvent) return;
    try {
      await api.post(`/api/community-events/${detailEvent.id}/attendees/`, { student_id: String(studentId) });
      toast.success(t("common.save"));
      await refreshEvent(detailEvent.id);
    } catch {
      toast.error("Failed to add attendee");
    }
  };

  const removeAttendee = async (studentId: string) => {
    if (!detailEvent) return;
    if (!window.confirm(t("events.removeAttendeeConfirm"))) return;
    try {
      await api.delete(`/api/community-events/${detailEvent.id}/attendees/${studentId}/`);
      toast.success(t("common.delete"));
      await refreshEvent(detailEvent.id);
    } catch {
      toast.error("Failed to remove attendee");
    }
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    const regIds = new Set((detailEvent?.registrations || []).map((r) => r.student_id));
    return students.filter((s) => {
      if (regIds.has(s.id)) return false;
      if (!q) return true;
      const blob = `${s.full_name || ""} ${s.username || ""} ${s.email || ""}`.toLowerCase();
      return blob.includes(q);
    });
  }, [students, studentSearch, detailEvent]);

  const downloadRegistrationsCsv = () => {
    if (!detailEvent) return;
    const rows = detailEvent.registrations || [];
    const header = ["student_id", "username", "full_name", "joined_at"].map(escapeCsvCell).join(",");
    const body = rows
      .map((r) =>
        [r.student_id, r.username, r.full_name || [r.first_name, r.last_name].filter(Boolean).join(" "), r.joined_at]
          .map((c) => escapeCsvCell(String(c)))
          .join(",")
      )
      .join("\n");
    downloadCsv(`event-${detailEvent.id}-attendees-${csvDateStamp()}.csv`, `${header}\n${body}`);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-heading font-bold">{t("nav.events")}</h1>
        <Button type="button" className="gradient-bg text-primary-foreground shrink-0" onClick={openCreate}>
          {t("events.createEvent")}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.map((ev) => {
            const desc = ev.description?.trim() || "";
            const isLong = desc.length > 160;
            const showFull = expanded[ev.id];
            const shown = !isLong || showFull ? desc : `${desc.slice(0, 160)}…`;
            return (
              <div key={ev.id} className="glass card-elevated rounded-2xl p-5 flex flex-col gap-3">
                <button
                  type="button"
                  className="text-left font-heading font-semibold text-lg hover:text-primary transition-colors"
                  onClick={() => void openDetail(ev)}
                >
                  {ev.title}
                </button>
                <p className="text-sm text-muted-foreground">{formatEventDate(ev.start_datetime)}</p>
                <p className="text-sm">{ev.location}</p>
                {ev.organizer_name ? (
                  <p className="text-sm text-muted-foreground">
                    {t("events.organizer")}: {ev.organizer_name}
                  </p>
                ) : null}
                {desc ? (
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    <p className="whitespace-pre-wrap">{shown}</p>
                    {isLong ? (
                      <button
                        type="button"
                        className="text-primary text-xs mt-1 hover:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpanded((m) => ({ ...m, [ev.id]: !showFull }));
                        }}
                      >
                        {showFull ? t("events.showLess") : t("events.showMore")}
                      </button>
                    ) : null}
                  </div>
                ) : null}
                <p className="text-sm">
                  {t("events.attendeeCount")}: {ev.attendee_count}
                </p>
                <div className="flex flex-wrap gap-2 mt-auto pt-2">
                  <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => void openDetail(ev)}>
                    {t("events.attendees")}
                  </Button>
                  <Button type="button" variant="outline" size="icon" onClick={() => openEdit(ev)} aria-label="edit">
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button type="button" variant="outline" size="icon" onClick={() => setDeleteTarget(ev)} aria-label="delete">
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("events.createEvent")}</DialogTitle>
            <DialogDescription />
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="ce-title">{t("events.eventTitle")}</Label>
              <Input id="ce-title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="ce-desc">{t("events.eventDescription")}</Label>
              <Textarea id="ce-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1" rows={3} />
            </div>
            <div>
              <Label htmlFor="ce-dt">{t("events.eventDate")}</Label>
              <Input id="ce-dt" type="datetime-local" value={form.startLocal} onChange={(e) => setForm((f) => ({ ...f, startLocal: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="ce-loc">{t("events.eventLocation")}</Label>
              <Input id="ce-loc" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="button" className="gradient-bg text-primary-foreground" disabled={submitting} onClick={() => void handleCreate()}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("events.editEvent")}</DialogTitle>
            <DialogDescription />
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="ee-title">{t("events.eventTitle")}</Label>
              <Input id="ee-title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="ee-desc">{t("events.eventDescription")}</Label>
              <Textarea id="ee-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1" rows={3} />
            </div>
            <div>
              <Label htmlFor="ee-dt">{t("events.eventDate")}</Label>
              <Input id="ee-dt" type="datetime-local" value={form.startLocal} onChange={(e) => setForm((f) => ({ ...f, startLocal: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="ee-loc">{t("events.eventLocation")}</Label>
              <Input id="ee-loc" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="button" className="gradient-bg text-primary-foreground" disabled={submitting} onClick={() => void handleEdit()}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!detailEvent} onOpenChange={(o) => !o && setDetailEvent(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {detailEvent ? (
            <>
              <DialogHeader>
                <DialogTitle>{detailEvent.title}</DialogTitle>
                <DialogDescription className="space-y-1 text-left">
                  <span className="block text-foreground">{formatEventDate(detailEvent.start_datetime)}</span>
                  <span className="block">{detailEvent.location}</span>
                </DialogDescription>
              </DialogHeader>
              {detailEvent.description ? <p className="text-sm text-muted-foreground whitespace-pre-wrap">{detailEvent.description}</p> : null}
              <div className="border-t border-border pt-4 space-y-3">
                <div className="flex items-center gap-2 font-medium text-sm">
                  <UserPlus className="w-4 h-4" />
                  {t("events.addAttendee")}
                </div>
                <Input
                  placeholder={t("events.searchStudentPlaceholder")}
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
                <div className="max-h-40 overflow-y-auto rounded-md border border-border divide-y divide-border">
                  {filteredStudents.slice(0, 50).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/50"
                      onClick={() => void addAttendee(s.id)}
                    >
                      <span className="font-medium">{s.full_name || s.username}</span>
                      <span className="text-muted-foreground ml-2">@{s.username}</span>
                    </button>
                  ))}
                  {filteredStudents.length === 0 ? <p className="p-3 text-sm text-muted-foreground">—</p> : null}
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h4 className="font-medium text-sm">{t("events.attendees")}</h4>
                  {(detailEvent.registrations || []).length > 0 ? (
                    <Button type="button" variant="outline" size="sm" className="gap-1" onClick={downloadRegistrationsCsv}>
                      <Download className="w-4 h-4" />
                      CSV
                    </Button>
                  ) : null}
                </div>
                <ul className="space-y-2">
                  {(detailEvent.registrations || []).map((r) => (
                    <li key={r.student_id} className="flex items-center justify-between gap-2 text-sm">
                      <span>
                        {r.full_name || [r.first_name, r.last_name].filter(Boolean).join(" ") || r.username}
                        <span className="text-muted-foreground ml-2">@{r.username}</span>
                        <span className="block text-xs text-muted-foreground">
                          {format(new Date(r.joined_at), "d.MM.yyyy HH:mm", { locale: dateLocale })}
                        </span>
                      </span>
                      <Button type="button" variant="outline" size="sm" onClick={() => void removeAttendee(r.student_id)}>
                        {t("events.removeAttendee")}
                      </Button>
                    </li>
                  ))}
                  {!(detailEvent.registrations || []).length ? <li className="text-sm text-muted-foreground">—</li> : null}
                </ul>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.delete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("events.deleteEventConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className={cn("bg-destructive text-destructive-foreground hover:bg-destructive/90")}
              disabled={submitting}
              onClick={() => void handleDelete()}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
