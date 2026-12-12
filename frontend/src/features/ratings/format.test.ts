import { describe, expect, it } from "vitest";
import { ratingNoun, ratingSummary } from "./format";

describe("ratingNoun", () => {
  it.each([
    [1, "ocena"],
    [2, "oceny"],
    [5, "ocen"],
    [12, "ocen"],
    [22, "oceny"],
    [25, "ocen"],
  ])("uses the right Polish form for %i", (count, noun) => {
    expect(ratingNoun(count)).toBe(noun);
  });
});

describe("ratingSummary", () => {
  it("says there are no ratings yet", () => {
    expect(ratingSummary(null, 0)).toBe("Brak ocen");
  });

  it("shows the average with one decimal", () => {
    expect(ratingSummary(4.5, 2)).toBe("4,5 / 5 · 2 oceny");
  });
});
