import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, getAccessToken } from "@/lib/api";
import { asList } from "@/lib/asList";
import { cn } from "@/lib/utils";
import { useChat } from "@/hooks/useChat";
import { useAuth } from "@/components/AuthProvider";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

type ChatRoomRow = { id: number; name?: string; type?: string; label?: string };
type ChatMessage = {
  id: number;
  sender_id?: string;
  sender?: string;
  content?: string;
  sent_at?: string;
  message_type?: string;
};

function normalizeMsg(raw: Record<string, unknown>): ChatMessage {
  return {
    id: Number(raw.id),
    sender_id: String(raw.sender_id ?? raw.sender ?? ""),
    content: String(raw.content ?? ""),
    sent_at: raw.sent_at ? String(raw.sent_at) : undefined,
    message_type: raw.message_type ? String(raw.message_type) : undefined,
  };
}

type DirUser = { id: string; full_name?: string; username?: string; email?: string; role?: string };

export default function MessagesPage() {
  const { role } = useAuth();
  const staffUi = role === "admin" || role === "teacher";

  const [rooms, setRooms] = useState<ChatRoomRow[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState(false);
  const [draft, setDraft] = useState("");
  const token = useMemo(() => getAccessToken(), []);

  const [dirQ, setDirQ] = useState("");
  const [dirHits, setDirHits] = useState<DirUser[]>([]);
  const [dirLoading, setDirLoading] = useState(false);
  const [openingDm, setOpeningDm] = useState(false);
  const dirTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { messages: live, status } = useChat(activeId ? String(activeId) : null, token);

  const merged = useMemo(() => {
    const byId = new Map<number, ChatMessage>();
    for (const m of history) {
      if (m?.id != null) byId.set(m.id, m);
    }
    for (const raw of live as Record<string, unknown>[]) {
      if (raw?.id != null) byId.set(Number(raw.id), normalizeMsg(raw));
    }
    return Array.from(byId.values()).sort((a, b) => String(a.sent_at).localeCompare(String(b.sent_at)));
  }, [history, live]);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const { data } = await api.get("/api/chat/rooms/");
      const list = asList<ChatRoomRow>(data);
      setRooms(list);
      setActiveId((cur) => cur ?? (list[0]?.id ?? null));
    } catch {
      setRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  useEffect(() => {
    if (!staffUi || !dirQ.trim()) {
      setDirHits([]);
      return;
    }
    if (dirTimer.current) clearTimeout(dirTimer.current);
    dirTimer.current = setTimeout(() => {
      void (async () => {
        setDirLoading(true);
        try {
          const { data } = await api.get("/api/staff/user-directory/", { params: { q: dirQ.trim() } });
          setDirHits(Array.isArray(data) ? (data as DirUser[]) : asList<DirUser>(data));
        } catch {
          setDirHits([]);
        } finally {
          setDirLoading(false);
        }
      })();
    }, 320);
    return () => {
      if (dirTimer.current) clearTimeout(dirTimer.current);
    };
  }, [dirQ, staffUi]);

  useEffect(() => {
    if (!activeId) {
      setHistory([]);
      return;
    }
    let cancelled = false;
    setLoadingMsg(true);
    void api
      .get(`/api/chat/rooms/${activeId}/messages/`)
      .then((r) => {
        if (!cancelled) {
          setHistory(asList<Record<string, unknown>>(r.data).map(normalizeMsg));
        }
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMsg(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  async function openDirect(userId: string) {
    setOpeningDm(true);
    try {
      const { data } = await api.post("/api/chat/direct/", { user_id: userId });
      const room = data as ChatRoomRow;
      setDirQ("");
      setDirHits([]);
      await loadRooms();
      setActiveId(room.id);
    } catch {
      toast.error("Не удалось открыть чат");
    } finally {
      setOpeningDm(false);
    }
  }

  const reloadMessages = useCallback(async () => {
    if (!activeId) return;
    try {
      const { data } = await api.get(`/api/chat/rooms/${activeId}/messages/`);
      setHistory(asList<Record<string, unknown>>(data).map(normalizeMsg));
    } catch {
      /* ignore poll errors */
    }
  }, [activeId]);

  useEffect(() => {
    if (!activeId || status === "open") return;
    const timer = window.setInterval(() => {
      void reloadMessages();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeId, status, reloadMessages]);

  async function onSend() {
    const text = draft.trim();
    if (!text || !activeId) return;
    setDraft("");
    try {
      const { data } = await api.post(`/api/chat/rooms/${activeId}/messages/`, { content: text });
      const msg = normalizeMsg(data as Record<string, unknown>);
      setHistory((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    } catch {
      toast.error("Не удалось отправить сообщение");
      setDraft(text);
    }
  }

  function roomTitle(r: ChatRoomRow) {
    if (r.name?.startsWith("mentora:alerts:")) return "Уведомления платформы";
    if (r.label) return r.label;
    return r.name || `Комната ${r.id}`;
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl space-y-4">
        <h1 className="text-2xl font-heading font-bold">Чат</h1>
        <p className="text-sm text-muted-foreground">
          Сообщения поддержки и системные уведомления (блокировка, деактивация) приходят в отдельные комнаты. Подключение:{" "}
          <span className={cn(status === "open" && "text-success", status === "closed" && "text-muted-foreground")}>
            {status === "open"
              ? "онлайн (мгновенные сообщения)"
              : status === "closed"
                ? "HTTP-режим (обновление каждые 5 с; для live запустите Daphne)"
                : "…"}
          </span>
        </p>

        {staffUi ? (
          <div className="rounded-2xl border border-border bg-card/40 p-4 space-y-2">
            <p className="text-sm font-medium">Написать пользователю</p>
            <p className="text-xs text-muted-foreground">Поиск по имени, логину или email — затем выберите человека из списка.</p>
            <div className="relative">
              <Input
                value={dirQ}
                onChange={(e) => setDirQ(e.target.value)}
                placeholder="Начните ввод…"
                className="rounded-xl"
                disabled={openingDm}
              />
              {dirLoading ? (
                <div className="absolute right-3 top-2.5 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              ) : null}
              {dirHits.length > 0 ? (
                <div className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto rounded-xl border border-border bg-popover shadow-md">
                  {dirHits.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm hover:bg-secondary/70 border-b border-border/40 last:border-0"
                      onClick={() => void openDirect(u.id)}
                      disabled={openingDm}
                    >
                      <span className="font-medium">{u.full_name || u.username || u.email}</span>
                      <span className="block text-xs text-muted-foreground">
                        @{u.username} · {u.email}
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="grid md:grid-cols-[240px_1fr] gap-4 min-h-[420px]">
          <div className="rounded-2xl border border-border bg-card/40 p-2 space-y-1">
            {loadingRooms ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Загрузка…
              </div>
            ) : rooms.length === 0 ? (
              <p className="text-sm text-muted-foreground p-2">Пока нет комнат. После первого уведомления от платформы появится «Уведомления».</p>
            ) : (
              rooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveId(r.id)}
                  className={cn(
                    "w-full text-left rounded-xl px-3 py-2 text-sm transition-colors",
                    activeId === r.id ? "bg-primary/15 text-primary font-medium" : "hover:bg-secondary/60"
                  )}
                >
                  {roomTitle(r)}
                </button>
              ))
            )}
          </div>
          <div className="rounded-2xl border border-border bg-card/40 flex flex-col min-h-[360px]">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMsg ? (
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Загрузка сообщений…
                </p>
              ) : (
                merged.map((m) => (
                  <div key={m.id} className="rounded-xl border border-border/60 bg-background/80 px-3 py-2 text-sm">
                    <p className="text-[10px] uppercase text-muted-foreground mb-1">
                      {m.message_type === "SYSTEM" ? "Система" : `ID ${m.sender_id ?? "?"}`}
                    </p>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    {m.sent_at ? <p className="text-[10px] text-muted-foreground mt-1">{new Date(m.sent_at).toLocaleString("ru-RU")}</p> : null}
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-border p-3 flex gap-2">
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Сообщение…"
                disabled={!activeId}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    onSend();
                  }
                }}
              />
              <Button type="button" onClick={onSend} disabled={!activeId}>
                Отправить
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
