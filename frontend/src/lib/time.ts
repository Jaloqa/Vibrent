// Zegar symulacji: minuta 0 = moment uruchomienia prototypu.

export function activeFor(createdAt: number, now: number) {
  const d = Math.max(0, Math.round(now - createdAt));
  if (d < 1) return "Aktywne od teraz";
  return `Aktywne od ${d} min`;
}

export const age = (birthYear: number) => new Date().getFullYear() - birthYear;
