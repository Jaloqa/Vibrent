import { describe, expect, it } from "vitest";
import type { Schemas } from "../../shared/api/client";
import { deriveNotifications } from "./notifications";

const myApp = (
  id: string,
  status: Schemas["ApplicationStatus"],
  decidedAt: string | null = "2026-12-01T11:00:00Z",
): Schemas["MyApplication"] => ({
  id,
  status,
  createdAt: "2026-12-01T10:00:00Z",
  decidedAt,
  eventId: `e-${id}`,
  eventTitle: `Event ${id}`,
  eventStartsAt: "2026-12-10T18:00:00Z",
  eventAddress: "Kraków",
  eventStatus: "Active",
});

const myEvent = (id: string, pendingApplications: number): Schemas["MyEvent"] => ({
  id,
  title: `Mine ${id}`,
  categoryName: "Sport",
  startsAt: "2026-12-12T18:00:00Z",
  address: "Kraków",
  capacity: 5,
  acceptedCount: 0,
  freeSeats: 5,
  pendingApplications,
  status: "Active",
});

describe("deriveNotifications", () => {
  it("Should_NotifyAboutDecidedApplications", () => {
    const result = deriveNotifications({
      myApplications: [myApp("a", "Accepted"), myApp("r", "Rejected")],
      myEvents: [],
    });

    expect(result.map((n) => n.type).sort()).toEqual(["accepted", "rejected"]);
    expect(result.find((n) => n.type === "accepted")?.link).toBe("/app/meeting/e-a");
  });

  it("Should_SkipPendingAndWithdrawnApplications", () => {
    const result = deriveNotifications({
      myApplications: [myApp("p", "Pending", null), myApp("w", "Withdrawn")],
      myEvents: [],
    });

    expect(result).toEqual([]);
  });

  it("Should_NotifyOncePerEventWithPendingApplications", () => {
    const result = deriveNotifications({
      myApplications: [],
      myEvents: [myEvent("x", 3), myEvent("y", 0)],
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ type: "pending", link: "/app/organize/x" });
    expect(result[0].body).toContain("3");
  });

  it("Should_ChangeId_When_PendingCountChanges", () => {
    const before = deriveNotifications({ myApplications: [], myEvents: [myEvent("x", 1)] });
    const after = deriveNotifications({ myApplications: [], myEvents: [myEvent("x", 2)] });

    expect(before[0].id).not.toBe(after[0].id);
  });

  it("Should_SortNewestFirst", () => {
    const result = deriveNotifications({
      myApplications: [
        myApp("old", "Accepted", "2026-12-01T09:00:00Z"),
        myApp("new", "Rejected", "2026-12-02T09:00:00Z"),
      ],
      myEvents: [],
    });

    expect(result.map((n) => n.id)).toEqual([
      expect.stringContaining("new"),
      expect.stringContaining("old"),
    ]);
  });
});
