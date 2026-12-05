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

export async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto("/#/login");
  await page.getByLabel("E-mail").fill(account.email);
  await page.getByLabel("Hasło", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  const share = page.getByRole("button", { name: "Udostępnij lokalizację" });
  await expect(share.or(page.getByRole("navigation").first())).toBeVisible();
  if (await share.isVisible()) await share.click();
}
