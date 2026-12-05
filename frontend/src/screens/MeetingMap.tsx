import { Bike, Footprints, MapPinOff, TramFront } from "lucide-react";
import { MapView } from "../components/MapView";
import { TopBar } from "../components/Shell";
import { Chip, DemoBadge, EmptyState, Notice, Skeleton } from "../components/ui";
import type { TravelMode } from "../data/types";
import { categoryActivity } from "../features/categories/categories";
import { useEvent } from "../features/events/api";
import { formatStartsAt } from "../features/events/format";
import { eventVenue } from "../features/location/eventVenue";
import { computeEta, fmtDistance, TRAVEL_LABEL } from "../lib/eta";
import { problemMessage } from "../shared/api/problems";
import { useMe, useStore } from "../store";

const MODES: { mode: TravelMode; icon: typeof Footprints }[] = [
  { mode: "walk", icon: Footprints },
  { mode: "transit", icon: TramFront },
  { mode: "bike", icon: Bike },
];

export function MeetingMap({ id }: { id: string }) {
  const me = useMe()!;
  const { dispatch } = useStore();
  const { data: event, error, loading } = useEvent(id);

  if (!event)
    return (
      <>
        <TopBar title="Mapa wydarzenia" />
        {loading ? (
          <Skeleton className="mx-4 mt-4 h-80" />
        ) : (
          <EmptyState
            icon={<MapPinOff className="size-9" />}
            title="Nie udało się wczytać wydarzenia"
          >
            {problemMessage(error)}
          </EmptyState>
        )}
      </>
    );

  const venue = eventVenue(event, me.location.city);
  const eta = computeEta(me, venue);

  return (
    <div className="pb-10">
      <TopBar title="Mapa wydarzenia" sub={event.title} />
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-4 lg:px-8">
        <DemoBadge>Mapa demonstracyjna – pozycja i czas dojazdu są symulowane</DemoBadge>
        <MapView
          me={me.location}
          venue={venue}
          activity={categoryActivity(event.categoryId)}
          showRoute={eta.available}
          className="h-[22rem] rounded-[1.75rem]"
          label={`Mapa: ${event.address}`}
        />
        <section className="rounded-3xl bg-white p-5 ring-1 ring-ink-200">
          <p className="text-sm font-bold text-ink-600">{formatStartsAt(event.startsAt)}</p>
          <p className="mt-1 text-lg font-extrabold">{event.address}</p>
          {eta.available ? (
            <p className="mt-2 text-[0.9375rem] text-ink-800">
              {TRAVEL_LABEL[eta.mode]}: ok. <b>{eta.safeMin} min</b> · {fmtDistance(eta.routeM)}
            </p>
          ) : (
            <Notice tone="info" className="mt-3">
              {venue.city === "poza mapą"
                ? "Mapa demonstracyjna obejmuje centrum Krakowa – to miejsce jest poza nią."
                : eta.reason}
            </Notice>
          )}
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Sposób dojazdu">
            {MODES.map(({ mode, icon: Icon }) => (
              <Chip
                key={mode}
                selected={me.travelMode === mode}
                onClick={() => dispatch({ type: "set_travel_mode", mode })}
                icon={<Icon className="size-4" aria-hidden />}
              >
                {TRAVEL_LABEL[mode]}
              </Chip>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
