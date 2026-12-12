import { ApiError } from "../../shared/api/client";

export function shouldRestoreCard(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  return (
    error.kind === "network" || error.status >= 500 || error.code === "Swipe.SuperLikeLimitReached"
  );
}
