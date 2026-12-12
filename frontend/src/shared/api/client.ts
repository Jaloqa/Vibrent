import createClient, { type Middleware } from "openapi-fetch";
import type { components, paths } from "./schema";

export type Schemas = components["schemas"];

export const API_BASE: string = import.meta.env?.VITE_API_BASE ?? "/api";

interface AuthHandlers {
  getToken: () => string | null;
  onUnauthorized: () => void;
}

let authHandlers: AuthHandlers = { getToken: () => null, onUnauthorized: () => {} };

export function configureAuth(handlers: AuthHandlers): void {
  authHandlers = handlers;
}

export const currentToken = (): string | null => authHandlers.getToken();

export class ApiError extends Error {
  kind: "problem" | "network";
  status: number;
  code?: string;
  title?: string;
  fieldErrors: Record<string, string[]>;

  constructor(init: {
    kind: "problem" | "network";
    status: number;
    code?: string;
    title?: string;
    fieldErrors?: Record<string, string[]>;
  }) {
    super(init.code ?? init.title ?? `HTTP ${init.status}`);
    this.name = "ApiError";
    this.kind = init.kind;
    this.status = init.status;
    this.code = init.code;
    this.title = init.title;
    this.fieldErrors = init.fieldErrors ?? {};
  }
}

async function readCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = JSON.parse(await response.clone().text());
    return typeof body === "object" && body !== null && "code" in body
      ? String((body as { code: unknown }).code)
      : undefined;
  } catch {
    return undefined;
  }
}

const authMiddleware: Middleware = {
  onRequest({ request }) {
    const token = authHandlers.getToken();
    if (token) request.headers.set("Authorization", `Bearer ${token}`);
    return request;
  },
  async onResponse({ request, response }) {
    if (!request.headers.has("Authorization")) return response;
    const sessionRejected =
      response.status === 401 || (response.status === 403 && !(await readCode(response)));
    if (sessionRejected) authHandlers.onUnauthorized();
    return response;
  },
};

export function createApi(options: {
  baseUrl: string;
  fetch?: (request: Request) => Promise<Response>;
}) {
  const client = createClient<paths>(options);
  client.use(authMiddleware);
  return client;
}

export const api = createApi({ baseUrl: API_BASE });

const GATEWAY_STATUSES = [502, 503, 504];

function toApiError(status: number, body: unknown): ApiError {
  const isProblem = typeof body === "object" && body !== null;
  if (GATEWAY_STATUSES.includes(status) || (status >= 500 && !isProblem))
    return new ApiError({ kind: "network", status });
  const problem = (isProblem ? body : {}) as Schemas["ValidationProblem"];
  return new ApiError({
    kind: "problem",
    status,
    code: problem.code,
    title: problem.title,
    fieldErrors: problem.errors,
  });
}

export async function unwrap<T>(
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result: { data?: T; error?: unknown; response: Response };
  try {
    result = await request;
  } catch {
    throw new ApiError({ kind: "network", status: 0 });
  }
  if (!result.response.ok) throw toApiError(result.response.status, result.error);
  return result.data as T;
}
