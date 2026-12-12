export function ratingSummary(average: number | null | undefined, count: number): string {
  if (!count || average == null) return "Brak ocen";
  const value = average.toLocaleString("pl-PL", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${value} / 5 · ${count} ${ratingNoun(count)}`;
}

export function ratingNoun(count: number): string {
  if (count === 1) return "ocena";
  const tens = count % 100;
  const units = count % 10;
  if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return "oceny";
  return "ocen";
}

export const BLOCKED_REASONS: Record<string, string> = {
  "Rating.EventNotFinished": "Ocenić można dopiero po rozpoczęciu wydarzenia.",
  "Rating.EventCancelled": "Odwołanego wydarzenia nie można ocenić.",
  "Rating.WindowClosed": "Czas na wystawienie ocen minął (14 dni od wydarzenia).",
};
