import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const API_URL = process.env.E2E_API_URL ?? "http://localhost:8080";
export const PASSWORD = "Haslo1234";

export interface Account {
  id: string;
  email: string;
  password: string;
  token: string;
  displayName: string;
}

export const uniqueEmail = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@e2e.vibrent.pl`;

export async function registerViaApi(
  request: APIRequestContext,
  displayName: string,
): Promise<Account> {
  const email = uniqueEmail(displayName.toLowerCase());
  const response = await request.post(`${API_URL}/auth/register`, {
    data: { email, password: PASSWORD, displayName },
  });
  expect(response.status()).toBe(201);
  const { accessToken } = (await response.json()) as { accessToken: string };
  const me = await request.get(`${API_URL}/users/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const { id } = (await me.json()) as { id: string };
  return { id, email, password: PASSWORD, token: accessToken, displayName };
}

export const CATEGORY = {
  parties: "019a9c40-0000-7000-8000-000000000001",
  sport: "019a9c40-0000-7000-8000-000000000005",
};

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export const inDays = (days: number, hour = 18) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 30, 0, 0);
  return d;
};

export const dateInput = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export interface CreatedEvent {
  id: string;
  title: string;
}

export async function createEventViaApi(
  request: APIRequestContext,
  token: string,
  overrides: Record<string, unknown> = {},
): Promise<CreatedEvent> {
  const title = `E2E ${Math.floor(Math.random() * 1e9)}`;
  const response = await request.post(`${API_URL}/events`, {
    headers: auth(token),
    data: {
      categoryId: CATEGORY.sport,
      title,
      description: "Wydarzenie utworzone w teście end-to-end.",
      startsAt: inDays(2).toISOString(),
      address: "Błonia, Kraków",
      latitude: 50.0597,
      longitude: 19.9145,
      capacity: 4,
      ...overrides,
    },
  });
  expect(response.status()).toBe(201);
  return (await response.json()) as CreatedEvent;
}

export async function likeViaApi(
  request: APIRequestContext,
  token: string,
  eventId: string,
  decision: "Like" | "SuperLike" = "Like",
) {
  const response = await request.post(`${API_URL}/events/${eventId}/swipe`, {
    headers: auth(token),
    data: { decision },
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as { applicationId: string };
}

export async function decideViaApi(
  request: APIRequestContext,
  token: string,
  applicationId: string,
  status: "Accepted" | "Rejected",
) {
  const response = await request.patch(`${API_URL}/applications/${applicationId}`, {
    headers: auth(token),
    data: { status },
  });
  expect(response.ok()).toBeTruthy();
}

export async function getEventViaApi(request: APIRequestContext, token: string, eventId: string) {
  return request.get(`${API_URL}/events/${eventId}`, { headers: auth(token) });
}

export async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto("/#/login");
  await page.getByLabel("E-mail").fill(account.email);
  await page.getByLabel("Hasło", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  const share = page.getByRole("button", { name: "Udostępnij lokalizację", exact: true });
  const signedIn = page
    .getByRole("navigation", { name: "Główna nawigacja" })
    .first()
    .or(page.getByRole("heading", { name: "Jesteś na liście!" }));
  await expect(share.or(signedIn)).toBeVisible();
  if (await share.isVisible()) {
    await share.click();
    await expect(signedIn).toBeVisible();
  }
}
