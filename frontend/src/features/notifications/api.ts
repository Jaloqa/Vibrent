import { useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import { api, unwrap } from "../../shared/api/client";
import { invalidate, useQuery } from "../../shared/api/useQuery";
import { realtime } from "../../shared/realtime/connection";

const PAGE_SIZE = 50;

export function useNotificationList() {
  const { profile } = useAuth();
  return useQuery(profile ? `notifications:list:${profile.id}` : null, () =>
    unwrap(api.GET("/notifications", { params: { query: { page: 1, pageSize: PAGE_SIZE } } })),
  );
}

export function useUnreadCount(): number {
  const { profile } = useAuth();
  const { data } = useQuery(profile ? `notifications:unread:${profile.id}` : null, () =>
    unwrap(api.GET("/notifications/unread-count")),
  );
  return data?.count ?? 0;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await unwrap(
    api.POST("/notifications/{notificationId}/read", { params: { path: { notificationId } } }),
  );
  invalidate("notifications");
}

export async function markAllNotificationsRead(): Promise<void> {
  await unwrap(api.POST("/notifications/read-all"));
  invalidate("notifications");
}

export function useLiveNotifications(): void {
  const { profile } = useAuth();
  const userId = profile?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    let cleanup = () => {};
    const changed = () => {
      invalidate("notifications");
      invalidate("applications");
      invalidate("events");
    };
    realtime().then(
      (connection) => {
        if (!active) return;
        connection.on("NotificationsChanged", changed);
        connection.onreconnected(() => active && changed());
        cleanup = () => connection.off("NotificationsChanged", changed);
      },
      () => undefined,
    );
    return () => {
      active = false;
      cleanup();
    };
  }, [userId]);
}
