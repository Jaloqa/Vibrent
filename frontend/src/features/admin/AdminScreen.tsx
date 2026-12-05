import { Ban, ChevronLeft, ChevronRight, Search, ShieldCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Page } from "../../components/Shell";
import { Button, EmptyState, Skeleton, StatusPill, TextInput, useToast } from "../../components/ui";
import type { Schemas } from "../../shared/api/client";
import { problemMessage } from "../../shared/api/problems";
import { useAuth } from "../auth/AuthProvider";
import { blockUser, unblockUser, useAdminUsers } from "./api";

const PAGE_SIZE = 20;
const joined = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function AdminScreen() {
  const { profile } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const users = useAdminUsers(profile?.role === "Admin", page, search, PAGE_SIZE);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  if (profile?.role !== "Admin")
    return (
      <Page className="pt-10">
        <EmptyState icon={<ShieldCheck className="size-9" />} title="Brak dostępu">
          Panel administratora jest dostępny tylko dla administratorów.
        </EmptyState>
      </Page>
    );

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
  const totalPages = Math.max(1, Math.ceil((users.data?.totalCount ?? 0) / PAGE_SIZE));

  return (
    <Page className="pt-5 lg:pt-10" wide>
      <h1 className="text-3xl font-extrabold lg:text-4xl">Panel administratora</h1>
      <p className="mt-1 text-[0.9375rem] text-ink-600">
        Blokada konta działa od razu – zablokowana osoba zostaje wylogowana przy następnym żądaniu.
        Wydarzenia odwołujesz z ich strony szczegółów.
      </p>
      <div className="relative mt-5 max-w-md">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-500"
          aria-hidden
        />
        <TextInput
          aria-label="Szukaj użytkownika"
          placeholder="E-mail lub nazwa"
          value={input}
          maxLength={100}
          onChange={(e) => setInput(e.target.value)}
          className="pl-10"
        />
      </div>

      {users.loading && !items.length && <Skeleton className="mt-5 h-40" />}
      {users.error !== undefined && !items.length && (
        <EmptyState
          icon={<Users className="size-9" />}
          title="Nie udało się wczytać użytkowników"
          actions={<Button onClick={users.reload}>Spróbuj ponownie</Button>}
        >
          {problemMessage(users.error)}
        </EmptyState>
      )}
      {!users.loading && users.error === undefined && !items.length && (
        <EmptyState icon={<Users className="size-9" />} title="Brak wyników" />
      )}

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
              {u.id !== profile.id && u.role !== "Admin" && (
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

      {totalPages > 1 && (
        <nav className="mt-5 flex items-center justify-center gap-3" aria-label="Strony">
          <Button
            size="sm"
            variant="secondary"
            icon={<ChevronLeft className="size-4" />}
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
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
            onClick={() => setPage(page + 1)}
          >
            Następna <ChevronRight className="size-4" aria-hidden />
          </Button>
        </nav>
      )}
    </Page>
  );
}
