import { CalendarClock, MapPin, Users } from "lucide-react";
import { cx } from "../../components/ui";
import { mediaUrl } from "../../shared/api/media";
import { categoryStyle } from "../categories/categories";
import { formatStartsAt, freeSeatsLabel } from "./format";

export interface EventCardData {
  title: string;
  description: string;
  categoryId?: string;
  categoryName: string;
  organizerName: string;
  startsAt: string;
  address: string;
  freeSeats: number;
  capacity: number;
  imageUrl?: string | null;
  distanceKm?: number | null;
}

export function eventPhoto(card: Pick<EventCardData, "imageUrl" | "categoryId" | "categoryName">) {
  return mediaUrl(card.imageUrl) ?? categoryStyle(card.categoryId, card.categoryName).photo;
}

export function CategoryBadge({
  categoryId,
  categoryName,
  onDark,
  className,
}: {
  categoryId?: string;
  categoryName: string;
  onDark?: boolean;
  className?: string;
}) {
  const style = categoryStyle(categoryId, categoryName);
  const Icon = style.icon;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.8125rem] font-bold",
        onDark ? "bg-white/95 text-ink-950" : cx(style.tint, style.text),
        className,
      )}
    >
      <Icon
        className="size-3.5"
        strokeWidth={2.5}
        style={onDark ? { color: style.solid } : undefined}
      />
      {categoryName}
    </span>
  );
}

export function EventCardFace({ card, photo }: { card: EventCardData; photo?: string }) {
  return (
    <div className="relative size-full overflow-hidden rounded-[1.875rem] bg-ink-900 text-white shadow-card select-none">
      <img
        src={photo || eventPhoto(card)}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-ink-950/50 via-transparent to-ink-950" />
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-ink-950 via-ink-950/80 to-transparent" />
      <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide text-white">
          <Users className="size-3.5" aria-hidden /> {freeSeatsLabel(card.freeSeats)}
        </span>
        <CategoryBadge categoryId={card.categoryId} categoryName={card.categoryName} onDark />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5">
        <p className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-white/85">
          <CalendarClock className="size-4 shrink-0" aria-hidden /> {formatStartsAt(card.startsAt)}
        </p>
        <h3 className="text-[1.75rem] font-extrabold leading-[1.05] text-balance">{card.title}</h3>
        <p className="flex items-center gap-1.5 text-[0.9375rem] font-semibold">
          <MapPin className="size-4 shrink-0 text-brand-300" aria-hidden />
          <span className="truncate">{card.address}</span>
          {card.distanceKm != null && (
            <span className="shrink-0 text-white/75">· {card.distanceKm.toFixed(1)} km</span>
          )}
        </p>
        <p className="line-clamp-2 text-[0.9375rem] leading-snug text-white/85">
          {card.description}
        </p>
        <div className="flex items-center gap-3 border-t border-white/15 pt-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-white/15 font-extrabold ring-2 ring-white/60">
            {card.organizerName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9375rem] font-bold">{card.organizerName}</p>
            <p className="truncate text-xs text-white/75">
              Organizator · {card.capacity} miejsc łącznie
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
