import { api, unwrap, type Schemas } from "../../shared/api/client";
import { imageChange, imageForm, multipart, sourceToBlob } from "../../shared/api/images";
import { invalidate, useQuery } from "../../shared/api/useQuery";

const path = (eventId: string) => ({ params: { path: { eventId } } });

export function getEvent(eventId: string): Promise<Schemas["Event"]> {
  return unwrap(api.GET("/events/{eventId}", path(eventId)));
}

export function useEvent(eventId: string | null) {
  return useQuery(eventId ? `events:${eventId}` : null, () => getEvent(eventId!));
}

export function useMyEvents(page = 1, pageSize = 50) {
  return useQuery(`events:mine:${page}:${pageSize}`, () =>
    unwrap(api.GET("/events/mine", { params: { query: { page, pageSize } } })),
  );
}

function changed<T>(result: T): T {
  invalidate("events");
  invalidate("applications");
  return result;
}

export async function createEvent(body: Schemas["EventRequest"]): Promise<Schemas["Event"]> {
  return changed(await unwrap(api.POST("/events", { body })));
}

export async function updateEvent(
  eventId: string,
  body: Schemas["EventRequest"],
): Promise<Schemas["Event"]> {
  return changed(await unwrap(api.PUT("/events/{eventId}", { ...path(eventId), body })));
}

export async function cancelEvent(eventId: string): Promise<void> {
  return changed(await unwrap(api.POST("/events/{eventId}/cancel", path(eventId))));
}

export async function deleteEvent(eventId: string): Promise<void> {
  return changed(await unwrap(api.DELETE("/events/{eventId}", path(eventId))));
}

export async function uploadEventImage(eventId: string, file: Blob): Promise<Schemas["Event"]> {
  return changed(
    await unwrap(
      api.PUT("/events/{eventId}/image", {
        ...path(eventId),
        body: imageForm(file) as unknown as { file: string },
        ...multipart,
      }),
    ),
  );
}

export async function removeEventImage(eventId: string): Promise<void> {
  return changed(await unwrap(api.DELETE("/events/{eventId}/image", path(eventId))));
}

export async function saveEventImage(eventId: string, selected: string, current: string) {
  const change = imageChange(selected, current);
  if (change === "upload") await uploadEventImage(eventId, await sourceToBlob(selected));
  if (change === "remove") await removeEventImage(eventId);
}
