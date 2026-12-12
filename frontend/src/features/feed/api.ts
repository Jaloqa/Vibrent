import { api, unwrap, type Schemas } from "../../shared/api/client";
import { invalidate, useQuery } from "../../shared/api/useQuery";

export async function swipeEvent(
  eventId: string,
  decision: Schemas["SwipeDecision"],
): Promise<Schemas["Swipe"]> {
  const swipe = await unwrap(
    api.POST("/events/{eventId}/swipe", { params: { path: { eventId } }, body: { decision } }),
  );
  if (decision !== "Dislike") invalidate("applications");
  if (decision === "SuperLike") invalidate("super-likes");
  return swipe;
}

export function useSuperLikes(userId: string | undefined) {
  return useQuery(userId ? `super-likes:${userId}` : null, () =>
    unwrap(api.GET("/users/me/super-likes")),
  );
}
