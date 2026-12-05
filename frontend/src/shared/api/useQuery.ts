import { useCallback, useEffect, useRef, useState } from "react";

const subscribers = new Map<symbol, { key: string; reload: () => void }>();

export function invalidate(prefix: string): void {
  for (const subscriber of subscribers.values())
    if (subscriber.key.startsWith(prefix)) subscriber.reload();
}

interface QueryState<T> {
  data?: T;
  error?: unknown;
  loading: boolean;
}

export function useQuery<T>(
  key: string | null,
  fetcher: () => Promise<T>,
): QueryState<T> & { reload: () => void } {
  const [state, setState] = useState<QueryState<T>>({ loading: key !== null });
  const [version, setVersion] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (key === null) {
      setState({ loading: false });
      return;
    }
    let active = true;
    setState((s) => ({ data: s.data, loading: true }));
    fetcherRef.current().then(
      (data) => active && setState({ data, loading: false }),
      (error: unknown) => active && setState((s) => ({ data: s.data, error, loading: false })),
    );
    return () => {
      active = false;
    };
  }, [key, version]);

  useEffect(() => {
    if (key === null) return;
    const id = Symbol(key);
    subscribers.set(id, { key, reload });
    return () => {
      subscribers.delete(id);
    };
  }, [key, reload]);

  return { ...state, reload };
}
