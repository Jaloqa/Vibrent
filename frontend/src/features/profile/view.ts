import type { Schemas } from "../../shared/api/client";
import { mediaUrl } from "../../shared/api/media";

export interface ProfileView {
  id: string;
  name: string;
  photo: string;
  bio: string;
  city: string | null;
  age: number | null;
  styles: string[];
  interests: string[];
  hobbies: string[];
  favoriteCategoryIds: string[];
}

export const MAX_STYLES = 5;
export const MAX_INTERESTS = 8;
export const MAX_HOBBIES = 6;
export const MAX_FAVORITE_CATEGORIES = 5;
export const MIN_AGE = 18;

export function ageFrom(birthDate: string, today: Date = new Date()): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return Number.NaN;
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) age--;
  return age;
}

export function ownProfileView(profile: Schemas["Profile"], today: Date = new Date()): ProfileView {
  return {
    id: profile.id,
    name: profile.displayName,
    photo: mediaUrl(profile.avatarUrl) ?? "",
    bio: profile.bio ?? "",
    city: profile.city ?? null,
    age: profile.birthDate ? ageFrom(profile.birthDate, today) : null,
    styles: profile.styles,
    interests: profile.interests,
    hobbies: profile.hobbies,
    favoriteCategoryIds: profile.favoriteCategoryIds,
  };
}

export function userProfileView(profile: Schemas["UserProfile"]): ProfileView {
  return {
    id: profile.id,
    name: profile.displayName,
    photo: mediaUrl(profile.avatarUrl) ?? "",
    bio: profile.bio ?? "",
    city: profile.city ?? null,
    age: profile.age ?? null,
    styles: profile.styles,
    interests: profile.interests,
    hobbies: profile.hobbies,
    favoriteCategoryIds: profile.favoriteCategoryIds,
  };
}

export function commonInterests(mine: readonly string[], theirs: readonly string[]): string[] {
  const own = new Set(mine.map((interest) => interest.toLocaleLowerCase("pl")));
  return theirs.filter((interest) => own.has(interest.toLocaleLowerCase("pl")));
}

export function parseHobbies(text: string): string[] {
  const seen = new Set<string>();
  const hobbies: string[] = [];
  for (const raw of text.split(",")) {
    const hobby = raw.trim().slice(0, 40);
    const key = hobby.toLocaleLowerCase("pl");
    if (!hobby || seen.has(key)) continue;
    seen.add(key);
    hobbies.push(hobby);
  }
  return hobbies.slice(0, MAX_HOBBIES);
}
