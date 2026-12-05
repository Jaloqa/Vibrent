import {
  Ban,
  CalendarClock,
  Flag,
  Hourglass,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";
import { useState } from "react";
import { ReportSheet } from "../components/ReportSheet";
import { TopBar } from "../components/Shell";
import {
  Button,
  EmptyState,
  Modal,
  Notice,
  SectionLabel,
  Skeleton,
  StatusPill,
  useToast,
} from "../components/ui";
import { useMyApplications, withdrawApplication } from "../features/applications/api";
import { APPLICATION_STATUS } from "../features/applications/status";
import { cancelEventAsAdmin } from "../features/admin/api";
import { useAuth } from "../features/auth/AuthProvider";
import { useEvent } from "../features/events/api";
import { CategoryBadge, eventPhoto } from "../features/events/EventCardFace";
import { EventStatePill } from "../features/events/EventState";
import { formatStartsAt, freeSeatsLabel, participantsLabel } from "../features/events/format";
import { OrganizerActions } from "../features/events/OrganizerActions";
import { swipeEvent } from "../features/feed/api";
import { navigate } from "../lib/router";
import { ApiError } from "../shared/api/client";
import { problemMessage } from "../shared/api/problems";

export function MeetingDetails({ id }: { id: string }) {
  const { profile } = useAuth();
  const toast = useToast();
  const { data: event, error, loading, reload } = useEvent(id);
  const { data: applications } = useMyApplications();
  const [busy, setBusy] = useState(false);
  const [adminConfirm, setAdminConfirm] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  if (!event && loading)
    return (
      <>
        <TopBar title="Wydarzenie" />
        <div className="mx-auto max-w-3xl px-4 pt-4">
          <Skeleton className="h-72 w-full rounded-[1.75rem]" />
          <Skeleton className="mt-5 h-8 w-2/3" />
        </div>
      </>
    );

  if (!event)
    return (
      <>
        <TopBar title="Wydarzenie" />
        <EmptyState
          icon={<Ban className="size-9" />}
          title={
            error instanceof ApiError && error.status === 404
              ? "Nie znaleziono wydarzenia"
              : "Nie udało się wczytać wydarzenia"
          }
          actions={
            <>
              <Button onClick={reload}>Spróbuj ponownie</Button>
              <Button variant="ghost" onClick={() => navigate("/app")}>
                Wróć do odkrywania
              </Button>
            </>
          }
        >
          {problemMessage(error)}
        </EmptyState>
      </>
    );

  const isMine = event.organizerId === profile?.id;
  const isAdmin = profile?.role === "Admin";
  const myApplication = applications?.items.find((a) => a.eventId === event.id);
  const canApply = !isMine && !myApplication && event.status === "Active" && event.freeSeats > 0;
  const accepted = myApplication?.status === "Accepted";

  const act = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      toast(success, { tone: "success" });
      reload();
    } catch (err) {
      toast(problemMessage(err), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pb-40 lg:pb-12">
      <TopBar title={event.title} sub={event.categoryName} />
      <div className="mx-auto max-w-3xl px-4 pt-4 lg:px-8">
        <div className="relative h-72 overflow-hidden rounded-[1.75rem] bg-ink-900 lg:h-80">
          <img src={eventPhoto(event)} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent" />
          <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
            <EventStatePill state={event.status} />
            <CategoryBadge categoryId={event.categoryId} categoryName={event.categoryName} onDark />
          </div>
          <h1 className="absolute inset-x-5 bottom-5 text-3xl font-extrabold leading-tight text-white text-balance">
            {event.title}
          </h1>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          <InfoRow
            icon={<CalendarClock className="size-5" />}
            label="Kiedy"
            value={formatStartsAt(event.startsAt)}
          />
          <InfoRow icon={<MapPin className="size-5" />} label="Gdzie" value={event.address} />
          <InfoRow
            icon={<Users className="size-5" />}
            label="Miejsca"
            value={`${freeSeatsLabel(event.freeSeats)} · ${participantsLabel(event.acceptedCount, event.capacity)}`}
          />
          <InfoRow
            icon={
              <span className="font-extrabold">{event.organizerName.charAt(0).toUpperCase()}</span>
            }
            label="Organizator"
            value={isMine ? `${event.organizerName} (Ty)` : event.organizerName}
          />
        </ul>

        <section className="mt-6">
          <SectionLabel>Opis</SectionLabel>
          <p className="mt-2 whitespace-pre-line text-[1rem] leading-relaxed text-ink-900">
            {event.description}
          </p>
        </section>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<MapIcon className="size-4" />}
            onClick={() => navigate(`/app/map/${event.id}`)}
          >
            Mapa (demo)
          </Button>
          {(isMine || accepted) && (
            <Button
              variant="secondary"
              icon={<MessageCircle className="size-4" />}
              onClick={() => navigate(`/app/chat/${event.id}`)}
            >
              Czat (demo)
            </Button>
          )}
          {event.status === "Finished" && (isMine || accepted) && (
            <Button
              variant="secondary"
              icon={<Star className="size-4" />}
              onClick={() => navigate(`/app/finished/${event.id}`)}
            >
              Oceń (demo)
            </Button>
          )}
          {!isMine && (
            <Button
              variant="ghost"
              icon={<Flag className="size-4" />}
              onClick={() => setReportOpen(true)}
            >
              Zgłoś wydarzenie
            </Button>
          )}
        </div>

        <section className="mt-8 flex flex-col gap-3" aria-label="Akcje">
          {isMine && <OrganizerActions event={event} showPanelLink />}

          {!isMine && myApplication && (
            <div className="flex flex-col gap-2 rounded-3xl bg-white p-4 ring-1 ring-ink-200">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">Twoje zgłoszenie</span>
                <StatusPill {...APPLICATION_STATUS[myApplication.status]} />
              </div>
              {(myApplication.status === "Pending" || myApplication.status === "Accepted") && (
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    void act(() => withdrawApplication(myApplication.id), "Zgłoszenie wycofane")
                  }
                >
                  Wycofaj zgłoszenie
                </Button>
              )}
            </div>
          )}

          {!isMine && !myApplication && event.status === "Active" && event.freeSeats === 0 && (
            <Notice tone="warn" title="Brak wolnych miejsc">
              Wszystkie miejsca są już zajęte. Zajrzyj do innych wydarzeń w okolicy.
            </Notice>
          )}
          {!isMine && event.status === "Cancelled" && (
            <Notice tone="warn" title="Wydarzenie odwołane">
              Organizator odwołał to wydarzenie.
            </Notice>
          )}
          {!isMine && event.status === "Finished" && (
            <Notice tone="info" title="Wydarzenie zakończone">
              To wydarzenie już się odbyło.
            </Notice>
          )}

          {canApply && (
            <Button
              block
              size="lg"
              disabled={busy}
              icon={<Hourglass className="size-5" />}
              onClick={() =>
                void act(
                  () => swipeEvent(event.id, "Like"),
                  "Zgłoszenie wysłane. Czekamy na decyzję organizatora.",
                )
              }
            >
              Chcę dołączyć
            </Button>
          )}

          {isAdmin && !isMine && event.status === "Active" && (
            <Button
              variant="destructive"
              icon={<ShieldAlert className="size-4" />}
              onClick={() => setAdminConfirm(true)}
            >
              Odwołaj jako administrator
            </Button>
          )}
        </section>
      </div>

      <Modal
        open={adminConfirm}
        onClose={() => setAdminConfirm(false)}
        title="Odwołać wydarzenie?"
        actions={
          <>
            <Button
              block
              variant="dark"
              disabled={busy}
              onClick={() => {
                setAdminConfirm(false);
                void act(
                  () => cancelEventAsAdmin(event.id),
                  "Wydarzenie odwołane przez administratora",
                );
              }}
            >
              Odwołaj
            </Button>
            <Button block variant="ghost" onClick={() => setAdminConfirm(false)}>
              Anuluj
            </Button>
          </>
        }
      >
        Wydarzenie zniknie z feedu, a uczestnicy zobaczą status „odwołane”.
      </Modal>
      <ReportSheet
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        kind="meeting"
        meetingId={event.id}
      />
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-ink-200">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-bold uppercase tracking-wide text-ink-600">
          {label}
        </span>
        <span className="block font-semibold text-ink-950">{value}</span>
      </span>
    </li>
  );
}
