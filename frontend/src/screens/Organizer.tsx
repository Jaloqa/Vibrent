import { CalendarClock, Check, Inbox, Lock, MapPin, Star, UserRound, Users, X } from "lucide-react";
import { useState } from "react";
import { TopBar } from "../components/Shell";
import {
  Avatar,
  cx,
  Button,
  EmptyState,
  Notice,
  SectionLabel,
  Sheet,
  Skeleton,
  StatusPill,
  useToast,
} from "../components/ui";
import { decideApplication, useEventApplications } from "../features/applications/api";
import { APPLICATION_STATUS } from "../features/applications/status";
import { useEvent } from "../features/events/api";
import { CategoryBadge } from "../features/events/EventCardFace";
import { EventStatePill } from "../features/events/EventState";
import { formatStartsAt, freeSeatsLabel, participantsLabel } from "../features/events/format";
import { OrganizerActions } from "../features/events/OrganizerActions";
import { navigate } from "../lib/router";
import { ApiError, type Schemas } from "../shared/api/client";
import { mediaUrl } from "../shared/api/media";
import { problemMessage } from "../shared/api/problems";

type Application = Schemas["EventApplication"];

const ORDER: Schemas["ApplicationStatus"][] = ["Pending", "Accepted", "Rejected", "Withdrawn"];
const GROUP_LABEL: Record<Schemas["ApplicationStatus"], string> = {
  Pending: "Oczekujące",
  Accepted: "Zaakceptowani uczestnicy",
  Rejected: "Odrzucone",
  Withdrawn: "Wycofane",
};

export function Organizer({ id }: { id: string }) {
  const toast = useToast();
  const event = useEvent(id);
  const applications = useEventApplications(id);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Application | null>(null);

  if (applications.error instanceof ApiError && applications.error.code === "Event.NotOrganizer")
    return (
      <>
        <TopBar title="Panel organizatora" />
        <EmptyState
          icon={<Lock className="size-9" />}
          title="Brak dostępu"
          actions={<Button onClick={() => navigate("/app/meetings")}>Moje wydarzenia</Button>}
        >
          Panel organizatora jest dostępny tylko dla osoby, która utworzyła wydarzenie.
        </EmptyState>
      </>
    );

  if (!event.data)
    return (
      <>
        <TopBar title="Panel organizatora" />
        {event.loading ? (
          <div className="mx-auto max-w-3xl px-4 pt-4">
            <Skeleton className="h-40" />
          </div>
        ) : (
          <EmptyState
            icon={<Inbox className="size-9" />}
            title="Nie udało się wczytać wydarzenia"
            actions={<Button onClick={event.reload}>Spróbuj ponownie</Button>}
          >
            {problemMessage(event.error)}
          </EmptyState>
        )}
      </>
    );

  const e = event.data;
  const items = applications.data?.items ?? [];

  const decide = async (application: Application, status: "Accepted" | "Rejected") => {
    setBusyId(application.id);
    try {
      await decideApplication(application.id, status);
      toast(
        status === "Accepted"
          ? `${application.applicant.displayName} dołącza do wydarzenia`
          : `Odrzucono zgłoszenie: ${application.applicant.displayName}`,
        { tone: status === "Accepted" ? "success" : "default" },
      );
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
      event.reload();
      applications.reload();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pb-12">
      <TopBar title="Panel organizatora" sub={e.title} />
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pt-4 lg:px-8">
        <section className="rounded-3xl bg-white p-5 ring-1 ring-ink-200">
          <div className="flex flex-wrap items-center gap-2">
            <EventStatePill state={e.status} />
            <CategoryBadge categoryId={e.categoryId} categoryName={e.categoryName} />
          </div>
          <h1 className="mt-3 text-2xl font-extrabold">{e.title}</h1>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-ink-800">
            <li className="flex items-center gap-2">
              <CalendarClock className="size-4 text-brand-600" aria-hidden />{" "}
              {formatStartsAt(e.startsAt)}
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-4 text-brand-600" aria-hidden /> {e.address}
            </li>
            <li className="flex items-center gap-2" data-testid="seats">
              <Users className="size-4 text-brand-600" aria-hidden /> {freeSeatsLabel(e.freeSeats)}{" "}
              · {participantsLabel(e.acceptedCount, e.capacity)}
            </li>
          </ul>
          <div className="mt-4">
            <OrganizerActions event={e} />
          </div>
          <Button variant="ghost" className="mt-2" onClick={() => navigate(`/app/meeting/${e.id}`)}>
            Zobacz stronę wydarzenia
          </Button>
        </section>

        {e.status === "Active" && e.freeSeats === 0 && (
          <Notice tone="warn" title="Komplet uczestników">
            Wszystkie miejsca są zajęte – kolejnych zgłoszeń nie da się zaakceptować, dopóki ktoś
            się nie wycofa.
          </Notice>
        )}

        {applications.loading && items.length === 0 && <Skeleton className="h-24" />}
        {!applications.loading && items.length === 0 && (
          <EmptyState icon={<Inbox className="size-9" />} title="Brak zgłoszeń">
            Gdy ktoś przesunie kartę Twojego wydarzenia w prawo, zgłoszenie pojawi się tutaj.
          </EmptyState>
        )}

        {ORDER.map((status) => {
          const group = items.filter((a) => a.status === status);
          if (!group.length) return null;
          return (
            <section key={status} aria-label={GROUP_LABEL[status]}>
              <SectionLabel>
                {GROUP_LABEL[status]} ({group.length})
              </SectionLabel>
              <ul className="mt-2 flex flex-col gap-2">
                {group.map((a) => (
                  <li
                    key={a.id}
                    className={cx(
                      "flex flex-wrap items-center gap-3 rounded-3xl bg-white p-3.5 ring-1",
                      a.isSuperLike ? "ring-2 ring-sky-400" : "ring-ink-200",
                    )}
                  >
                    <Avatar
                      src={mediaUrl(a.applicant.avatarUrl) ?? ""}
                      alt={a.applicant.displayName}
                      size={48}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate font-bold">
                        {a.applicant.displayName}
                        {a.isSuperLike && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[0.6875rem] font-extrabold text-sky-800">
                            <Star className="size-3 fill-current" aria-hidden /> Super Like
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[0.8125rem] text-ink-600">
                        {a.applicant.city ?? "Miasto nieznane"}
                      </p>
                    </div>
                    <StatusPill {...APPLICATION_STATUS[a.status]} />
                    <div className="flex w-full flex-wrap justify-end gap-2 sm:w-auto">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<UserRound className="size-4" />}
                        onClick={() => setPreview(a)}
                        aria-label={`Profil: ${a.applicant.displayName}`}
                      >
                        Profil
                      </Button>
                      {a.status === "Pending" && e.status === "Active" && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<X className="size-4" />}
                            disabled={busyId === a.id}
                            onClick={() => void decide(a, "Rejected")}
                            aria-label={`Odrzuć: ${a.applicant.displayName}`}
                          >
                            Odrzuć
                          </Button>
                          <Button
                            size="sm"
                            icon={<Check className="size-4" />}
                            disabled={busyId === a.id}
                            onClick={() => void decide(a, "Accepted")}
                            aria-label={`Akceptuj: ${a.applicant.displayName}`}
                          >
                            Akceptuj
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <Sheet open={preview !== null} onClose={() => setPreview(null)} title="Profil zgłaszającego">
        {preview && (
          <div className="flex flex-col items-center gap-3 pb-4 text-center">
            <Avatar
              src={mediaUrl(preview.applicant.avatarUrl) ?? ""}
              alt={`Zdjęcie profilowe: ${preview.applicant.displayName}`}
              size={112}
            />
            <h2 className="text-2xl font-extrabold">{preview.applicant.displayName}</h2>
            {preview.applicant.city && (
              <p className="flex items-center gap-1 text-sm font-semibold text-ink-700">
                <MapPin className="size-4" aria-hidden /> {preview.applicant.city}
              </p>
            )}
            <p className="max-w-sm text-[0.9375rem] leading-relaxed text-ink-800">
              {preview.applicant.bio || "Ta osoba nie dodała jeszcze opisu."}
            </p>
            <StatusPill {...APPLICATION_STATUS[preview.status]} />
          </div>
        )}
      </Sheet>
    </div>
  );
}
