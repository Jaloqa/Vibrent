import { describe, expect, it } from "vitest";
import type { Schemas } from "../../shared/api/client";
import { unseenAcceptances } from "./match";

const app = (id: string, status: Schemas["ApplicationStatus"]): Schemas["MyApplication"] => ({
  id,
  status,
  createdAt: "2026-12-01T10:00:00Z",
  decidedAt: status === "Pending" ? null : "2026-12-01T11:00:00Z",
  isSuperLike: false,
  eventId: `e-${id}`,
  eventTitle: `Event ${id}`,
  eventStartsAt: "2026-12-10T18:00:00Z",
  eventAddress: "Kraków",
  eventStatus: "Active",
});

describe("unseenAcceptances", () => {
  it("Should_ReturnAcceptedNotSeen", () => {
    const result = unseenAcceptances([app("a", "Accepted"), app("b", "Accepted")], ["a"]);

    expect(result.map((a) => a.id)).toEqual(["b"]);
  });

  it("Should_IgnoreOtherStatuses", () => {
    const result = unseenAcceptances(
      [app("p", "Pending"), app("r", "Rejected"), app("w", "Withdrawn")],
      [],
    );

    expect(result).toEqual([]);
  });

  it("Should_IgnoreCancelledEvents", () => {
    const cancelled = { ...app("c", "Accepted"), eventStatus: "Cancelled" as const };

    expect(unseenAcceptances([cancelled], [])).toEqual([]);
  });
});
