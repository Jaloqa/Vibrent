import { api, unwrap, type Schemas } from "../../shared/api/client";
import { invalidate, useQuery } from "../../shared/api/useQuery";

export function useEventRatees(eventId: string) {
  return useQuery(`ratings:event:${eventId}`, () =>
    unwrap(api.GET("/events/{eventId}/ratings/mine", { params: { path: { eventId } } })),
  );
}

export function useUserRatings(userId: string | undefined, pageSize = 5) {
  return useQuery(userId ? `ratings:user:${userId}:${pageSize}` : null, () =>
    unwrap(
      api.GET("/users/{userId}/ratings", {
        params: { path: { userId: userId! }, query: { page: 1, pageSize } },
      }),
    ),
  );
}

export async function rateAttendee(
  eventId: string,
  body: Schemas["RateAttendeeRequest"],
): Promise<Schemas["Rating"]> {
  const rating = await unwrap(
    api.POST("/events/{eventId}/ratings", { params: { path: { eventId } }, body }),
  );
  invalidate("ratings");
  invalidate(`user:${body.ratedUserId}`);
  return rating;
}
