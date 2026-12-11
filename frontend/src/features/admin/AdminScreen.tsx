import {
  Ban,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Page } from "../../components/Shell";
import {
  Button,
  EmptyState,
  Modal,
  Skeleton,
  StatusPill,
  TextInput,
  useToast,
} from "../../components/ui";
import { navigate } from "../../lib/router";
import type { Schemas } from "../../shared/api/client";
import { problemMessage } from "../../shared/api/problems";
import { useAuth } from "../auth/AuthProvider";
import { EventStatePill } from "../events/EventState";
import { formatStartsAt } from "../events/format";
import { blockUser, cancelEventAsAdmin, unblockUser, useAdminEvents, useAdminUsers } from "./api";

const PAGE_SIZE = 20;
const joined = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type Tab = "users" | "events";

export function AdminScreen() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>("users");

  if (profile?.role !== "Admin")
    return (
      <Page className="pt-10">
        <EmptyState icon={<ShieldCheck className="size-9" />} title="Brak dostępu">
          Panel administratora jest dostępny tylko dla administratorów.
        </EmptyState>
      </Page>
    );

  return (
    <Page className="pt-5 lg:pt-10" wide>
      <h1 className="text-3xl font-extrabold lg:text-4xl">Panel administratora</h1>
      <div role="tablist" aria-label="Sekcje panelu" className="mt-4 flex gap-2">
        <TabButton active={tab === "users"} onClick={() => setTab("users")}>
          <Users className="size-4" aria-hidden /> Użytkownicy
        </TabButton>
        <TabButton active={tab === "events"} onClick={() => setTab("events")}>
          <CalendarDays className="size-4" aria-hidden /> Wydarzenia
        </TabButton>
      </div>
      {tab === "users" ? <UsersPanel adminId={profile.id} /> : <EventsPanel />}
    </Page>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ring-1 transition-colors ${
        active ? "bg-ink-950 text-white ring-ink-950" : "bg-white text-ink-800 ring-ink-200"
      }`}
    >
      {children}
    </button>
  );
}

function useSearch() {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  return { page, setPage, input, setInput, search };
}

function SearchBox({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative mt-5 max-w-md">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-500"
        aria-hidden
      />
      <TextInput
        aria-label={label}
        placeholder={placeholder}
        value={value}
        maxLength={100}
        onChange={(e) => onChange(e.target.value)}
        className="pl-10"
      />
    </div>
  );
}

function ListState({
  loading,
  error,
  empty,
  icon,
  errorTitle,
  reload,
}: {
  loading: boolean;
  error: unknown;
  empty: boolean;
  icon: ReactNode;
  errorTitle: string;
  reload: () => void;
}) {
  if (!empty) return null;
  if (loading) return <Skeleton className="mt-5 h-40" />;
  if (error !== undefined)
    return (
      <EmptyState
        icon={icon}
        title={errorTitle}
        actions={<Button onClick={reload}>Spróbuj ponownie</Button>}
      >
        {problemMessage(error)}
      </EmptyState>
    );
  return <EmptyState icon={icon} title="Brak wyników" />;
}

function Pager({
  page,
  totalCount,
  onChange,
}: {
  page: number;
  totalCount: number;
  onChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  if (totalPages <= 1) return null;
  return (
    <nav className="mt-5 flex items-center justify-center gap-3" aria-label="Strony">
      <Button
        size="sm"
        variant="secondary"
        icon={<ChevronLeft className="size-4" />}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Poprzednia
      </Button>
      <span className="text-sm font-bold">
        {page} / {totalPages}
      </span>
      <Button
        size="sm"
        variant="secondary"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Następna <ChevronRight className="size-4" aria-hidden />
      </Button>
    </nav>
  );
}

function UsersPanel({ adminId }: { adminId: string }) {
  const toast = useToast();
  const { page, setPage, input, setInput, search } = useSearch();
  const [busyId, setBusyId] = useState<string | null>(null);
  const users = useAdminUsers(true, page, search, PAGE_SIZE);

  const toggle = async (user: Schemas["AdminUser"]) => {
    setBusyId(user.id);
    try {
      if (user.isBlocked) {
        await unblockUser(user.id);
        toast(`Odblokowano: ${user.displayName}`, { tone: "success" });
      } else {
        await blockUser(user.id);
        toast(`Zablokowano: ${user.displayName}`);
      }
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const items = users.data?.items ?? [];

  return (
    <section role="tabpanel" aria-label="Użytkownicy">
      <p className="mt-4 text-[0.9375rem] text-ink-600">
        Blokada konta działa od razu – zablokowana osoba zostaje wylogowana przy następnym żądaniu.
      </p>
      <SearchBox
        label="Szukaj użytkownika"
        placeholder="E-mail lub nazwa"
        value={input}
        onChange={setInput}
      />
      <ListState
        loading={users.loading}
        error={users.error}
        empty={!items.length}
        icon={<Users className="size-9" />}
        errorTitle="Nie udało się wczytać użytkowników"
        reload={users.reload}
      />
      {items.length > 0 && (
        <ul className="mt-5 flex flex-col gap-2" aria-label="Użytkownicy">
          {items.map((u) => (
            <li
              key={u.id}
              aria-label={u.email}
              className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-ink-200"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{u.displayName}</p>
                <p className="truncate text-[0.8125rem] text-ink-600">
                  {u.email} · od {joined.format(new Date(u.createdAt))}
                </p>
              </div>
              {u.role === "Admin" && (
                <StatusPill label="Administrator" cls="bg-ink-950 text-white" />
              )}
              <StatusPill
                label={u.isBlocked ? "Zablokowane" : "Aktywne"}
                cls={u.isBlocked ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-900"}
              />
              {u.id !== adminId && u.role !== "Admin" && (
                <Button
                  size="sm"
                  variant={u.isBlocked ? "secondary" : "destructive"}
                  icon={<Ban className="size-4" />}
                  disabled={busyId === u.id}
                  onClick={() => void toggle(u)}
                >
                  {u.isBlocked ? "Odblokuj" : "Zablokuj"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} totalCount={users.data?.totalCount ?? 0} onChange={setPage} />
    </section>
  );
}

function EventsPanel() {
  const toast = useToast();
  const { page, setPage, input, setInput, search } = useSearch();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Schemas["AdminEvent"] | null>(null);
  const events = useAdminEvents(true, page, search, PAGE_SIZE);

  const cancel = async (event: Schemas["AdminEvent"]) => {
    setBusy(true);
    try {
      await cancelEventAsAdmin(event.id);
      toast(`Odwołano: ${event.title}`, { tone: "success" });
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const items = events.data?.items ?? [];

  return (
    <section role="tabpanel" aria-label="Wydarzenia">
      <p className="mt-4 text-[0.9375rem] text-ink-600">
        Odwołane wydarzenie znika z feedu, a uczestnicy widzą status „odwołane”.
      </p>
      <SearchBox
        label="Szukaj wydarzenia"
        placeholder="Tytuł, organizator lub e-mail"
        value={input}
        onChange={setInput}
      />
      <ListState
        loading={events.loading}
        error={events.error}
        empty={!items.length}
        icon={<CalendarDays className="size-9" />}
        errorTitle="Nie udało się wczytać wydarzeń"
        reload={events.reload}
      />
      {items.length > 0 && (
        <ul className="mt-5 flex flex-col gap-2" aria-label="Wydarzenia">
          {items.map((e) => (
            <li
              key={e.id}
              aria-label={e.title}
              className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-ink-200"
            >
              <button
                type="button"
                className="min-w-0 flex-1 text-left"
                onClick={() => navigate(`/app/meeting/${e.id}`)}
              >
                <p className="truncate font-bold">{e.title}</p>
                <p className="truncate text-[0.8125rem] text-ink-600">
                  {e.categoryName} · {formatStartsAt(e.startsAt)} · {e.organizerName} (
                  {e.organizerEmail}) · {e.acceptedCount}/{e.capacity} miejsc
                </p>
              </button>
              <EventStatePill state={e.status} />
              {e.status === "Active" && (
                <Button
                  size="sm"
                  variant="destructive"
                  icon={<ShieldAlert className="size-4" />}
                  disabled={busy}
                  onClick={() => setConfirm(e)}
                >
                  Odwołaj
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} totalCount={events.data?.totalCount ?? 0} onChange={setPage} />
      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title="Odwołać wydarzenie?"
        actions={
          <>
            <Button
              block
              variant="dark"
              disabled={busy}
              onClick={() => {
                const target = confirm;
                setConfirm(null);
                if (target) void cancel(target);
              }}
            >
              Odwołaj
            </Button>
            <Button block variant="ghost" onClick={() => setConfirm(null)}>
              Anuluj
            </Button>
          </>
        }
      >
        {confirm?.title}
      </Modal>
    </section>
  );
}
