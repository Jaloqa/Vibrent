export type CategoryId = "jedzenie" | "aktywnosc" | "rozrywka" | "ludzie" | "zainteresowania";

export type VenueType =
  | "kawiarnia"
  | "pub"
  | "restauracja"
  | "bar"
  | "fastfood"
  | "silownia"
  | "park"
  | "bulwar"
  | "blonia"
  | "kino"
  | "bilard"
  | "kregle"
  | "gaming"
  | "klub"
  | "ksiegarnia"
  | "muzyka"
  | "sztuka"
  | "rower"
  | "punkt";

export type ActivityId =
  | "kawa"
  | "pub"
  | "restauracja"
  | "drink"
  | "fastfood"
  | "silownia"
  | "bieganie"
  | "spacer"
  | "rower"
  | "inna-aktywnosc"
  | "kino"
  | "bilard"
  | "kregle"
  | "gaming"
  | "impreza"
  | "rozmowa"
  | "znajomi"
  | "miasto"
  | "wspolny-czas"
  | "fotografia"
  | "muzyka"
  | "ksiazki"
  | "sztuka"
  | "hobby";

export type TravelMode = "walk" | "transit" | "bike";

export interface UserLocation {
  /** gps = odczyt z przeglądarki; manual = brak zgody albo jeszcze nieudostępniona pozycja. */
  mode: "gps" | "manual";
  /** Najbliższe miasto albo miejscowość. Dzielnica nie jest pokazywana. */
  city: string;
  district: string;
  x: number;
  y: number;
  lat?: number;
  lng?: number;
  /** kiedy pozycja została ostatnio pobrana (ms) */
  updatedAt?: number;
}

export interface User {
  id: string;
  name: string;
  birthYear: number;
  showAge: boolean;
  photo: string;
  bio: string;
  styles: string[];
  interests: string[];
  hobbies: string[];
  favActivities: ActivityId[];
  location: UserLocation;
  travelMode: TravelMode;
  email?: string;
}

export interface Venue {
  id: string;
  name: string;
  typeLabel: string;
  types: VenueType[];
  address: string;
  city: string;
  x: number;
  y: number;
  lat?: number;
  lng?: number;
  photo: string;
  description: string;
  promoted?: boolean;
}
