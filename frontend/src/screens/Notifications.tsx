import { Bell, CheckCheck, CircleCheck, UserPlus, XCircle } from "lucide-react";
import { Page } from "../components/Shell";
import { Button, cx, DemoBadge, EmptyState, SectionLabel, Skeleton } from "../components/ui";
import type { DerivedNotification } from "../features/applications/notifications";
import { useNotifications } from "../features/applications/useNotifications";
import { navigate } from "../lib/router";

const META: Record<DerivedNotification["type"], { icon: typeof Bell; cls: string }> = {
  accepted: { icon: CircleCheck, cls: "bg-emerald-100 text-emerald-900" },
  rejected: { icon: XCircle, cls: "bg-ink-100 text-ink-800" },
  pending: { icon: UserPlus, cls: "bg-brand-100 text-brand-800" },
};

const when = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function Notifications() {
  const { items, loading, markRead, markAllRead } = useNotifications();
  const unread = items.filter((n) => !n.read);
  const read = items.filter((n) => n.read);

  const Item = ({ n }: { n: (typeof items)[number] }) => {
    const meta = META[n.type];
    const Icon = meta.icon;
    return (
      <li>
        <button
          type="button"
          onClick={() => {
            markRead(n.id);
            navigate(n.link);
          }}
          className={cx(
            "flex w-full items-start gap-3 rounded-3xl p-4 text-left ring-1 transition",
            n.read
              ? "bg-white ring-ink-200 hover:ring-ink-300"
              : "bg-brand-50 ring-brand-200 hover:ring-brand-300",
          )}
        >
          <span
            className={cx(
              "flex size-11 shrink-0 items-center justify-center rounded-full",
              meta.cls,
            )}
          >
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-bold">{n.title}</span>
              {n.type !== "pending" && (
                <span className="shrink-0 text-xs text-ink-600">{when.format(new Date(n.at))}</span>
              )}
            </span>
            <span className="mt-0.5 block text-[0.9375rem] leading-snug text-ink-700">
              {n.body}
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <Page className="pt-5 lg:pt-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Powiadomienia</h1>
        {unread.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            icon={<CheckCheck className="size-4" />}
            onClick={markAllRead}
          >
            Oznacz wszystkie
          </Button>
        )}
      </div>
      <DemoBadge className="mt-2">
        Wersja demonstracyjna – powiadomienia w aplikacji, bez push i e-mail
      </DemoBadge>
      {loading && items.length === 0 && <Skeleton className="mt-6 h-24" />}
      {!loading && items.length === 0 && (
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
