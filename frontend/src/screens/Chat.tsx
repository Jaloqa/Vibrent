import { Lock, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TopBar } from "../components/Shell";
import { Avatar, Button, EmptyState, Skeleton, TextInput } from "../components/ui";
import { useMyApplications } from "../features/applications/api";
import { useAuth } from "../features/auth/AuthProvider";
import { sendChatMessage, useEventChat } from "../features/chat/api";
import { startsNewGroup } from "../features/chat/messages";
import { useEvent } from "../features/events/api";
import { navigate } from "../lib/router";
import { mediaUrl } from "../shared/api/media";
import { problemMessage } from "../shared/api/problems";

const time = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });
const MAX_LENGTH = 1000;

export function Chat({ id }: { id: string }) {
  const { profile } = useAuth();
  const { data: event, loading } = useEvent(id);
  const { data: applications, loading: applicationsLoading } = useMyApplications("Accepted");
  const allowed =
    !!event &&
    (event.organizerId === profile?.id || !!applications?.items.some((a) => a.eventId === id));
  const chat = useEventChat(id, allowed);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastId = chat.messages.at(-1)?.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  if (!event || (!allowed && applicationsLoading))
    return (
      <>
        <TopBar title="Czat" />
        {loading || applicationsLoading ? (
          <Skeleton className="mx-4 mt-4 h-60" />
        ) : (
          <EmptyState icon={<Lock className="size-9" />} title="Nie znaleziono wydarzenia" />
        )}
      </>
    );

  if (!allowed)
    return (
      <>
        <TopBar title="Czat" sub={event.title} />
        <EmptyState
          icon={<Lock className="size-9" />}
          title="Czat jest dostępny po akceptacji"
          actions={
            <Button onClick={() => navigate(`/app/meeting/${id}`)}>Wróć do wydarzenia</Button>
          }
        >
          Rozmawiać mogą organizator i zaakceptowani uczestnicy.
        </EmptyState>
      </>
    );

  const cancelled = event.status === "Cancelled";
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError(null);
    try {
      chat.add(await sendChatMessage(id, value));
      setText("");
    } catch (err) {
      setError(problemMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar title="Czat wydarzenia" sub={event.title} />
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-4 pt-4 pb-4">
        {chat.hasOlder && (
          <Button variant="ghost" size="sm" onClick={() => void chat.loadOlder()}>
            Wczytaj starsze wiadomości
          </Button>
        )}
        {chat.loading && <Skeleton className="h-40" />}
        {chat.error !== undefined && (
          <p role="alert" className="text-center text-sm font-semibold text-red-700">
            {problemMessage(chat.error)}
          </p>
        )}
        {!chat.loading && chat.messages.length === 0 && (
          <p className="py-10 text-center text-[0.9375rem] text-ink-600">
            Napisz pierwszą wiadomość do grupy.
          </p>
        )}
        <ul className="flex flex-col gap-1" aria-label="Wiadomości">
          {chat.messages.map((m, i) => {
            const mine = m.senderId === profile?.id;
            const first = startsNewGroup(chat.messages, i);
            return (
              <li
                key={m.id}
                className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"} ${first ? "mt-2" : ""}`}
              >
                {!mine && (
                  <span className="w-7 shrink-0">
                    {first && (
                      <Avatar
                        src={mediaUrl(m.senderAvatarUrl) ?? ""}
                        alt={m.senderName}
                        size={28}
                      />
                    )}
                  </span>
                )}
                <div
                  className={`max-w-[80%] rounded-3xl px-4 py-2.5 ${
                    mine
                      ? "rounded-br-md bg-brand-600 text-white"
                      : "rounded-bl-md bg-ink-100 text-ink-900"
                  }`}
                >
                  {!mine && first && (
                    <p className="text-[0.75rem] font-bold text-brand-700">{m.senderName}</p>
                  )}
                  <p className="text-[0.9375rem] leading-snug whitespace-pre-wrap break-words">
                    {m.text}
                  </p>
                  <p
                    className={`mt-0.5 text-right text-[0.6875rem] ${mine ? "text-white/75" : "text-ink-600"}`}
                  >
                    {time.format(new Date(m.sentAt))}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <div ref={endRef} />
      </div>
      <form
        onSubmit={send}
        className="sticky bottom-0 border-t border-ink-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur"
      >
        {error && (
          <p role="alert" className="mx-auto mb-2 max-w-2xl text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
        {cancelled ? (
          <p className="mx-auto max-w-2xl text-center text-sm text-ink-600">
            Wydarzenie zostało odwołane – czat jest tylko do odczytu.
          </p>
        ) : (
          <div className="mx-auto flex max-w-2xl gap-2">
            <TextInput
              aria-label="Wiadomość"
              value={text}
              maxLength={MAX_LENGTH}
              onChange={(e) => setText(e.target.value)}
              placeholder="Napisz wiadomość…"
            />
            <Button
              type="submit"
              aria-label="Wyślij"
              icon={<Send className="size-5" />}
              disabled={!text.trim() || sending}
            />
          </div>
        )}
      </form>
    </div>
  );
}
