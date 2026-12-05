import { describe, expect, it } from "vitest";
import { demoEnabled } from "./flags";

describe("demoEnabled", () => {
  it("Should_Enable_InDevelopment", () => {
    expect(demoEnabled({ DEV: true })).toBe(true);
  });

  it("Should_Enable_When_BuildFlagSet", () => {
    expect(demoEnabled({ DEV: false, VITE_DEMO: "true" })).toBe(true);
  });

  it("Should_Disable_InProductionBuildWithoutFlag", () => {
    expect(demoEnabled({ DEV: false })).toBe(false);
    expect(demoEnabled({ DEV: false, VITE_DEMO: "false" })).toBe(false);
  });
});
