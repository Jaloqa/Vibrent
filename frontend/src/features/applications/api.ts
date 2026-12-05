import { api, unwrap, type Schemas } from "../../shared/api/client";
import { invalidate, useQuery } from "../../shared/api/useQuery";

export function useMyApplications(status?: Schemas["ApplicationStatus"], pageSize = 100) {
  return useQuery(`applications:mine:${status ?? "all"}:${pageSize}`, () =>
    unwrap(api.GET("/applications/mine", { params: { query: { status, page: 1, pageSize } } })),
  );
}

export function useAcceptedApplications(userId: string | null) {
  return useQuery(userId ? `applications:mine:accepted:${userId}` : null, () =>
    unwrap(
      api.GET("/applications/mine", {
        params: { query: { status: "Accepted", page: 1, pageSize: 100 } },
      }),
    ),
  );
}

export function useEventApplications(
  eventId: string,
  status?: Schemas["ApplicationStatus"],
  pageSize = 100,
) {
  return useQuery(`applications:event:${eventId}:${status ?? "all"}:${pageSize}`, () =>
    unwrap(
      api.GET("/events/{eventId}/applications", {
        params: { path: { eventId }, query: { status, page: 1, pageSize } },
      }),
    ),
  );
}

function changed<T>(result: T): T {
  invalidate("applications");
  invalidate("events");
  return result;
}

export async function decideApplication(
  applicationId: string,
  status: "Accepted" | "Rejected",
): Promise<Schemas["ApplicationDecision"]> {
  return changed(
    await unwrap(
      api.PATCH("/applications/{applicationId}", {
        params: { path: { applicationId } },
        body: { status },
      }),
    ),
  );
}

export async function withdrawApplication(applicationId: string): Promise<void> {
  changed(
    await unwrap(
      api.PATCH("/applications/{applicationId}/withdraw", { params: { path: { applicationId } } }),
    ),
  );
}
