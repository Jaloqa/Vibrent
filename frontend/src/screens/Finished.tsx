import { Flag, Search, Star } from "lucide-react";
import { useState } from "react";
import { ReportSheet } from "../components/ReportSheet";
import { TopBar } from "../components/Shell";
import {
  Avatar,
  Button,
  cx,
  EmptyState,
  Notice,
  Skeleton,
  TextArea,
  useToast,
} from "../components/ui";
import { useEvent } from "../features/events/api";
import { formatStartsAt } from "../features/events/format";
import { rateAttendee, useEventRatees } from "../features/ratings/api";
import { BLOCKED_REASONS } from "../features/ratings/format";
import { navigate } from "../lib/router";
import type { Schemas } from "../shared/api/client";
import { mediaUrl } from "../shared/api/media";
import { problemMessage } from "../shared/api/problems";

export function Finished({ id }: { id: string }) {
  const { data: event, loading } = useEvent(id);
  const ratees = useEventRatees(id);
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

  const data = ratees.data;
  return (
    <div className="pb-10">
      <TopBar title="Po wydarzeniu" sub={event.title} />
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4 lg:px-8">
        <h1 className="text-2xl font-extrabold">{event.title}</h1>
        <p className="text-sm text-ink-700">
          {formatStartsAt(event.startsAt)} · {event.address}
        </p>
        {ratees.loading && !data && <Skeleton className="h-32" />}
        {ratees.error !== undefined && !data && (
          <Notice tone="danger">{problemMessage(ratees.error)}</Notice>
        )}
        {data && !data.canRate && (
          <Notice tone="info">
            {(data.blockedReason && BLOCKED_REASONS[data.blockedReason]) ??
              "Ocenianie jest teraz niedostępne."}
          </Notice>
        )}
        {data && data.canRate && (
          <p className="text-sm text-ink-600">
            Oceny są widoczne na profilach i budują zaufanie w społeczności. Możesz je wystawić do{" "}
            {formatStartsAt(data.closesAt)}.
          </p>
        )}
        {data && data.attendees.length === 0 && (
          <Notice tone="info">Na tym wydarzeniu nie było innych uczestników do oceny.</Notice>
        )}
        {data?.attendees.map((a) => (
          <AttendeeRating key={a.userId} eventId={event.id} ratee={a} enabled={data.canRate} />
        ))}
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
        target={{ eventId: event.id }}
      />
    </div>
  );
}

function AttendeeRating({
  eventId,
  ratee,
  enabled,
}: {
  eventId: string;
  ratee: Schemas["Ratee"];
  enabled: boolean;
}) {
  const toast = useToast();
  const [score, setScore] = useState(ratee.myScore ?? 0);
  const [comment, setComment] = useState(ratee.myComment ?? "");
  const [busy, setBusy] = useState(false);
  const rated = ratee.myScore != null;

  const save = async () => {
    setBusy(true);
    try {
      await rateAttendee(eventId, {
        ratedUserId: ratee.userId,
        score,
        comment: comment.trim() || null,
      });
      toast(`Oceniono: ${ratee.displayName}`, { tone: "success" });
    } catch (err) {
      toast(problemMessage(err), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label={`Ocena: ${ratee.displayName}`}
      className="rounded-3xl bg-white p-5 ring-1 ring-ink-200"
    >
      <button
        type="button"
        className="flex items-center gap-3 text-left"
        onClick={() => navigate(`/app/user/${ratee.userId}`)}
      >
        <Avatar src={mediaUrl(ratee.avatarUrl) ?? ""} alt="" size={44} />
        <span>
          <span className="block font-bold">{ratee.displayName}</span>
          <span className="block text-[0.8125rem] text-ink-600">
            {ratee.isOrganizer ? "Organizator" : "Uczestnik"}
          </span>
        </span>
      </button>
      <div
        className="mt-3 flex gap-1"
        role="radiogroup"
        aria-label={`Ocena dla ${ratee.displayName}`}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={score === n}
            aria-label={`${n} na 5`}
            disabled={!enabled || rated}
            onClick={() => setScore(n)}
            className="flex size-11 items-center justify-center rounded-full hover:bg-amber-50 disabled:cursor-default disabled:hover:bg-transparent"
          >
            <Star
              className={cx(
                "size-7",
                n <= score ? "fill-amber-400 text-amber-500" : "text-ink-300",
              )}
            />
          </button>
        ))}
      </div>
      {rated
        ? ratee.myComment && <p className="mt-2 text-sm text-ink-700">„{ratee.myComment}”</p>
        : enabled && (
            <>
              <label htmlFor={`comment-${ratee.userId}`} className="mt-3 block text-sm font-bold">
                Komentarz (opcjonalnie)
              </label>
              <TextArea
                id={`comment-${ratee.userId}`}
                value={comment}
                maxLength={500}
                onChange={(e) => setComment(e.target.value)}
              />
              <Button className="mt-3" disabled={!score || busy} onClick={() => void save()}>
                {busy ? "Zapisywanie…" : "Zapisz ocenę"}
              </Button>
            </>
          )}
    </section>
  );
}
