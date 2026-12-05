import { Lock, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { TopBar } from "../components/Shell";
import { Avatar, Button, DemoBadge, EmptyState, Skeleton, TextInput } from "../components/ui";
import { useMyApplications } from "../features/applications/api";
import { useAuth } from "../features/auth/AuthProvider";
import { useEvent } from "../features/events/api";
import { navigate } from "../lib/router";
import { uid, useMe, useStore } from "../store";

const time = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });

export function Chat({ id }: { id: string }) {
  const me = useMe()!;
  const { profile } = useAuth();
  const { state, dispatch } = useStore();
  const { data: event, loading } = useEvent(id);
  const { data: applications } = useMyApplications("Accepted");
  const [text, setText] = useState("");

  if (!event)
    return (
      <>
        <TopBar title="Czat" />
        {loading ? (
          <Skeleton className="mx-4 mt-4 h-60" />
        ) : (
          <EmptyState icon={<Lock className="size-9" />} title="Nie znaleziono wydarzenia" />
        )}
      </>
    );

  const allowed =
    event.organizerId === profile?.id || applications?.items.some((a) => a.eventId === id);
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

  const messages = state.messages.filter((m) => m.meetingId === id);
  const send = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    dispatch({ type: "chat_message", eventId: id, text: value, id: uid("msg") });
    setText("");
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar title="Czat wydarzenia" sub={event.title} />
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-3 px-4 pt-4">
        <DemoBadge>
          Czat demonstracyjny – wiadomości zapisują się tylko w tej przeglądarce
        </DemoBadge>
        {messages.length === 0 && (
          <p className="py-10 text-center text-[0.9375rem] text-ink-600">
            Napisz pierwszą wiadomość do grupy.
          </p>
        )}
        <ul className="flex flex-col gap-2" aria-label="Wiadomości">
          {messages.map((m) => (
            <li key={m.id} className="flex items-end justify-end gap-2">
              <div className="max-w-[80%] rounded-3xl rounded-br-md bg-brand-600 px-4 py-2.5 text-white">
                <p className="text-[0.9375rem] leading-snug">{m.text}</p>
                <p className="mt-0.5 text-right text-[0.6875rem] text-white/75">
                  {time.format(new Date(m.at))}
                </p>
              </div>
              <Avatar src={me.photo} alt={me.name} size={28} />
            </li>
          ))}
        </ul>
      </div>
      <form
        onSubmit={send}
        className="sticky bottom-0 border-t border-ink-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur"
      >
        <div className="mx-auto flex max-w-2xl gap-2">
          <TextInput
            aria-label="Wiadomość"
            value={text}
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
            placeholder="Napisz wiadomość…"
          />
          <Button
            type="submit"
            aria-label="Wyślij"
            icon={<Send className="size-5" />}
            disabled={!text.trim()}
          />
        </div>
      </form>
    </div>
  );
}
