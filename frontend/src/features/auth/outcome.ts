import { ApiError } from "../../shared/api/client";

export function profileLoadFailure(error: unknown): "anonymous" | "unavailable" {
  return error instanceof ApiError &&
    error.kind === "problem" &&
    (error.status === 401 || error.status === 403)
    ? "anonymous"
    : "unavailable";
}
