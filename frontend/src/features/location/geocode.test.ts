import { describe, expect, it } from "vitest";
import { reversePlace, UNKNOWN_PLACE } from "./geocode";

describe("reversePlace", () => {
  it("Should_UseTheName_When_TheGeocoderKnowsThePlace", async () => {
    expect(await reversePlace(50.06, 19.94, async () => " Kraków ")).toBe("Kraków");
  });

  it("Should_FallBack_When_ThePlaceIsUnknown", async () => {
    expect(await reversePlace(0, 0, async () => null)).toBe(UNKNOWN_PLACE);
  });

  it("Should_FallBack_When_TheGeocoderFails", async () => {
    expect(
      await reversePlace(0, 0, async () => {
        throw new Error("offline");
      }),
    ).toBe(UNKNOWN_PLACE);
  });
});
