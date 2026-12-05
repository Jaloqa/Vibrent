import { StatusPill } from "../../components/ui";
import type { Schemas } from "../../shared/api/client";

export const EVENT_STATE: Record<Schemas["EventState"], { label: string; cls: string }> = {
  Active: { label: "Aktywne", cls: "bg-emerald-100 text-emerald-900" },
  Finished: { label: "Zakończone", cls: "bg-ink-100 text-ink-800" },
  Cancelled: { label: "Odwołane", cls: "bg-red-100 text-red-800" },
};

export function EventStatePill({ state }: { state: Schemas["EventState"] }) {
  return <StatusPill {...EVENT_STATE[state]} />;
}
