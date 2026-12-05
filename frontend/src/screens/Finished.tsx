import { Flag, Search, Star } from "lucide-react";
import { useState } from "react";
import { ReportSheet } from "../components/ReportSheet";
import { TopBar } from "../components/Shell";
import { Button, cx, DemoBadge, EmptyState, Notice, Skeleton, useToast } from "../components/ui";
import { useEvent } from "../features/events/api";
import { formatStartsAt } from "../features/events/format";
import { navigate } from "../lib/router";

export function Finished({ id }: { id: string }) {
  const toast = useToast();
  const { data: event, loading } = useEvent(id);
  const [rating, setRating] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);

  if (!event)
    return (
      <>
        <TopBar title="Wydarzenie" />
        {loading ? (
          <Skeleton className="mx-4 mt-4 h-40" />
        ) : (
          <EmptyState
            icon={<Search className="size-9" />}
            title="Nie znaleziono wydarzenia"
            actions={<Button onClick={() => navigate("/app")}>Wróć do odkrywania</Button>}
          />
        )}
      </>
    );

  return (
    <div className="pb-10">
      <TopBar title="Po wydarzeniu" sub={event.title} />
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4 lg:px-8">
        <DemoBadge>Oceny są funkcją demonstracyjną – nie trafiają na serwer</DemoBadge>
        <h1 className="text-2xl font-extrabold">{event.title}</h1>
        <p className="text-sm text-ink-700">
          {formatStartsAt(event.startsAt)} · {event.address}
        </p>
        {event.status !== "Finished" && (
          <Notice tone="info">Ocenić można dopiero zakończone wydarzenie.</Notice>
        )}
        <section className="rounded-3xl bg-white p-5 ring-1 ring-ink-200">
          <p className="font-bold">Jak oceniasz wydarzenie?</p>
          <div className="mt-3 flex gap-1" role="radiogroup" aria-label="Ocena">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} na 5`}
                disabled={event.status !== "Finished"}
                onClick={() => setRating(n)}
                className="flex size-11 items-center justify-center rounded-full hover:bg-amber-50 disabled:opacity-40"
              >
                <Star
                  className={cx(
                    "size-7",
                    n <= rating ? "fill-amber-400 text-amber-500" : "text-ink-300",
                  )}
                />
              </button>
            ))}
          </div>
          <Button
            className="mt-4"
            disabled={!rating}
            onClick={() =>
              toast("Dziękujemy za ocenę!", { tone: "success", sub: "Wersja demonstracyjna" })
            }
          >
            Zapisz ocenę
          </Button>
        </section>
        <Button
          variant="ghost"
          icon={<Flag className="size-4" />}
          onClick={() => setReportOpen(true)}
        >
          Zgłoś problem z wydarzeniem
        </Button>
      </div>
      <ReportSheet
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        kind="meeting"
        meetingId={event.id}
      />
    </div>
  );
}
