import { api, unwrap, type Schemas } from "../../shared/api/client";

export const UNKNOWN_PLACE = "Twoja okolica";

export type GeocodedPlace = Schemas["GeocodedPlace"];

type NameLookup = (lat: number, lng: number) => Promise<string | null | undefined>;

const lookupName: NameLookup = async (lat, lng) =>
  (await unwrap(api.GET("/geocoding/reverse", { params: { query: { lat, lng } } }))).name;

/** Town or village at the point, or a neutral label when the geocoder does not know it. */
export async function reversePlace(
  lat: number,
  lng: number,
  lookup: NameLookup = lookupName,
): Promise<string> {
  try {
    return (await lookup(lat, lng))?.trim() || UNKNOWN_PLACE;
  } catch {
    return UNKNOWN_PLACE;
  }
}

export async function searchPlaces(
  query: string,
  near?: { lat?: number; lng?: number } | null,
): Promise<GeocodedPlace[]> {
  const lat = near?.lat;
  const lng = near?.lng;
  const result = await unwrap(
    api.GET("/geocoding/search", {
      params: { query: lat != null && lng != null ? { q: query, lat, lng } : { q: query } },
    }),
  );
  return result.items;
}
