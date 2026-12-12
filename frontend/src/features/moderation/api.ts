import { api, unwrap, type Schemas } from "../../shared/api/client";

export type ReportTarget = { userId: string } | { eventId: string };

export function createReport(
  target: ReportTarget,
  reason: Schemas["ReportReason"],
  details: string | null,
): Promise<Schemas["CreatedReport"]> {
  return unwrap(
    api.POST("/reports", {
      body: {
        targetUserId: "userId" in target ? target.userId : null,
        targetEventId: "eventId" in target ? target.eventId : null,
        reason,
        details,
      },
    }),
  );
}

export function blockUser(userId: string): Promise<void> {
  return unwrap(api.PUT("/users/me/blocks/{userId}", { params: { path: { userId } } }));
}

export function unblockUser(userId: string): Promise<void> {
  return unwrap(api.DELETE("/users/me/blocks/{userId}", { params: { path: { userId } } }));
}

export function listBlocks(page = 1): Promise<Schemas["BlockedUserPage"]> {
  return unwrap(api.GET("/users/me/blocks", { params: { query: { page, pageSize: 50 } } }));
}
