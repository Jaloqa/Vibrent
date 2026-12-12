import { describe, expect, it } from "vitest";
import { MAP_ORIGIN, plotLatLng, toLatLng, toXY } from "./coords";

describe("coords", () => {
  it("Should_ReturnOrigin_When_PointIsMapCenter", () => {
    expect(toLatLng({ x: 0, y: 0 })).toEqual(MAP_ORIGIN);
  });

  it("Should_MoveEast_When_XIncreases", () => {
    const { lat, lng } = toLatLng({ x: 1000, y: 0 });

    expect(lat).toBeCloseTo(MAP_ORIGIN.lat, 6);
    expect(lng - MAP_ORIGIN.lng).toBeCloseTo(0.014, 3);
  });

  it("Should_MoveNorth_When_YDecreases", () => {
    expect(toLatLng({ x: 0, y: -1000 }).lat - MAP_ORIGIN.lat).toBeCloseTo(0.009, 3);
  });

  it("Should_KeepExplicitCoordinates_When_PointWasPickedOnTheMap", () => {
    expect(plotLatLng({ x: 0, y: 0, lat: 52.23, lng: 21.01 })).toEqual({ lat: 52.23, lng: 21.01 });
  });

  it("Should_RoundTrip_When_ConvertedBackAndForth", () => {
    const back = toXY(toLatLng({ x: 120, y: -280 }));

    expect(back.x).toBeCloseTo(120, 0);
    expect(back.y).toBeCloseTo(-280, 0);
  });
});
