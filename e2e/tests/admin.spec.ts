import { expect, test } from "@playwright/test";
import { createEventViaApi, getEventViaApi, registerViaApi, signIn } from "./helpers";

const admin = {
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
};

test.skip(!admin.email, "E2E_ADMIN_EMAIL is set by scripts/ensure-admin.sh");

test("Should_BlockUser_And_SignTheUserOut", async ({ page, request, browser }, testInfo) => {
  const victim = await registerViaApi(request, "Blokowany");
  const victimContext = await browser.newContext({ ...testInfo.project.use });
  const victimPage = await victimContext.newPage();
  await signIn(victimPage, victim);

  await signIn(page, admin);
  await page.goto("/#/app/admin");
  await page.getByRole("tab", { name: "Użytkownicy" }).click();
  await page.getByLabel("Szukaj użytkownika").fill(victim.email);
  const row = page.getByRole("listitem", { name: victim.email });
  await row.getByRole("button", { name: "Zablokuj" }).click();
  await expect(row.getByText("Zablokowane")).toBeVisible();

  await victimPage.goto("/#/app/meetings");
  await expect(victimPage.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
  await victimPage.getByLabel("E-mail").fill(victim.email);
  await victimPage.getByLabel("Hasło", { exact: true }).fill(victim.password);
  await victimPage.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(victimPage.getByRole("alert")).toContainText("To konto zostało zablokowane");

  await row.getByRole("button", { name: "Odblokuj" }).click();
  await expect(row.getByText("Aktywne")).toBeVisible();
});

test("Should_CancelEventAsAdmin", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const event = await createEventViaApi(request, organizer.token);

  await signIn(page, admin);
  await page.goto(`/#/app/meeting/${event.id}`);
  await page.getByRole("button", { name: "Odwołaj jako administrator" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Odwołaj" }).click();

  await expect(page.getByRole("status")).toContainText("Wydarzenie odwołane przez administratora");
  const body = (await (await getEventViaApi(request, organizer.token, event.id)).json()) as { status: string };
  expect(body.status).toBe("Cancelled");
});

test("Should_CancelEventFromAdminPanel", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const event = await createEventViaApi(request, organizer.token);

  await signIn(page, admin);
  await page.goto("/#/app/admin");
  await page.getByRole("tab", { name: "Wydarzenia" }).click();
  await page.getByLabel("Szukaj wydarzenia").fill(event.title);
  const row = page.getByRole("listitem", { name: event.title });
  await row.getByRole("button", { name: "Odwołaj" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Odwołaj" }).click();

  await expect(row.getByText("Odwołane")).toBeVisible();
  const body = (await (await getEventViaApi(request, organizer.token, event.id)).json()) as { status: string };
  expect(body.status).toBe("Cancelled");
});

test("Should_HideAdminPanel_When_UserIsNotAdmin", async ({ page, request }) => {
  const user = await registerViaApi(request, "Zwykly");
  await signIn(page, user);

  await page.goto("/#/app/admin");

  await expect(page.getByRole("heading", { name: "Brak dostępu" })).toBeVisible();
});
