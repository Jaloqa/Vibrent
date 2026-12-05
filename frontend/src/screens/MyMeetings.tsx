import { CalendarClock, Hourglass, Inbox, MapPin, Megaphone, Plus, Users } from "lucide-react";
import { useState } from "react";
import { Page } from "../components/Shell";
import { Button, cx, EmptyState, Modal, Skeleton, StatusPill, useToast } from "../components/ui";
import { useMyApplications, withdrawApplication } from "../features/applications/api";
import { APPLICATION_STATUS } from "../features/applications/status";
import { useMyEvents } from "../features/events/api";
import { EventStatePill } from "../features/events/EventState";
import { formatStartsAt, freeSeatsLabel } from "../features/events/format";
import { navigate } from "../lib/router";
import type { Schemas } from "../shared/api/client";
import { problemMessage } from "../shared/api/problems";

const TABS = [
  { id: "zgloszenia", label: "Moje zgłoszenia" },
  { id: "organizuje", label: "Organizuję" },
] as const;

export function MyMeetings({ tab }: { tab?: string }) {
  const active = TABS.find((t) => t.id === tab)?.id ?? "zgloszenia";
  const applications = useMyApplications();
  const events = useMyEvents();
  const counts = {
    zgloszenia:
      applications.data?.items.filter((a) => a.status === "Pending" || a.status === "Accepted")
        .length ?? 0,
    organizuje: events.data?.items.filter((e) => e.status === "Active").length ?? 0,
  };

  return (
    <Page className="pt-5 lg:pt-10">
      <h1 className="text-3xl font-extrabold lg:text-4xl">Moje wydarzenia</h1>
      <div
        role="tablist"
        aria-label="Rodzaje wydarzeń"
        className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active === t.id}
            onClick={() => navigate(`/app/meetings/${t.id}`, { replace: true })}
            className={cx(
              "flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold transition",
              active === t.id
                ? "bg-ink-950 text-white"
                : "bg-white text-ink-800 ring-1 ring-ink-200 hover:ring-ink-300",
            )}
          >
            {t.label}
            {counts[t.id] > 0 && (
              <span
                className={cx(
                  "rounded-full px-1.5 text-xs",
                  active === t.id ? "bg-white/20" : "bg-ink-100",
                )}
              >
                {counts[t.id]}
              </span>
            )}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-5 flex flex-col gap-3">
        {active === "zgloszenia" ? (
          <ApplicationsTab query={applications} />
        ) : (
          <OrganizedTab query={events} />
        )}
      </div>
    </Page>
  );
}

function ApplicationsTab({ query }: { query: ReturnType<typeof useMyApplications> }) {
  const toast = useToast();
  const [withdrawing, setWithdrawing] = useState<Schemas["MyApplication"] | null>(null);
  const [busy, setBusy] = useState(false);
  const items = query.data?.items ?? [];

  if (query.loading && !items.length) return <Skeleton className="h-28" />;
  if (query.error !== undefined && !items.length)
    return (
      <EmptyState
        icon={<Inbox className="size-9" />}
        title="Nie udało się wczytać zgłoszeń"
        actions={<Button onClick={query.reload}>Spróbuj ponownie</Button>}
      >
        {problemMessage(query.error)}
      </EmptyState>
    );
  if (!items.length)
    return (
      <EmptyState
        icon={<Hourglass className="size-9" />}
        title="Nie masz jeszcze zgłoszeń"
        actions={<Button onClick={() => navigate("/app")}>Przeglądaj wydarzenia</Button>}
      >
        Przesuń kartę w prawo, aby zgłosić się na wydarzenie.
      </EmptyState>
    );

  const confirmWithdraw = async () => {
    if (!withdrawing) return;
    setBusy(true);
    try {
      await withdrawApplication(withdrawing.id);
      toast("Zgłoszenie wycofane");
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
    } finally {
      setBusy(false);
      setWithdrawing(null);
    }
  };

  return (
    <>
      <ul className="flex flex-col gap-3">
        {items.map((a) => {
          const canWithdraw =
            (a.status === "Pending" || a.status === "Accepted") && a.eventStatus === "Active";
          return (
            <li
              key={a.id}
              className="rounded-3xl bg-white p-4 ring-1 ring-ink-200"
              aria-label={a.eventTitle}
            >
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill {...APPLICATION_STATUS[a.status]} />
                {a.eventStatus !== "Active" && <EventStatePill state={a.eventStatus} />}
              </div>
              <button
                type="button"
                onClick={() => navigate(`/app/meeting/${a.eventId}`)}
                className="mt-2 block text-left text-lg font-extrabold hover:underline"
              >
                {a.eventTitle}
              </button>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-700">
                <CalendarClock className="size-4" aria-hidden /> {formatStartsAt(a.eventStartsAt)}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-700">
                <MapPin className="size-4" aria-hidden /> {a.eventAddress}
              </p>
              {canWithdraw && (
                <div className="mt-3 flex justify-end">
                  <Button size="sm" variant="ghost" onClick={() => setWithdrawing(a)}>
                    Wycofaj zgłoszenie
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Modal
        open={withdrawing !== null}
        onClose={() => setWithdrawing(null)}
        title="Wycofać zgłoszenie?"
        actions={
          <>
            <Button block variant="dark" disabled={busy} onClick={() => void confirmWithdraw()}>
              Tak, wycofaj
            </Button>
            <Button block variant="ghost" onClick={() => setWithdrawing(null)}>
              Nie
            </Button>
          </>
        }
      >
        {withdrawing?.status === "Accepted"
          ? "Twoje miejsce zwolni się dla innej osoby."
          : "Organizator nie zobaczy już Twojego zgłoszenia."}
      </Modal>
    </>
  );
}

function OrganizedTab({ query }: { query: ReturnType<typeof useMyEvents> }) {
  const items = query.data?.items ?? [];
  if (query.loading && !items.length) return <Skeleton className="h-28" />;
  if (query.error !== undefined && !items.length)
    return (
      <EmptyState
        icon={<Inbox className="size-9" />}
        title="Nie udało się wczytać wydarzeń"
        actions={<Button onClick={query.reload}>Spróbuj ponownie</Button>}
      >
        {problemMessage(query.error)}
      </EmptyState>
    );
  if (!items.length)
    return (
      <EmptyState
        icon={<Megaphone className="size-9" />}
        title="Nie organizujesz jeszcze wydarzeń"
        actions={
          <Button icon={<Plus className="size-5" />} onClick={() => navigate("/app/create")}>
            Utwórz wydarzenie
          </Button>
        }
      />
    );
  return (
    <ul className="flex flex-col gap-3">
      {items.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            onClick={() => navigate(`/app/organize/${e.id}`)}
            className="w-full rounded-3xl bg-white p-4 text-left ring-1 ring-ink-200 transition hover:ring-ink-300"
            aria-label={`${e.title} – panel organizatora`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <EventStatePill state={e.status} />
              {e.pendingApplications > 0 && (
                <span className="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-extrabold text-white">
                  {e.pendingApplications}{" "}
                  {e.pendingApplications === 1 ? "nowe zgłoszenie" : "nowe zgłoszenia"}
                </span>
              )}
            </div>
            <p className="mt-2 text-lg font-extrabold">{e.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-700">
              <CalendarClock className="size-4" aria-hidden /> {formatStartsAt(e.startsAt)} ·{" "}
              {e.categoryName}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-700">
              <Users className="size-4" aria-hidden /> {freeSeatsLabel(e.freeSeats)} ·{" "}
              {e.acceptedCount}/{e.capacity}
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}
