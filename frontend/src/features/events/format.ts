function polishPlural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const lastTwo = n % 100;
  const last = n % 10;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}

export function freeSeatsLabel(free: number): string {
  if (free <= 0) return "Brak wolnych miejsc";
  return `${free} ${polishPlural(free, "wolne miejsce", "wolne miejsca", "wolnych miejsc")}`;
}

export function participantsLabel(accepted: number, capacity: number): string {
  return `${accepted} z ${capacity} uczestników`;
}

const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatStartsAt(iso: string): string {
  return dateFormat.format(new Date(iso));
}
