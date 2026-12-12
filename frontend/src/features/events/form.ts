import { ApiError, type Schemas } from "../../shared/api/client";
import { fieldMessage, problemMessage } from "../../shared/api/problems";
import { toLatLng, toXY, type MapPoint } from "../location/coords";

export interface EventDraft {
  categoryId: string;
  title: string;
  description: string;
  date: string;
  time: string;
  capacity: number;
  address: string;
  position: MapPoint;
}

export type DraftErrors = Partial<Record<keyof EventDraft | "startsAt", string>>;

const pad = (n: number) => String(n).padStart(2, "0");

export const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function startsAtOf(draft: Pick<EventDraft, "date" | "time">): Date {
  const [y, m, d] = draft.date.split("-").map(Number);
  const [h, min] = draft.time.split(":").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, h ?? 0, min ?? 0);
}

export function toEventRequest(draft: EventDraft): Schemas["EventRequest"] {
  const projected = toLatLng(draft.position);
  return {
    categoryId: draft.categoryId,
    title: draft.title.trim(),
    description: draft.description.trim(),
    startsAt: startsAtOf(draft).toISOString(),
    address: draft.address.trim(),
    latitude: draft.position.lat ?? projected.lat,
    longitude: draft.position.lng ?? projected.lng,
    capacity: draft.capacity,
  };
}

export function fromEvent(event: Schemas["Event"]): EventDraft {
  const startsAt = new Date(event.startsAt);
  const position = toXY({ lat: event.latitude, lng: event.longitude });
  return {
    categoryId: event.categoryId,
    title: event.title,
    description: event.description,
    date: toDateInput(startsAt),
    time: toTimeInput(startsAt),
    capacity: event.capacity,
    address: event.address,
    position: { x: Math.round(position.x), y: Math.round(position.y) },
  };
}

const FIELD_OF_CODE: Record<string, string> = {
  "Event.CapacityBelowAccepted": "capacity",
  "Category.NotFound": "categoryId",
};

export function serverFieldError(error: unknown, field: string): string | undefined {
  const fromValidation = fieldMessage(error, field);
  if (fromValidation) return fromValidation;
  return error instanceof ApiError && error.code && FIELD_OF_CODE[error.code] === field
    ? problemMessage(error)
    : undefined;
}

export function defaultStart(now = new Date()): Date {
  const start = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  start.setMinutes(start.getMinutes() < 30 ? 30 : 60, 0, 0);
  return start;
}

export function validateDraft(draft: EventDraft, now = new Date()): DraftErrors {
  const errors: DraftErrors = {};
  if (!draft.categoryId) errors.categoryId = "Wybierz kategorię";
  const title = draft.title.trim();
  if (title.length < 5) errors.title = "Tytuł powinien mieć co najmniej 5 znaków";
  else if (title.length > 100) errors.title = "Tytuł może mieć maks. 100 znaków";
  const description = draft.description.trim();
  if (description.length < 10) errors.description = "Dodaj opis – co najmniej 10 znaków";
  else if (description.length > 2000) errors.description = "Opis może mieć maks. 2000 znaków";
  const startsAt = startsAtOf(draft);
  if (!draft.date || !draft.time || Number.isNaN(startsAt.getTime()))
    errors.startsAt = "Podaj datę i godzinę";
  else if (startsAt.getTime() <= now.getTime())
    errors.startsAt = "Data i godzina muszą być w przyszłości";
  if (!Number.isInteger(draft.capacity) || draft.capacity < 1 || draft.capacity > 1000)
    errors.capacity = "Limit miejsc musi wynosić od 1 do 1000";
  if (!draft.address.trim()) errors.address = "Wybierz miejsce";
  return errors;
}
