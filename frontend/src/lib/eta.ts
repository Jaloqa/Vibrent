import type { Meeting, TravelMode, User, Venue } from "../data/types";

export const ETA_CONFIG = {
  speedsKmh: { walk: 4.8, transit: 14, bike: 13 } as Record<TravelMode, number>,
  overheadMin: { walk: 0, transit: 6, bike: 2 } as Record<TravelMode, number>,
  /** Streets are rarely straight: typical ratio of road distance to distance as the crow flies in cities. */
  detourFactor: 1.3,
  marginPct: 0.2,
  marginMinMinutes: 2,
  /** Beyond this an estimate on foot, by bike or by city transit stops making sense. */
  maxDistanceM: 40_000,
};

export const TRAVEL_LABEL: Record<TravelMode, string> = {
  walk: "Pieszo",
  transit: "Komunikacja",
  bike: "Rower",
};

export interface Point {
  x: number;
  y: number;
  lat?: number;
  lng?: number;
}

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Distance as the crow flies: great-circle when both points have coordinates, planar otherwise. */
export function straightDistance(a: Point, b: Point): number {
  if (a.lat != null && a.lng != null && b.lat != null && b.lng != null) {
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h)));
  }
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
}

export type EtaResult =
  | {
      available: true;
      baseMin: number;
      safeMin: number;
      routeM: number;
      mode: TravelMode;
    }
  | { available: false; reason: string };

export function computeEta(user: User | undefined, venue: Venue, mode?: TravelMode): EtaResult {
  if (!user) return { available: false, reason: "Brak danych o uczestniku" };
  if (user.location.mode !== "gps")
    return { available: false, reason: "Brak bieżącej lokalizacji" };
  const straightM = straightDistance(user.location, venue);
  if (straightM > ETA_CONFIG.maxDistanceM)
    return { available: false, reason: "Spotkanie jest daleko od Ciebie" };
  const m = mode ?? user.travelMode;
  const routeM = straightM * ETA_CONFIG.detourFactor;
  const baseMin = Math.max(
    1,
    Math.round((routeM / 1000 / ETA_CONFIG.speedsKmh[m]) * 60 + ETA_CONFIG.overheadMin[m]),
  );
  const margin = Math.max(ETA_CONFIG.marginMinMinutes, Math.round(baseMin * ETA_CONFIG.marginPct));
  return {
    available: true,
    baseMin,
    safeMin: baseMin + margin,
    routeM: Math.round(routeM),
    mode: m,
  };
}

export function fmtDistance(m: number) {
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}
