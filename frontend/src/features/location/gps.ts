import type { UserLocation } from "../../data/types";
import { toXY } from "./coords";
import { reversePlace } from "./geocode";

export function hasGps(location: UserLocation | undefined): boolean {
  return location?.mode === "gps" && location.lat != null && location.lng != null;
}

export class LocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LocationError";
  }
}

function readGps(): Promise<GeolocationPosition> {
  if (!navigator.geolocation)
    return Promise.reject(new LocationError("Ta przeglądarka nie udostępnia lokalizacji."));
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) => {
        reject(
          new LocationError(
            error.code === error.PERMISSION_DENIED
              ? "Przeglądarka zablokowała lokalizację. Zezwól na nią w ustawieniach witryny i spróbuj ponownie."
              : "Nie udało się odczytać pozycji. Spróbuj ponownie.",
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 },
    );
  });
}

export async function currentLocation(): Promise<UserLocation> {
  const position = await readGps();
  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  const city = await reversePlace(lat, lng);
  const projected = toXY({ lat, lng });
  return {
    mode: "gps",
    city,
    district: "",
    x: Math.round(projected.x),
    y: Math.round(projected.y),
    lat,
    lng,
    updatedAt: Date.now(),
  };
}
