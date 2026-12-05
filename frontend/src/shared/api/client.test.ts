import { afterEach, describe, expect, it, vi } from "vitest";
import { readStoredToken, writeToken } from "../../features/auth/session";
import { ApiError, configureAuth, createApi, unwrap } from "./client";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });

function setup(
  respond: (request: Request) => Promise<Response> | Response,
  token: string | null = "t1",
) {
  const onUnauthorized = vi.fn();
  configureAuth({ getToken: () => token, onUnauthorized });
  const requests: Request[] = [];
  const api = createApi({
    baseUrl: "http://api.test",
    fetch: async (request: Request) => {
      requests.push(request);
      return respond(request);
    },
  });
  return { api, requests, onUnauthorized };
}

afterEach(() => configureAuth({ getToken: () => null, onUnauthorized: () => {} }));

describe("api client", () => {
  it("Should_SendBearerToken_When_TokenConfigured", async () => {
    const { api, requests } = setup(() => json(200, []));

    await unwrap(api.GET("/categories"));

    expect(requests[0].headers.get("Authorization")).toBe("Bearer t1");
  });

  it("Should_NotSendAuthorization_When_NoToken", async () => {
    const { api, requests } = setup(() => json(200, []), null);

    await unwrap(api.GET("/categories"));

    expect(requests[0].headers.has("Authorization")).toBe(false);
  });

  it("Should_CallOnUnauthorized_When_ResponseIs401WithToken", async () => {
    const { api, onUnauthorized } = setup(() => new Response(null, { status: 401 }));

    await expect(unwrap(api.GET("/users/me"))).rejects.toBeInstanceOf(ApiError);

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("Should_NotCallOnUnauthorized_When_LoginFailsWithoutToken", async () => {
    const { api, onUnauthorized } = setup(
      () => json(401, { status: 401, code: "Auth.InvalidCredentials" }),
      null,
    );

    await expect(
      unwrap(api.POST("/auth/login", { body: { email: "a@b.pl", password: "x" } })),
    ).rejects.toMatchObject({ code: "Auth.InvalidCredentials", status: 401 });

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("Should_CallOnUnauthorized_When_ResponseIs403WithoutCode", async () => {
    const { api, onUnauthorized } = setup(() => new Response(null, { status: 403 }));

    await expect(unwrap(api.GET("/users/me"))).rejects.toMatchObject({ status: 403 });

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("Should_KeepSession_When_ResponseIs403WithBusinessCode", async () => {
    const { api, onUnauthorized } = setup(() =>
      json(403, { status: 403, code: "Event.NotOrganizer" }),
    );

    await expect(
      unwrap(api.POST("/events/{eventId}/cancel", { params: { path: { eventId: "e1" } } })),
    ).rejects.toMatchObject({ code: "Event.NotOrganizer" });

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("Should_ThrowProblemErrorWithCode_When_ResponseIsProblem", async () => {
    const { api } = setup(() => json(409, { status: 409, code: "Event.NoFreeSeats" }));

    const error = await unwrap(
      api.PATCH("/applications/{applicationId}", {
        params: { path: { applicationId: "a1" } },
        body: { status: "Accepted" },
      }),
    ).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: "problem", status: 409, code: "Event.NoFreeSeats" });
  });

  it("Should_ThrowNetworkError_When_FetchRejects", async () => {
    const { api } = setup(() => Promise.reject(new TypeError("Failed to fetch")));

    const error = await unwrap(api.GET("/categories")).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: "network", status: 0 });
  });

  it("Should_ThrowNetworkError_When_ProxyReturns502", async () => {
    const { api } = setup(() => new Response("Bad Gateway", { status: 502 }));

    const error = await unwrap(api.GET("/categories")).catch((e: unknown) => e);

    expect(error).toMatchObject({ kind: "network", status: 502 });
  });

  it("Should_ThrowNetworkError_When_ProxyReturns500WithoutProblem", async () => {
    const { api } = setup(() => new Response("", { status: 500 }));

    const error = await unwrap(api.GET("/categories")).catch((e: unknown) => e);

    expect(error).toMatchObject({ kind: "network", status: 500 });
  });

  it("Should_KeepProblem_When_ServerReturns500WithProblemDetails", async () => {
    const { api } = setup(() => json(500, { status: 500, title: "Unexpected" }));

    const error = await unwrap(api.GET("/categories")).catch((e: unknown) => e);

    expect(error).toMatchObject({ kind: "problem", status: 500 });
  });

  it("Should_CallOnUnauthorized_When_TokenExpiredDuringSession", async () => {
    const storage = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => storage.get(k) ?? null,
        setItem: (k: string, v: string) => storage.set(k, v),
        removeItem: (k: string) => storage.delete(k),
      },
      configurable: true,
    });
    writeToken("expired", new Date(Date.now() - 1000).toISOString());
    const onUnauthorized = vi.fn();
    configureAuth({ getToken: readStoredToken, onUnauthorized });
    const api = createApi({
      baseUrl: "http://api.test",
      fetch: async () => new Response(null, { status: 401 }),
    });

    await unwrap(api.GET("/users/me")).catch(() => undefined);

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("Should_MapValidationErrors_When_ResponseIs400", async () => {
    const { api } = setup(() =>
      json(400, { status: 400, title: "Validation", errors: { Title: ["Too long"] } }),
    );

    const error = await unwrap(api.GET("/categories")).catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 400, fieldErrors: { Title: ["Too long"] } });
  });

  it("Should_ReturnData_When_ResponseIsOk", async () => {
    const { api } = setup(() => json(200, [{ id: "c1", name: "Sport" }]));

    const data = await unwrap(api.GET("/categories"));

    expect(data).toEqual([{ id: "c1", name: "Sport" }]);
  });
});
