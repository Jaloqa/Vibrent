import { ApiError } from "../../shared/api/client";

export function shouldRestoreCard(error: unknown): boolean {
  return !(error instanceof ApiError) || error.kind === "network" || error.status >= 500;
}
