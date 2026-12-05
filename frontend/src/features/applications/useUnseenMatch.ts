import { useEffect } from "react";
import { api, unwrap } from "../../shared/api/client";
import { useQuery } from "../../shared/api/useQuery";
import { readSeenMatches, unseenAcceptances } from "./match";

export function useUnseenMatch(userId: string | null, path: string) {
  const { data, reload } = useQuery(userId ? "applications:mine:accepted" : null, () =>
    unwrap(api.GET("/applications/mine", { params: { query: { status: "Accepted", page: 1, pageSize: 100 } } })),
  );
  useEffect(() => {
    if (userId && !path.startsWith("/app/match")) reload();
  }, [userId, path, reload]);
  if (!userId || !data) return undefined;
  return unseenAcceptances(data.items, readSeenMatches(userId))[0];
}
