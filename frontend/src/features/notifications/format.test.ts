import { describe, expect, it } from "vitest";
import { notificationView, type Notification } from "./format";

const base: Notification = {
  id: "n1",
  type: "ApplicationReceived",
  eventId: "e1",
  eventTitle: "Planszówki",
  eventStartsAt: "2026-12-12T18:30:00Z",
  actorId: "u1",
  actorName: "Kuba",
  actorAvatarUrl: null,
  createdAt: "2026-12-12T10:00:00Z",
  readAt: null,
};

describe("notificationView", () => {
  it("sends the organizer to the applications of their event", () => {
    const view = notificationView(base);

    expect(view.title).toBe("Nowe zgłoszenie");
    expect(view.body).toBe("Kuba chce dołączyć do „Planszówki”.");
    expect(view.link).toBe("/app/organize/e1");
  });

  it("sends the participant to the event when accepted", () => {
    const view = notificationView({ ...base, type: "ApplicationAccepted" });

    expect(view.link).toBe("/app/meeting/e1");
    expect(view.tone).toBe("success");
  });

  it("names the start time in reminders", () => {
    const view = notificationView({
      ...base,
      type: "EventReminder",
      actorId: null,
      actorName: null,
    });

    expect(view.body).toContain("„Planszówki” zaczyna się");
  });
});
