import { describe, expect, it } from "vitest";
import type { Schemas } from "../../shared/api/client";
import { toLatLng } from "../location/coords";
import { ApiError } from "../../shared/api/client";
import {
  fromEvent,
  serverFieldError,
  toEventRequest,
  validateDraft,
  type EventDraft,
} from "./form";

const draft: EventDraft = {
  categoryId: "019a9c40-0000-7000-8000-000000000005",
  title: "  Bieganie po Błoniach  ",
  description: " Spokojne 5 km. ",
  date: "2026-12-24",
  time: "18:30",
  capacity: 6,
  address: "Błonia, Kraków",
  position: { x: -1400, y: 300 },
};

describe("toEventRequest", () => {
  it("Should_BuildIsoStartsAt_From_LocalDateAndTime", () => {
    expect(toEventRequest(draft).startsAt).toBe(new Date(2026, 11, 24, 18, 30).toISOString());
  });

  it("Should_ConvertPosition_To_LatLng", () => {
    const request = toEventRequest(draft);
    const expected = toLatLng(draft.position);

    expect(request.latitude).toBeCloseTo(expected.lat, 6);
    expect(request.longitude).toBeCloseTo(expected.lng, 6);
  });

  it("Should_TrimTexts", () => {
    const request = toEventRequest(draft);

    expect(request.title).toBe("Bieganie po Błoniach");
    expect(request.description).toBe("Spokojne 5 km.");
  });
});

describe("fromEvent", () => {
  it("Should_RoundTrip_With_ToEventRequest", () => {
    const request = toEventRequest(draft);
    const event = { ...request, id: "e1" } as unknown as Schemas["Event"];

    expect(fromEvent(event)).toEqual({
      ...draft,
      title: "Bieganie po Błoniach",
      description: "Spokojne 5 km.",
    });
  });
});

describe("serverFieldError", () => {
  it("Should_PinCapacityBelowAccepted_To_CapacityField", () => {
    const error = new ApiError({
      kind: "problem",
      status: 409,
      code: "Event.CapacityBelowAccepted",
    });

    expect(serverFieldError(error, "capacity")).toContain("Limit miejsc nie może być mniejszy");
    expect(serverFieldError(error, "title")).toBeUndefined();
  });

  it("Should_UseFieldErrors_When_ValidationFailed", () => {
    const error = new ApiError({
      kind: "problem",
      status: 400,
      fieldErrors: { StartsAt: ["past"] },
    });

    expect(serverFieldError(error, "startsAt")).toBe("Data i godzina muszą być w przyszłości.");
  });
});

describe("validateDraft", () => {
  const now = new Date(2026, 11, 1, 12, 0);

  it("Should_AcceptValidDraft", () => {
    expect(validateDraft(draft, now)).toEqual({});
  });

  it("Should_RejectPastStart", () => {
    expect(validateDraft({ ...draft, date: "2026-11-30" }, now).startsAt).toBeDefined();
  });

  it("Should_RejectCapacityOutOfRange", () => {
    expect(validateDraft({ ...draft, capacity: 0 }, now).capacity).toBeDefined();
    expect(validateDraft({ ...draft, capacity: 1001 }, now).capacity).toBeDefined();
  });

  it("Should_RejectShortTitleAndDescription", () => {
    const errors = validateDraft({ ...draft, title: "abc", description: "krótko" }, now);

    expect(errors.title).toBeDefined();
    expect(errors.description).toBeDefined();
  });
});
