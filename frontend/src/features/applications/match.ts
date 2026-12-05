import type { Schemas } from "../../shared/api/client";

type MyApplication = Schemas["MyApplication"];

export function unseenAcceptances(applications: MyApplication[], seen: string[]): MyApplication[] {
  return applications.filter(
    (a) => a.status === "Accepted" && a.eventStatus !== "Cancelled" && !seen.includes(a.id),
  );
}

const key = (userId: string) => `vibrent.matches.${userId}`;

export function readSeenMatches(userId: string): string[] {
  try {
    const raw = localStorage.getItem(key(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function markMatchSeen(userId: string, applicationId: string): void {
  try {
    const seen = new Set(readSeenMatches(userId));
    seen.add(applicationId);
    localStorage.setItem(key(userId), JSON.stringify([...seen]));
  } catch {
    return;
  }
}
