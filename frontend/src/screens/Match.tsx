import { CalendarClock, MapPin, MessageCircle, PartyPopper, WifiOff } from "lucide-react";
import { useEffect } from "react";
import { Avatar, Button, EmptyState, Logo } from "../components/ui";
import { useAcceptedApplications } from "../features/applications/api";
import { markMatchSeen } from "../features/applications/match";
import { useAuth } from "../features/auth/AuthProvider";
import { formatStartsAt } from "../features/events/format";
import { navigate, Redirect } from "../lib/router";
import { mediaUrl } from "../shared/api/media";
import { problemMessage } from "../shared/api/problems";

export function Match({ id }: { id: string }) {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useAcceptedApplications(profile?.id ?? null);
  const application = data?.items.find((a) => a.id === id);
  const missing = !!data && !application;

  useEffect(() => {
    if (profile && (application || missing)) markMatchSeen(profile.id, id);
  }, [profile, application, missing, id]);

  if (missing) return <Redirect to="/app" />;
  if (!application)
    return loading || error === undefined ? null : (
      <div className="flex min-h-dvh items-center justify-center bg-paper px-5">
        <EmptyState
          icon={<WifiOff className="size-9" aria-hidden />}
          title="Nie udało się wczytać zgłoszenia"
          actions={
            <>
              <Button onClick={reload}>Spróbuj ponownie</Button>
              <Button variant="ghost" onClick={() => navigate("/app/meetings/zgloszenia")}>
                Moje zgłoszenia
              </Button>
            </>
          }
        >
          {problemMessage(error)}
        </EmptyState>
      </div>
    );

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-600 text-white">
      <div
        className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-brand-400/50 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-24 size-[28rem] rounded-full bg-brand-800/60 blur-3xl"
        aria-hidden
      />
      <header className="relative flex items-center justify-between px-5 py-4">
        <Logo light compact />
        <button
          type="button"
          onClick={() => navigate("/app")}
          className="min-h-11 rounded-full px-3 text-sm font-bold text-white/90 hover:bg-white/10"
        >
          Zamknij
        </button>
      </header>
      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
        <div className="relative flex items-center justify-center">
          <span
            className="absolute size-56 rounded-full border-2 border-white/30 animate-pulse-ring"
            aria-hidden
          />
          <div className="relative rounded-full animate-pop">
            <Avatar
              src={mediaUrl(profile?.avatarUrl) ?? ""}
              alt={profile?.displayName ?? ""}
              size={128}
              className="ring-4 ring-white"
            />
          </div>
          <span className="absolute -bottom-2 -right-2 flex size-12 items-center justify-center rounded-full bg-white text-brand-600 ring-4 ring-brand-600">
            <PartyPopper className="size-6" aria-hidden />
          </span>
        </div>
        <h1 className="mt-10 text-[2.5rem] font-extrabold leading-tight">Jesteś na liście!</h1>
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-white/90">
          Organizator zaakceptował Twoje zgłoszenie do „{application.eventTitle}”.
        </p>
        <ul className="mt-6 flex w-full flex-col gap-2 rounded-3xl bg-white/10 p-4 text-left text-[0.9375rem] font-semibold backdrop-blur">
          <li className="flex items-center gap-2">
            <CalendarClock className="size-5 shrink-0" aria-hidden />{" "}
            {formatStartsAt(application.eventStartsAt)}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="size-5 shrink-0" aria-hidden /> {application.eventAddress}
          </li>
        </ul>
        <div className="mt-8 flex w-full flex-col gap-2.5">
          <Button
            block
            size="lg"
            variant="dark"
            onClick={() => navigate(`/app/meeting/${application.eventId}`, { replace: true })}
          >
            Zobacz wydarzenie
          </Button>
          <Button
            block
            variant="ghost"
            className="!text-white hover:!bg-white/10"
            icon={<MessageCircle className="size-5" />}
            onClick={() => navigate(`/app/chat/${application.eventId}`, { replace: true })}
          >
            Czat (demo)
          </Button>
        </div>
      </main>
    </div>
  );
}
