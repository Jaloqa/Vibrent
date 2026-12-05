import { useCallback, useEffect, useRef, useState } from "react";
import { api, unwrap, type Schemas } from "../../shared/api/client";
import type { LatLng } from "../location/coords";
import { swipeEvent } from "./api";
import { shouldRestoreCard } from "./swipeErrors";

export interface FeedFilters {
  categoryId?: string;
  position?: LatLng;
  radiusKm?: number;
}

const PAGE_SIZE = 20;
const PREFETCH_BELOW = 3;

type Card = Schemas["FeedCard"];

export function useFeed(filters: FeedFilters) {
  const key = JSON.stringify(filters);
  const [cards, setCards] = useState<Card[]>([]);
  const [cursor, setCursor] = useState<string | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [version, setVersion] = useState(0);
  const seen = useRef(new Set<string>());
  const generation = useRef(0);

  const loadPage = useCallback(
    async (after: string | undefined, gen: number) => {
      setLoading(true);
      setError(undefined);
      const { categoryId, position, radiusKm } = JSON.parse(key) as FeedFilters;
      const located =
        position && radiusKm ? { lat: position.lat, lng: position.lng, radiusKm } : {};
      try {
        const page = await unwrap(
          api.GET("/events/feed", {
            params: { query: { categoryId, ...located, cursor: after, limit: PAGE_SIZE } },
          }),
        );
        if (gen !== generation.current) return;
        const fresh = page.items.filter((c) => !seen.current.has(c.id));
        fresh.forEach((c) => seen.current.add(c.id));
        setCards((current) => [...current, ...fresh]);
        setCursor(page.nextCursor ?? null);
      } catch (err) {
        if (gen === generation.current) setError(err);
      } finally {
        if (gen === generation.current) setLoading(false);
      }
    },
    [key],
  );

  useEffect(() => {
    const gen = ++generation.current;
    seen.current = new Set();
    setCards([]);
    setCursor(undefined);
    void loadPage(undefined, gen);
  }, [loadPage, version]);

  useEffect(() => {
    if (!loading && !error && typeof cursor === "string" && cards.length < PREFETCH_BELOW)
      void loadPage(cursor, generation.current);
  }, [cards.length, cursor, loading, error, loadPage]);

  const swipe = useCallback(async (card: Card, decision: Schemas["SwipeDecision"]) => {
    setCards((current) => current.filter((c) => c.id !== card.id));
    try {
      return await swipeEvent(card.id, decision);
    } catch (err) {
      if (shouldRestoreCard(err))
        setCards((current) => [card, ...current.filter((c) => c.id !== card.id)]);
      throw err;
    }
  }, []);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { cards, loading, error, hasMore: typeof cursor === "string", swipe, reload };
}
