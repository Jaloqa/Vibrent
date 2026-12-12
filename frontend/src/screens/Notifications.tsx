import {
  Bell,
  CalendarClock,
  CheckCheck,
  CircleCheck,
  CircleX,
  UserMinus,
  UserPlus,
  XCircle,
} from "lucide-react";
import { Page } from "../components/Shell";
import { Button, cx, EmptyState, Notice, SectionLabel, Skeleton } from "../components/ui";
import {
  markAllNotificationsRead,
  markNotificationRead,
  useNotificationList,
} from "../features/notifications/api";
import { notificationView, type Notification } from "../features/notifications/format";
import { navigate } from "../lib/router";
import { problemMessage } from "../shared/api/problems";

const ICONS: Record<Notification["type"], typeof Bell> = {
  ApplicationReceived: UserPlus,
  ApplicationAccepted: CircleCheck,
  ApplicationRejected: XCircle,
  ApplicationWithdrawn: UserMinus,
  EventCancelled: CircleX,
  EventReminder: CalendarClock,
};

const TONES = {
  brand: "bg-brand-100 text-brand-800",
  success: "bg-emerald-100 text-emerald-900",
  muted: "bg-ink-100 text-ink-800",
  danger: "bg-red-100 text-red-800",
  info: "bg-sky-100 text-sky-900",
};

const when = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function Item({ n }: { n: Notification }) {
  const view = notificationView(n);
  const Icon = ICONS[n.type];
  const read = n.readAt != null;
  return (
    <li>
      <button
        type="button"
        onClick={() => {
          if (!read) void markNotificationRead(n.id).catch(() => undefined);
          navigate(view.link);
        }}
        className={cx(
          "flex w-full items-start gap-3 rounded-3xl p-4 text-left ring-1 transition",
          read
            ? "bg-white ring-ink-200 hover:ring-ink-300"
            : "bg-brand-50 ring-brand-200 hover:ring-brand-300",
        )}
      >
        <span
          className={cx(
            "flex size-11 shrink-0 items-center justify-center rounded-full",
            TONES[view.tone],
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-bold">{view.title}</span>
            <span className="shrink-0 text-xs text-ink-600">
              {when.format(new Date(n.createdAt))}
            </span>
          </span>
          <span className="mt-0.5 block text-[0.9375rem] leading-snug text-ink-700">
            {view.body}
          </span>
        </span>
      </button>
    </li>
  );
}

export function Notifications() {
  const { data, loading, error } = useNotificationList();
  const items = data?.items ?? [];
  const unread = items.filter((n) => n.readAt == null);
  const read = items.filter((n) => n.readAt != null);

  return (
    <Page className="pt-5 lg:pt-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Powiadomienia</h1>
        {unread.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            icon={<CheckCheck className="size-4" />}
            onClick={() => void markAllNotificationsRead().catch(() => undefined)}
          >
            Oznacz wszystkie
          </Button>
        )}
      </div>
      {error !== undefined && items.length === 0 && (
        <Notice tone="danger" className="mt-6">
          {problemMessage(error)}
        </Notice>
      )}
      {loading && items.length === 0 && <Skeleton className="mt-6 h-24" />}
      {!loading && error === undefined && items.length === 0 && (
        <EmptyState icon={<Bell className="size-9" />} title="Brak powiadomień">
          Damy znać, gdy organizator rozpatrzy Twoje zgłoszenie albo ktoś zgłosi się na Twoje
          wydarzenie.
        </EmptyState>
      )}
      {unread.length > 0 && (
        <section className="mt-6">
          <SectionLabel>Nowe</SectionLabel>
          <ul className="mt-2 flex flex-col gap-2">
            {unread.map((n) => (
              <Item key={n.id} n={n} />
            ))}
          </ul>
        </section>
      )}
      {read.length > 0 && (
        <section className="mt-6">
          <SectionLabel>Wcześniejsze</SectionLabel>
          <ul className="mt-2 flex flex-col gap-2">
            {read.map((n) => (
              <Item key={n.id} n={n} />
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
