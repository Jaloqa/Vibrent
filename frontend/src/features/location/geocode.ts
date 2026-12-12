export const UNKNOWN_PLACE = "Twoja okolica";

export interface ReverseGeocode {
  city?: string;
  locality?: string;
}

/** City when the fix is in one; otherwise the nearest village or hamlet. */
export function placeName(result: ReverseGeocode): string {
  const city = result.city?.trim();
  if (city) return city;
  const locality = result.locality?.trim();
  if (locality) return locality;
  return UNKNOWN_PLACE;
}

export async function reversePlace(
  lat: number,
  lng: number,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const url = new URL("https://api-bdc.io/data/reverse-geocode-client");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set("localityLanguage", "pl");
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return UNKNOWN_PLACE;
    return placeName((await response.json()) as ReverseGeocode);
  } catch {
    return UNKNOWN_PLACE;
  }
}
