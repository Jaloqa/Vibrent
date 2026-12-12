import { describe, expect, it } from "vitest";
import { straightDistance } from "./eta";

describe("straightDistance", () => {
  it("Should_UseGreatCircleDistance_When_PointsHaveCoordinates", () => {
    const rynek = { x: 0, y: 0, lat: 50.0617, lng: 19.9373 };
    const wawel = { x: 0, y: 0, lat: 50.0541, lng: 19.9354 };
    expect(straightDistance(rynek, wawel)).toBeGreaterThan(820);
    expect(straightDistance(rynek, wawel)).toBeLessThan(880);
  });

  it("Should_MeasureFarAwayCitiesCorrectly", () => {
    const krakow = { x: 0, y: 0, lat: 50.0617, lng: 19.9373 };
    const gdansk = { x: 0, y: 0, lat: 54.352, lng: 18.6466 };
    expect(Math.round(straightDistance(krakow, gdansk) / 1000)).toBe(485);
  });

  it("Should_FallBackToPlanarDistance_When_CoordinatesAreMissing", () => {
    expect(straightDistance({ x: 0, y: 0 }, { x: 300, y: 400 })).toBe(500);
  });
});
