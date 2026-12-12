import {
  Bell,
  Compass,
  Hourglass,
  LocateFixed,
  MapPinned,
  Plus,
  RefreshCw,
  WifiOff,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { LocationSheet, RefreshLocationButton } from "../components/Location";
import { useUnread } from "../components/Shell";
import { SwipeDeck, type SwipeDirection } from "../components/SwipeDeck";
import {
  Button,
  Chip,
  cx,
  EmptyState,
  IconButton,
  Logo,
  SectionLabel,
  Sheet,
  Skeleton,
  useToast,
} from "../components/ui";
import { useMyApplications } from "../features/applications/api";
import { categoryStyle } from "../features/categories/categories";
import { useCategories } from "../features/categories/useCategories";
import { useSuperLikes } from "../features/feed/api";
import { useFeed } from "../features/feed/useFeed";
import { hasGps } from "../features/location/gps";
import { navigate } from "../lib/router";
import { ApiError } from "../shared/api/client";
import { problemMessage } from "../shared/api/problems";
import { useMe } from "../store";

interface FeedPrefs {
  categoryId?: string;
  radiusKm: number | null;
}

const RADIUS_OPTIONS = [1, 3, 5, 10, 25, 50];
const DEFAULT_PREFS: FeedPrefs = { radiusKm: 10 };

function readPrefs(userId: string): FeedPrefs {
  try {
    const raw = localStorage.getItem(`vibrent.feed.${userId}`);
    return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as FeedPrefs) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

function writePrefs(userId: string, prefs: FeedPrefs) {
  try {
    localStorage.setItem(`vibrent.feed.${userId}`, JSON.stringify(prefs));
  } catch {
    return;
  }
}

export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  if (d >= 2 && d <= 4 && !(t >= 12 && t <= 14)) return few;
  return many;
}

export function Discover() {
  const me = useMe()!;
  const toast = useToast();
  const unread = useUnread();
  const { categories } = useCategories();
  const [prefs, setPrefs] = useState<FeedPrefs>(() => readPrefs(me.id));
  const [radiusOpen, setRadiusOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const { data: pending } = useMyApplications("Pending");

  useEffect(() => writePrefs(me.id, prefs), [me.id, prefs]);

  const position = useMemo(
    () => (hasGps(me.location) ? { lat: me.location.lat!, lng: me.location.lng! } : undefined),
    [me.location],
  );
  const filters = useMemo(
    () => ({
      categoryId: prefs.categoryId,
      position: prefs.radiusKm ? position : undefined,
      radiusKm: prefs.radiusKm ?? undefined,
    }),
    [prefs, position],
  );
  const feed = useFeed(filters);
  const radiusLabel = prefs.radiusKm ? `${prefs.radiusKm} km` : "Bez limitu";

  const superLikes = useSuperLikes(me.id);

  const handleSwipe = (dir: SwipeDirection, card: (typeof feed.cards)[number]) => {
    const decision = dir === "up" ? "SuperLike" : dir === "right" ? "Like" : "Dislike";
    feed.swipe(card, decision).then(
      () =>
        decision === "SuperLike"
          ? toast("Super Like wysłany!", {
              tone: "success",
              sub: "Organizator zobaczy Twoje zgłoszenie na początku listy.",
            })
          : decision === "Like"
            ? toast("Zgłoszenie wysłane. Czekamy na decyzję organizatora.", {
                tone: "success",
                sub: "Status znajdziesz w zakładce Spotkania.",
              })
            : toast("Pominięto wydarzenie", { sub: card.title }),
      (error: unknown) => {
        if (error instanceof ApiError && error.code === "Swipe.AlreadySwiped") return;
        toast(problemMessage(error), { tone: "error" });
      },
    );
  };

  const header = (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between lg:hidden">
        <Logo compact />
        <IconButton
          label={`Powiadomienia${unread ? `, ${unread} nieprzeczytane` : ""}`}
          onClick={() => navigate("/app/notifications")}
          badge={unread}
        >
          <Bell className="size-[1.375rem]" />
        </IconButton>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setLocOpen(true)}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-bold ring-1 ring-ink-200 hover:ring-ink-300"
          aria-label={`Lokalizacja: ${me.location.city}. Szczegóły`}
        >
          <LocateFixed className="size-4 text-brand-600" aria-hidden />
          {me.location.city}
        </button>
        <RefreshLocationButton className="-ml-1" />
        <button
          type="button"
          onClick={() => setRadiusOpen(true)}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-bold ring-1 ring-ink-200 hover:ring-ink-300"
        >
          <MapPinned className="size-4 text-ink-700" aria-hidden />
          Promień: {radiusLabel}
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Kategoria">
        <Chip
          selected={!prefs.categoryId}
          onClick={() => setPrefs({ ...prefs, categoryId: undefined })}
        >
          Wszystkie
        </Chip>
        {categories.map((c) => (
          <Chip
            key={c.id}
            selected={prefs.categoryId === c.id}
            onClick={() =>
              setPrefs({ ...prefs, categoryId: prefs.categoryId === c.id ? undefined : c.id })
            }
            icon={<span className={cx("size-2.5 rounded-full", categoryStyle(c.id).dot)} />}
          >
            {c.name}
          </Chip>
        ))}
      </div>
      <p className="text-sm text-ink-600" aria-live="polite">
        <span className="font-extrabold text-ink-950">
          {feed.cards.length}
          {feed.hasMore ? "+" : ""}
        </span>{" "}
        {plural(feed.cards.length, "propozycja", "propozycje", "propozycji")}
        {prefs.radiusKm ? ` w promieniu ${prefs.radiusKm} km` : ""}
      </p>
    </div>
  );

  let body;
  if (feed.loading && feed.cards.length === 0) {
    body = (
      <div className="flex h-full flex-col">
        <Skeleton className="min-h-0 flex-1 rounded-[1.875rem]" />
        <div className="flex justify-center gap-5 pt-5">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-16 w-52 rounded-full" />
        </div>
      </div>
    );
  } else if (feed.error !== undefined && feed.cards.length === 0) {
    body = (
      <EmptyState
        icon={<WifiOff className="size-9" />}
        title="Nie udało się wczytać propozycji"
        actions={
          <Button block icon={<RefreshCw className="size-4" />} onClick={feed.reload}>
            Spróbuj ponownie
          </Button>
        }
      >
        {problemMessage(feed.error)}
      </EmptyState>
    );
  } else if (feed.cards.length) {
    body = (
      <SwipeDeck
        cards={feed.cards}
        onOpen={(card) => navigate(`/app/meeting/${card.id}`)}
        onSwipe={handleSwipe}
        superLikesLeft={superLikes.data?.remaining}
      />
    );
  } else {
    body = (
      <EmptyState
        icon={<Compass className="size-9" />}
        title="To już wszystkie propozycje"
        actions={
          <>
            <Button
              block
              icon={<Plus className="size-5" />}
              onClick={() => navigate("/app/create")}
            >
              Utwórz własne wydarzenie
            </Button>
            {prefs.radiusKm !== null && (
              <Button
                block
                variant="secondary"
                onClick={() => setPrefs({ ...prefs, radiusKm: null })}
              >
                Pokaż bez limitu odległości
              </Button>
            )}
            {prefs.categoryId && (
              <Button
                block
                variant="ghost"
                onClick={() => setPrefs({ ...prefs, categoryId: undefined })}
              >
                Wszystkie kategorie
              </Button>
            )}
          </>
        }
      >
        Nie ma więcej wydarzeń z wolnymi miejscami dla wybranych filtrów. Nowe pojawiają się na
        bieżąco – albo zorganizuj własne.
      </EmptyState>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl gap-10 px-4 pt-3 lg:px-8 lg:pt-8">
      <section
        className="flex w-full flex-col lg:max-w-[26rem] xl:max-w-[28.75rem]"
        aria-labelledby="discover-title"
      >
        <h1 id="discover-title" className="sr-only">
          Odkrywaj wydarzenia w okolicy
        </h1>
        <div className="mb-3 hidden items-end justify-between lg:flex">
          <div>
            <p className="text-sm font-bold text-brand-700">W Twojej okolicy</p>
            <h2 className="text-3xl font-extrabold">Na co masz ochotę?</h2>
          </div>
        </div>
        {header}
        <div className="mt-4 h-[clamp(440px,calc(100dvh-330px),620px)] md:h-[38.75rem] lg:h-[clamp(32rem,calc(100dvh-15rem),40rem)]">
          {body}
        </div>
        <p className="mt-3 hidden text-center text-xs text-ink-600 md:block">
          Przesuń kartę lub użyj strzałek ← → na klawiaturze. Enter otwiera szczegóły.
        </p>
      </section>

      <aside
        className="hidden flex-1 flex-col gap-4 pt-[4.75rem] lg:flex"
        aria-label="Podsumowanie okolicy"
      >
        <div className="rounded-3xl bg-white p-5 ring-1 ring-ink-200">
          <SectionLabel>W Twojej okolicy</SectionLabel>
          <dl className="mt-3 grid grid-cols-3 gap-3">
            <Stat label="Okolica" value={me.location.city} />
            <Stat label="Promień" value={radiusLabel} />
            <Stat label="Propozycje" value={`${feed.cards.length}${feed.hasMore ? "+" : ""}`} />
          </dl>
        </div>
        <div className="rounded-3xl bg-white p-5 ring-1 ring-ink-200">
          <SectionLabel>Twoja aktywność</SectionLabel>
          <button
            type="button"
            onClick={() => navigate("/app/meetings/zgloszenia")}
            className="mt-3 flex min-h-12 w-full items-center gap-3 rounded-2xl bg-paper px-4 text-left hover:bg-paper-2"
          >
            <Hourglass className="size-5 text-amber-700" aria-hidden />
            <span className="flex-1 text-sm font-bold">Oczekujące zgłoszenia</span>
            <span className="text-lg font-extrabold">{pending?.totalCount ?? 0}</span>
          </button>
        </div>
      </aside>

      <Sheet open={radiusOpen} onClose={() => setRadiusOpen(false)} title="Odległość">
        <p className="text-[0.8125rem] text-ink-600">Liczymy od Twojej bieżącej pozycji.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {RADIUS_OPTIONS.map((r) => (
            <Chip
              key={r}
              selected={prefs.radiusKm === r}
              onClick={() => {
                setPrefs({ ...prefs, radiusKm: r });
                setRadiusOpen(false);
              }}
            >
              {r} km
            </Chip>
          ))}
          <Chip
            selected={prefs.radiusKm === null}
            onClick={() => {
              setPrefs({ ...prefs, radiusKm: null });
              setRadiusOpen(false);
            }}
          >
            Bez limitu
          </Chip>
        </div>
      </Sheet>
      <LocationSheet open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-paper p-3">
      <dt className="text-xs font-bold text-ink-600">{label}</dt>
      <dd className="mt-0.5 truncate font-display text-lg font-extrabold">{value}</dd>
    </div>
  );
}
