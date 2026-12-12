import { DEMO_MEETINGS, DEMO_USERS, VENUES } from "../../src/data/demo.ts";
import { toLatLng } from "../../src/features/location/coords.ts";

export const IMAGES_DIR = new URL("./images/", import.meta.url);

export const CATEGORY = {
  parties: "019a9c40-0000-7000-8000-000000000001",
  houseParties: "019a9c40-0000-7000-8000-000000000002",
  boardGames: "019a9c40-0000-7000-8000-000000000003",
  outings: "019a9c40-0000-7000-8000-000000000004",
  sport: "019a9c40-0000-7000-8000-000000000005",
};

const CATEGORY_OF_ACTIVITY: Record<string, string> = {
  pub: CATEGORY.parties,
  drink: CATEGORY.parties,
  impreza: CATEGORY.parties,
  znajomi: CATEGORY.houseParties,
  "wspolny-czas": CATEGORY.houseParties,
  rozmowa: CATEGORY.houseParties,
  gaming: CATEGORY.boardGames,
  bilard: CATEGORY.boardGames,
  kregle: CATEGORY.boardGames,
  silownia: CATEGORY.sport,
  bieganie: CATEGORY.sport,
  rower: CATEGORY.sport,
  "inna-aktywnosc": CATEGORY.sport,
};

export const unsplash = (photo: string, size: string) =>
  `https://images.unsplash.com/${photo}?auto=format&fm=jpg&fit=crop&${size}&q=72`;

export interface SeedUser {
  key: string;
  email: string;
  displayName: string;
  bio: string;
  photo: string;
  avatarFile: string;
  birthDate: string;
  showAge: boolean;
  styles: string[];
  interests: string[];
  hobbies: string[];
  favoriteCategoryIds: string[];
}

export const SEED_USERS: SeedUser[] = DEMO_USERS.map((u) => {
  const key = u.id.replace(/^u_/, "");
  return {
    key,
    email: `${key}@demo.vibrent.pl`,
    displayName: u.name,
    bio: u.bio,
    photo: u.photo,
    avatarFile: `user-${key}.jpg`,
    birthDate: `${u.birthYear}-0${(u.name.length % 9) + 1}-1${u.name.length % 9}`,
    showAge: u.showAge,
    styles: u.styles,
    interests: u.interests,
    hobbies: u.hobbies,
    favoriteCategoryIds: [
      ...new Set(u.favActivities.map((a) => CATEGORY_OF_ACTIVITY[a] ?? CATEGORY.outings)),
    ],
  };
});

export interface SeedEvent {
  key: string;
  organizer: string;
  photo: string;
  imageFile: string;
  request: {
    categoryId: string;
    title: string;
    description: string;
    startsAt: string;
    address: string;
    latitude: number;
    longitude: number;
    capacity: number;
  };
}

export function seedEvents(now = new Date()): SeedEvent[] {
  return DEMO_MEETINGS.map((m, index) => {
    const venue = m.customVenue ?? VENUES.find((v) => v.id === m.venueId) ?? VENUES[0];
    const startsAt = new Date(now);
    startsAt.setDate(startsAt.getDate() + 1 + (index % 5));
    startsAt.setHours(17 + (index % 4), index % 2 ? 30 : 0, 0, 0);
    const { lat, lng } = toLatLng(venue);
    const description = [m.description, m.extra].filter(Boolean).join(" ");
    return {
      key: m.id,
      organizer: m.organizerId.replace(/^u_/, ""),
      photo: venue.photo,
      imageFile: `event-${m.id}.jpg`,
      request: {
        categoryId: CATEGORY_OF_ACTIVITY[m.activity] ?? CATEGORY.outings,
        title: m.title,
        description,
        startsAt: startsAt.toISOString(),
        address: `${venue.name}, ${venue.address}`.slice(0, 200),
        latitude: lat,
        longitude: lng,
        capacity: 2 + (index % 7),
      },
    };
  });
}

export const LIKES: { user: string; event: string; accept?: boolean }[] = [
  { user: "ola", event: "m1" },
  { user: "bartek", event: "m1" },
  { user: "zosia", event: "m1" },
  { user: "marta", event: "m2", accept: true },
  { user: "ola", event: "m3" },
  { user: "kuba", event: "m10", accept: true },
];

export const ADMIN = { email: "admin@demo.vibrent.pl", displayName: "Administrator" };
