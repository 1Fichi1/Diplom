import { useCallback, useEffect, useRef, useState } from "react";
import { getApiBaseUrl } from "@/lib/getApiBaseUrl";

/** WebSocket URL: same origin (Vite /ws proxy) or direct backend host. */
function chatWsUrl(roomId: string, token: string): string {
  const base = getApiBaseUrl();
  if (base) {
    const wsBase = base.replace(/^http:\/\//i, "ws://").replace(/^https:\/\//i, "wss://");
    return `${wsBase}/ws/chat/${roomId}/?token=${encodeURIComponent(token)}`;
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws/chat/${roomId}/?token=${encodeURIComponent(token)}`;
}

export function useChat(roomId: string | null, token: string | null) {
  const [messages, setMessages] = useState<unknown[]>([]);
  const [status, setStatus] = useState<"idle" | "open" | "closed">("idle");
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!roomId || !token) {
      setStatus("idle");
      return;
    }
    setMessages([]);
    const url = chatWsUrl(roomId, token);
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onopen = () => setStatus("open");
    ws.onclose = () => setStatus("closed");
    ws.onerror = () => setStatus("closed");
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string);
        if (msg.type === "new_message" && msg.data) {
          setMessages((m) => [...m, msg.data]);
        }
      } catch {
        /* ignore */
      }
    };
    return () => {
      ws.close();
      wsRef.current = null;
      setStatus("idle");
    };
  }, [roomId, token]);

  const send = useCallback((content: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "message", content }));
    }
  }, []);

  const sendTyping = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "typing" }));
    }
  }, []);

  return { messages, status, send, sendTyping };
}
