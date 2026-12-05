import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useMyEvents } from "../events/api";
import { useMyApplications } from "./api";
import { deriveNotifications } from "./notifications";

const REFRESH_MS = 30_000;
const listeners = new Set<() => void>();
const snapshots = new Map<string, string[]>();

const storageKey = (userId: string) => `vibrent.notifications.read.${userId}`;

function readIds(userId: string): string[] {
  const cached = snapshots.get(userId);
  if (cached) return cached;
  let ids: string[] = [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "[]");
    if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === "string");
  } catch {
    ids = [];
  }
  snapshots.set(userId, ids);
  return ids;
}

function writeIds(userId: string, ids: string[]) {
  snapshots.set(userId, ids);
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(ids));
  } catch {
    return;
  } finally {
    listeners.forEach((l) => l());
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useNotifications() {
  const { profile } = useAuth();
  const userId = profile?.id ?? "";
  const applications = useMyApplications();
  const events = useMyEvents();
  const read = useSyncExternalStore(subscribe, () => readIds(userId));

  useEffect(() => {
    const timer = setInterval(() => {
      applications.reload();
      events.reload();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [applications.reload, events.reload]);

  const items = useMemo(
    () =>
      deriveNotifications({
        myApplications: applications.data?.items ?? [],
        myEvents: events.data?.items ?? [],
      }),
    [applications.data, events.data],
  );

  const markRead = useCallback(
    (id: string) => {
      if (!read.includes(id)) writeIds(userId, [...read, id]);
    },
    [read, userId],
  );
  const markAllRead = useCallback(
    () => writeIds(userId, [...new Set([...read, ...items.map((n) => n.id)])]),
    [read, items, userId],
  );

  return {
    items: items.map((n) => ({ ...n, read: read.includes(n.id) })),
    unread: items.filter((n) => !read.includes(n.id)).length,
    loading: applications.loading || events.loading,
    error: applications.error ?? events.error,
    markRead,
    markAllRead,
  };
}
