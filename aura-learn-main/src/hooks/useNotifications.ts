import { useCallback, useEffect, useRef, useState } from "react";
import { getApiBaseUrl } from "@/lib/getApiBaseUrl";

const wsBase = () => {
  const base = getApiBaseUrl();
  if (base) return base.replace(/^http/, "ws");
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}`;
};

export function useNotificationsSocket(token: string | null) {
  const [last, setLast] = useState<Record<string, unknown> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!token) return;
    const url = `${wsBase()}/ws/notifications/?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string);
        if (msg.type === "new_notification") setLast(msg);
      } catch {
        /* ignore */
      }
    };
    return () => ws.close();
  }, [token]);

  return { lastEvent: last };
}
