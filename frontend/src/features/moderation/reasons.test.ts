import { describe, expect, it } from "vitest";
import { REASON_LABELS, reasonsFor } from "./reasons";

describe("reasonsFor", () => {
  it("offers profile reasons for users", () => {
    expect(reasonsFor({ userId: "u" })).toContain("FakeProfile");
  });

  it("does not offer profile reasons for events", () => {
    expect(reasonsFor({ eventId: "e" })).not.toContain("FakeProfile");
  });

  it("has a label for every reason", () => {
    for (const reason of [...reasonsFor({ userId: "u" }), ...reasonsFor({ eventId: "e" })])
      expect(REASON_LABELS[reason]).toBeTruthy();
  });
});
