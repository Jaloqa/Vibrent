import { useEffect } from "react";
import { useAcceptedApplications } from "./api";
import { readSeenMatches, unseenAcceptances } from "./match";

export function useUnseenMatch(userId: string | null, path: string) {
  const { data, reload } = useAcceptedApplications(userId);
  useEffect(() => {
    if (userId && !path.startsWith("/app/match")) reload();
  }, [userId, path, reload]);
  if (!userId || !data) return undefined;
  return unseenAcceptances(data.items, readSeenMatches(userId))[0];
}
