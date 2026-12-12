import { describe, expect, it } from "vitest";
import { mergeMessages, startsNewGroup, type ChatMessage } from "./messages";

const message = (id: string, sentAt: string, senderId = "a"): ChatMessage => ({
  id,
  eventId: "e",
  senderId,
  senderName: senderId,
  senderAvatarUrl: null,
  text: id,
  sentAt,
});

describe("mergeMessages", () => {
  it("orders messages from oldest and drops duplicates", () => {
    const merged = mergeMessages(
      [message("2", "2026-12-12T10:05:00Z"), message("1", "2026-12-12T10:00:00Z")],
      [message("2", "2026-12-12T10:05:00Z"), message("3", "2026-12-12T10:10:00Z")],
    );

    expect(merged.map((m) => m.id)).toEqual(["1", "2", "3"]);
  });
});

describe("startsNewGroup", () => {
  it("groups consecutive messages of one sender within five minutes", () => {
    const messages = [
      message("1", "2026-12-12T10:00:00Z"),
      message("2", "2026-12-12T10:03:00Z"),
      message("3", "2026-12-12T10:20:00Z"),
      message("4", "2026-12-12T10:21:00Z", "b"),
    ];

    expect(messages.map((_, i) => startsNewGroup(messages, i))).toEqual([true, false, true, true]);
  });
});
