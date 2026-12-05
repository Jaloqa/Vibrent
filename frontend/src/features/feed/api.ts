import { api, unwrap, type Schemas } from "../../shared/api/client";
import { invalidate } from "../../shared/api/useQuery";

export async function swipeEvent(
  eventId: string,
  decision: Schemas["SwipeDecision"],
): Promise<Schemas["Swipe"]> {
  const swipe = await unwrap(
    api.POST("/events/{eventId}/swipe", { params: { path: { eventId } }, body: { decision } }),
  );
  if (decision === "Like") invalidate("applications");
  return swipe;
}
