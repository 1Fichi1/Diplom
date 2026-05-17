import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { enUS, ru } from "date-fns/locale";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useLanguage } from "@/components/LanguageProvider";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CommunityEventRow = {
  id: number;
  title: string;
  description: string | null;
  location: string;
  start_datetime: string;
  attendee_count: number;
  is_registered: boolean;
  organizer_name?: string;
};

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function toTime(value: string): number {
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) ? Number.POSITIVE_INFINITY : ts;
}

function EventCard({
  ev,
  showPastBadge,
  today,
  t,
  formatEventDate,
}: {
  ev: CommunityEventRow;
  showPastBadge: boolean;
  today: Date;
  t: (k: string) => string;
  formatEventDate: (iso: string) => string;
}) {
  const past = new Date(ev.start_datetime) < today;
  return (
    <div className="glass card-elevated rounded-2xl p-5 flex flex-col gap-3 h-full">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-heading font-semibold text-lg leading-snug">{ev.title}</h3>
        {showPastBadge && past ? (
          <span className="text-xs shrink-0 px-2 py-1 rounded-full badge-draft">{t("events.eventCompleted")}</span>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">{formatEventDate(ev.start_datetime)}</p>
      <p className="text-sm">{ev.location}</p>
      {ev.organizer_name ? (
        <p className="text-sm text-muted-foreground">
          {t("events.organizer")}: {ev.organizer_name}
        </p>
      ) : null}
      {ev.description ? <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap line-clamp-6">{ev.description}</p> : null}
      <p className="text-sm mt-auto">
        {t("events.attendeeCount")}: {ev.attendee_count}
      </p>
      {ev.is_registered ? <p className="text-sm font-medium text-primary">{t("events.youAreRegistered")}</p> : null}
    </div>
  );
}

export default function StudentEvents() {
  const { t, language } = useLanguage();
  const dateLocale = language === "en" ? enUS : ru;
  const [events, setEvents] = useState<CommunityEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get("/api/community-events/", { params: { page_size: 100 } });
      setEvents(asList<CommunityEventRow>(data));
    } catch (e) {
      console.error(e);
      const msg = e instanceof Error ? e.message : "Failed to load events";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const today = useMemo(() => startOfToday(), []);

  const formatEventDate = (iso: string) => {
    try {
      return format(new Date(iso), "d MMMM yyyy, HH:mm", { locale: dateLocale });
    } catch {
      return iso;
    }
  };

  const upcoming = useMemo(() => {
    const todayTs = today.getTime();
    return events
      .filter((e) => toTime(e.start_datetime) >= todayTs)
      .sort((a, b) => toTime(a.start_datetime) - toTime(b.start_datetime));
  }, [events, today]);

  const allSorted = useMemo(() => {
    return [...events].sort((a, b) => toTime(a.start_datetime) - toTime(b.start_datetime));
  }, [events]);

  const myEvents = useMemo(() => {
    return allSorted.filter((e) => e.is_registered);
  }, [allSorted]);

  const register = async (id: number) => {
    setBusyId(id);
    try {
      await api.post(`/api/community-events/${id}/register/`);
      toast.success(t("common.save"));
      await loadEvents();
    } catch {
      toast.error("Failed to register");
    } finally {
      setBusyId(null);
    }
  };

  const unregister = async (id: number) => {
    setBusyId(id);
    try {
      await api.delete(`/api/community-events/${id}/register/`);
      toast.success(t("common.save"));
      await loadEvents();
    } catch {
      toast.error("Failed to unregister");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-heading font-bold mb-6">{t("nav.events")}</h1>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <>
          <h2 className="text-lg font-heading font-semibold mb-4">{t("events.upcomingSection")}</h2>
          {allSorted.length === 0 ? (
            <p className="text-sm text-muted-foreground mb-10">{t("events.noUpcoming")}</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mb-12">
              {(upcoming.length > 0 ? upcoming : allSorted).map((ev) => (
                <div key={ev.id} className="flex flex-col gap-3">
                  <EventCard ev={ev} showPastBadge={false} today={today} t={t} formatEventDate={formatEventDate} />
                  <div className="flex gap-2">
                    {ev.is_registered ? (
                      <Button
                        type="button"
                        variant="outline"
                        className={cn("flex-1 border-destructive/40 text-destructive hover:bg-destructive/10")}
                        disabled={busyId === ev.id}
                        onClick={() => void unregister(ev.id)}
                      >
                        {t("events.unregisterFromEvent")}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        className="flex-1 gradient-bg text-primary-foreground"
                        disabled={busyId === ev.id}
                        onClick={() => void register(ev.id)}
                      >
                        {t("events.registerForEvent")}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <h2 className="text-lg font-heading font-semibold mb-4">{t("events.myEvents")}</h2>
          {myEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {myEvents.map((ev) => {
                const past = new Date(ev.start_datetime) < today;
                return (
                  <div key={`my-${ev.id}`} className="flex flex-col gap-3">
                    <EventCard ev={ev} showPastBadge today={today} t={t} formatEventDate={formatEventDate} />
                    {!past ? (
                      <Button
                        type="button"
                        variant="outline"
                        className={cn("border-destructive/40 text-destructive hover:bg-destructive/10")}
                        disabled={busyId === ev.id}
                        onClick={() => void unregister(ev.id)}
                      >
                        {t("events.unregisterFromEvent")}
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
