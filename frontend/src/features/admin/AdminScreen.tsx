import {
  Ban,
  CalendarDays,
  Flag,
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
  TextArea,
  TextInput,
  useToast,
} from "../../components/ui";
import { navigate } from "../../lib/router";
import type { Schemas } from "../../shared/api/client";
import { problemMessage } from "../../shared/api/problems";
import { useAuth } from "../auth/AuthProvider";
import { EventStatePill } from "../events/EventState";
import { formatStartsAt } from "../events/format";
import {
  blockUser,
  cancelEventAsAdmin,
  closeReport,
  unblockUser,
  useAdminEvents,
  useAdminReports,
  useAdminUsers,
} from "./api";
import { REASON_LABELS, STATUS_LABELS } from "../moderation/reasons";

const PAGE_SIZE = 20;
const joined = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type Tab = "reports" | "users" | "events";

export function AdminScreen() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>("reports");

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
        <TabButton active={tab === "reports"} onClick={() => setTab("reports")}>
          <Flag className="size-4" aria-hidden /> Zgłoszenia
        </TabButton>
        <TabButton active={tab === "users"} onClick={() => setTab("users")}>
          <Users className="size-4" aria-hidden /> Użytkownicy
        </TabButton>
        <TabButton active={tab === "events"} onClick={() => setTab("events")}>
          <CalendarDays className="size-4" aria-hidden /> Wydarzenia
        </TabButton>
      </div>
      {tab === "reports" ? (
        <ReportsPanel />
      ) : tab === "users" ? (
        <UsersPanel adminId={profile.id} />
      ) : (
        <EventsPanel />
      )}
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

type ReportFilter = Schemas["ReportStatus"] | "all";

const REPORT_STATUS_CLS: Record<Schemas["ReportStatus"], string> = {
  Open: "bg-amber-100 text-amber-900",
  Resolved: "bg-emerald-100 text-emerald-900",
  Dismissed: "bg-slate-100 text-slate-800",
};

function ReportsPanel() {
  const toast = useToast();
  const [filter, setFilter] = useState<ReportFilter>("Open");
  const [page, setPage] = useState(1);
  const reports = useAdminReports(true, page, filter === "all" ? undefined : filter, PAGE_SIZE);
  const [closing, setClosing] = useState<{
    report: Schemas["AdminReport"];
    status: Schemas["CloseReportRequest"]["status"];
  } | null>(null);
  const [resolution, setResolution] = useState("");
  const [busy, setBusy] = useState(false);

  const close = async () => {
    if (!closing) return;
    setBusy(true);
    try {
      await closeReport(closing.report.id, closing.status, resolution.trim() || null);
      toast(closing.status === "Resolved" ? "Zgłoszenie rozwiązane" : "Zgłoszenie odrzucone", {
        tone: "success",
      });
      setClosing(null);
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const blockTarget = async (report: Schemas["AdminReport"]) => {
    if (!report.targetUserId) return;
    try {
      await blockUser(report.targetUserId);
      reports.reload();
      toast(`Zablokowano konto: ${report.targetUserName}`, { tone: "success" });
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
    }
  };

  const cancelTarget = async (report: Schemas["AdminReport"]) => {
    if (!report.targetEventId) return;
    try {
      await cancelEventAsAdmin(report.targetEventId);
      reports.reload();
      toast(`Odwołano: ${report.targetEventTitle}`, { tone: "success" });
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
    }
  };

  const items = reports.data?.items ?? [];

  return (
    <section role="tabpanel" aria-label="Zgłoszenia">
      <p className="mt-4 text-[0.9375rem] text-ink-600">
        Zgłoszenia użytkowników dotyczące profili i wydarzeń. Zamknięcie zgłoszenia nie blokuje
        konta ani nie odwołuje wydarzenia – zrób to osobnym przyciskiem.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtr statusu">
        {(["Open", "Resolved", "Dismissed", "all"] as ReportFilter[]).map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? "dark" : "secondary"}
            aria-pressed={filter === f}
            onClick={() => (setFilter(f), setPage(1))}
          >
            {f === "all" ? "Wszystkie" : STATUS_LABELS[f]}
          </Button>
        ))}
      </div>
      <ListState
        loading={reports.loading}
        error={reports.error}
        empty={!items.length}
        icon={<Flag className="size-9" />}
        errorTitle="Nie udało się wczytać zgłoszeń"
        reload={reports.reload}
      />
      {items.length > 0 && (
        <ul className="mt-5 flex flex-col gap-2" aria-label="Zgłoszenia">
          {items.map((r) => (
            <li
              key={r.id}
              aria-label={`Zgłoszenie: ${r.targetUserName ?? r.targetEventTitle ?? ""}`}
              className="flex flex-col gap-3 rounded-3xl bg-white p-4 ring-1 ring-ink-200"
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {r.targetUserId ? (
                      <button
                        type="button"
                        className="underline-offset-2 hover:underline"
                        onClick={() => navigate(`/app/user/${r.targetUserId}`)}
                      >
                        Profil: {r.targetUserName}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="underline-offset-2 hover:underline"
                        onClick={() => navigate(`/app/meeting/${r.targetEventId}`)}
                      >
                        Wydarzenie: {r.targetEventTitle}
                      </button>
                    )}
                  </p>
                  <p className="text-[0.8125rem] text-ink-600">
                    {REASON_LABELS[r.reason]} · zgłasza {r.reporterName} ·{" "}
                    {joined.format(new Date(r.createdAt))}
                    {r.openReportsAboutTarget > 1 &&
                      ` · otwartych zgłoszeń w tej sprawie: ${r.openReportsAboutTarget}`}
                  </p>
                  {r.details && (
                    <p className="mt-2 whitespace-pre-line rounded-2xl bg-paper p-3 text-sm">
                      {r.details}
                    </p>
                  )}
                  {r.resolution && (
                    <p className="mt-2 text-[0.8125rem] text-ink-700">Decyzja: {r.resolution}</p>
                  )}
                </div>
                <StatusPill label={STATUS_LABELS[r.status]} cls={REPORT_STATUS_CLS[r.status]} />
              </div>
              {r.status === "Open" && (
                <div className="flex flex-wrap gap-2">
                  {r.targetUserId && !r.targetUserBlocked && (
                    <Button
                      size="sm"
                      variant="destructive"
                      icon={<Ban className="size-4" />}
                      onClick={() => void blockTarget(r)}
                    >
                      Zablokuj konto
                    </Button>
                  )}
                  {r.targetEventId && r.targetEventStatus === "Active" && (
                    <Button
                      size="sm"
                      variant="destructive"
                      icon={<ShieldAlert className="size-4" />}
                      onClick={() => void cancelTarget(r)}
                    >
                      Odwołaj wydarzenie
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => (
                      setResolution(""),
                      setClosing({ report: r, status: "Resolved" })
                    )}
                  >
                    Rozwiąż
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => (
                      setResolution(""),
                      setClosing({ report: r, status: "Dismissed" })
                    )}
                  >
                    Odrzuć
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} totalCount={reports.data?.totalCount ?? 0} onChange={setPage} />
      <Modal
        open={closing !== null}
        onClose={() => setClosing(null)}
        title={closing?.status === "Resolved" ? "Rozwiązać zgłoszenie?" : "Odrzucić zgłoszenie?"}
        actions={
          <>
            <Button block variant="dark" disabled={busy} onClick={() => void close()}>
              {closing?.status === "Resolved" ? "Rozwiąż" : "Odrzuć"}
            </Button>
            <Button block variant="ghost" onClick={() => setClosing(null)}>
              Anuluj
            </Button>
          </>
        }
      >
        <label htmlFor="report-resolution" className="text-sm font-bold">
          Notatka moderatora (opcjonalnie)
        </label>
        <TextArea
          id="report-resolution"
          value={resolution}
          maxLength={1000}
          onChange={(e) => setResolution(e.target.value)}
        />
      </Modal>
    </section>
  );
}
