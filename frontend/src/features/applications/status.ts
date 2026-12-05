import type { Schemas } from "../../shared/api/client";

export const APPLICATION_STATUS: Record<
  Schemas["ApplicationStatus"],
  { label: string; cls: string }
> = {
  Pending: { label: "Oczekuje na akceptację", cls: "bg-amber-100 text-amber-900" },
  Accepted: { label: "Zaakceptowane", cls: "bg-emerald-100 text-emerald-900" },
  Rejected: { label: "Odrzucone", cls: "bg-red-100 text-red-800" },
  Withdrawn: { label: "Wycofane", cls: "bg-ink-100 text-ink-800" },
};
