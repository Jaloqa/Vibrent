import { api, unwrap } from "../../shared/api/client";
import { invalidate, useQuery } from "../../shared/api/useQuery";

export function useAdminUsers(page: number, pageSize = 20) {
  return useQuery(`admin:users:${page}:${pageSize}`, () =>
    unwrap(api.GET("/admin/users", { params: { query: { page, pageSize } } })),
  );
}

export async function blockUser(userId: string): Promise<void> {
  await unwrap(api.POST("/admin/users/{userId}/block", { params: { path: { userId } } }));
  invalidate("admin:users");
}

export async function unblockUser(userId: string): Promise<void> {
  await unwrap(api.POST("/admin/users/{userId}/unblock", { params: { path: { userId } } }));
  invalidate("admin:users");
}

export async function cancelEventAsAdmin(eventId: string): Promise<void> {
  await unwrap(api.POST("/admin/events/{eventId}/cancel", { params: { path: { eventId } } }));
  invalidate("events");
  invalidate("applications");
}
