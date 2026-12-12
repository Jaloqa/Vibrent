export interface MapPoint {
  x: number;
  y: number;
  lat?: number;
  lng?: number;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export const MAP_ORIGIN: LatLng = { lat: 50.0617, lng: 19.9373 };

const METERS_PER_DEGREE_LAT = 111_320;
const METERS_PER_DEGREE_LNG = METERS_PER_DEGREE_LAT * Math.cos((MAP_ORIGIN.lat * Math.PI) / 180);

export function toLatLng(point: MapPoint): LatLng {
  return {
    lat: MAP_ORIGIN.lat - point.y / METERS_PER_DEGREE_LAT,
    lng: MAP_ORIGIN.lng + point.x / METERS_PER_DEGREE_LNG,
  };
}

export function toXY(position: LatLng): MapPoint {
  return {
    x: (position.lng - MAP_ORIGIN.lng) * METERS_PER_DEGREE_LNG,
    y: (MAP_ORIGIN.lat - position.lat) * METERS_PER_DEGREE_LAT,
  };
}

/** A point picked on the real map keeps its coordinates; catalog places are projected from the Kraków grid. */
export function plotLatLng(point: MapPoint): LatLng {
  if (point.lat != null && point.lng != null) return { lat: point.lat, lng: point.lng };
  return toLatLng(point);
}
