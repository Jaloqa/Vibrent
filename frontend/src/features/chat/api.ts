import { useCallback, useEffect, useState } from "react";
import { api, unwrap } from "../../shared/api/client";
import { realtime } from "../../shared/realtime/connection";
import { mergeMessages, type ChatMessage } from "./messages";

const PAGE_SIZE = 50;

function listMessages(eventId: string, cursor?: string) {
  return unwrap(
    api.GET("/events/{eventId}/messages", {
      params: { path: { eventId }, query: { cursor, limit: PAGE_SIZE } },
    }),
  );
}

export function sendChatMessage(eventId: string, text: string): Promise<ChatMessage> {
  return unwrap(
    api.POST("/events/{eventId}/messages", { params: { path: { eventId } }, body: { text } }),
  );
}

export interface EventChat {
  messages: ChatMessage[];
  loading: boolean;
  error?: unknown;
  live: boolean;
  hasOlder: boolean;
  loadOlder: () => Promise<void>;
  add: (message: ChatMessage) => void;
}

export function useEventChat(eventId: string, enabled: boolean): EventChat {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<unknown>();
  const [live, setLive] = useState(false);

  const add = useCallback(
    (message: ChatMessage) => {
      if (message.eventId === eventId) setMessages((current) => mergeMessages(current, [message]));
    },
    [eventId],
  );

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setMessages([]);
    setLoading(true);
    listMessages(eventId).then(
      (page) => {
        if (!active) return;
        setMessages((current) => mergeMessages(current, page.items));
        setCursor(page.nextCursor ?? null);
        setLoading(false);
      },
      (e: unknown) => {
        if (!active) return;
        setError(e);
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [eventId, enabled]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let cleanup = () => {};
    const join = async () => {
      const connection = await realtime();
      const joined = await connection.invoke<boolean>("JoinEventChat", eventId);
      if (active) setLive(joined);
      return connection;
    };
    join().then(
      (connection) => {
        if (!active) return;
        const refresh = () => {
          if (!active) return;
          setLive(false);
          void join()
            .then(() => listMessages(eventId))
            .then((page) => active && setMessages((current) => mergeMessages(current, page.items)))
            .catch(() => active && setLive(false));
        };
        connection.on("ChatMessageReceived", add);
        connection.onreconnected(refresh);
        connection.onreconnecting(() => active && setLive(false));
        cleanup = () => {
          connection.off("ChatMessageReceived", add);
          void connection.invoke("LeaveEventChat", eventId).catch(() => undefined);
        };
      },
      () => active && setLive(false),
    );
    return () => {
      active = false;
      cleanup();
    };
  }, [eventId, enabled, add]);

  const loadOlder = useCallback(async () => {
    if (!cursor) return;
    const page = await listMessages(eventId, cursor);
    setMessages((current) => mergeMessages(current, page.items));
    setCursor(page.nextCursor ?? null);
  }, [eventId, cursor]);

  return { messages, loading, error, live, hasOlder: cursor !== null, loadOlder, add };
}
