import { describe, expect, it } from "vitest";
import { placeName, UNKNOWN_PLACE } from "./geocode";

describe("placeName", () => {
  it("Should_UseCity_When_TheFixIsInACity", () => {
    expect(placeName({ city: "Kraków", locality: "Stare Miasto" })).toBe("Kraków");
  });

  it("Should_UseLocality_When_ThereIsNoCity", () => {
    expect(placeName({ city: "  ", locality: "Zabierzów" })).toBe("Zabierzów");
  });

  it("Should_FallBack_When_NothingIsNamed", () => {
    expect(placeName({})).toBe(UNKNOWN_PLACE);
  });
});
