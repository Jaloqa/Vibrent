import type { Schemas } from "../../shared/api/client";

export type ChatMessage = Schemas["ChatMessage"];

export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(
    (a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id),
  );
}

export function startsNewGroup(messages: ChatMessage[], index: number): boolean {
  const previous = messages[index - 1];
  const message = messages[index];
  if (!previous || !message) return true;
  return (
    previous.senderId !== message.senderId ||
    Date.parse(message.sentAt) - Date.parse(previous.sentAt) > 5 * 60_000
  );
}
