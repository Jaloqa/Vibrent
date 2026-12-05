import { describe, expect, it } from "vitest";
import { freeSeatsLabel, participantsLabel } from "./format";

describe("freeSeatsLabel", () => {
  it("Should_UsePolishPlurals", () => {
    expect(freeSeatsLabel(0)).toBe("Brak wolnych miejsc");
    expect(freeSeatsLabel(1)).toBe("1 wolne miejsce");
    expect(freeSeatsLabel(3)).toBe("3 wolne miejsca");
    expect(freeSeatsLabel(5)).toBe("5 wolnych miejsc");
    expect(freeSeatsLabel(12)).toBe("12 wolnych miejsc");
    expect(freeSeatsLabel(22)).toBe("22 wolne miejsca");
  });
});

describe("participantsLabel", () => {
  it("Should_ShowAcceptedOfCapacity", () => {
    expect(participantsLabel(2, 8)).toBe("2 z 8 uczestników");
  });
});
