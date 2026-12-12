import { api, unwrap, type Schemas } from "../../shared/api/client";
import { invalidate, useQuery } from "../../shared/api/useQuery";

export function useAdminUsers(enabled: boolean, page: number, search: string, pageSize = 20) {
  const term = search.trim() || undefined;
  return useQuery(enabled ? `admin:users:${page}:${pageSize}:${term ?? ""}` : null, () =>
    unwrap(api.GET("/admin/users", { params: { query: { page, pageSize, search: term } } })),
  );
}

export function useAdminEvents(enabled: boolean, page: number, search: string, pageSize = 20) {
  const term = search.trim() || undefined;
  return useQuery(enabled ? `events:admin:${page}:${pageSize}:${term ?? ""}` : null, () =>
    unwrap(api.GET("/admin/events", { params: { query: { page, pageSize, search: term } } })),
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

export function useAdminReports(
  enabled: boolean,
  page: number,
  status: Schemas["ReportStatus"] | undefined,
  pageSize = 20,
) {
  return useQuery(enabled ? `admin:reports:${page}:${pageSize}:${status ?? "all"}` : null, () =>
    unwrap(api.GET("/admin/reports", { params: { query: { page, pageSize, status } } })),
  );
}

export async function closeReport(
  reportId: string,
  status: Schemas["CloseReportRequest"]["status"],
  resolution: string | null,
): Promise<void> {
  await unwrap(
    api.POST("/admin/reports/{reportId}/close", {
      params: { path: { reportId } },
      body: { status, resolution },
    }),
  );
  invalidate("admin:reports");
}
