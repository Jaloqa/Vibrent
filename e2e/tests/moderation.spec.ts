import { expect, test } from "@playwright/test";
import { API_URL, registerViaApi, signIn } from "./helpers";

const admin = {
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
};

test("Should_ReportProfile_And_LetAdminResolveIt", async ({ page, request, browser }, testInfo) => {
  test.skip(!admin.email, "E2E_ADMIN_EMAIL is set by scripts/ensure-admin.sh");
  const reporter = await registerViaApi(request, "Zglaszajacy");
  const target = await registerViaApi(request, "Zgloszony");

  await signIn(page, reporter);
  await page.goto(`/#/app/user/${target.id}`);
  await page.getByRole("button", { name: "Zgłoś profil" }).click();
  await page.getByRole("radio", { name: "Fałszywy profil lub podszywanie się" }).check();
  await page.getByLabel("Dodatkowe informacje (opcjonalnie)").fill("Cudze zdjęcia");
  await page.getByRole("button", { name: "Wyślij zgłoszenie" }).click();
  await expect(page.getByText("Zgłoszenie wysłane")).toBeVisible();

  const adminContext = await browser.newContext({ ...testInfo.project.use });
  const adminPage = await adminContext.newPage();
  await signIn(adminPage, admin);
  await adminPage.goto("/#/app/admin");
  const row = adminPage.getByRole("listitem", { name: `Zgłoszenie: ${target.displayName}` }).first();
  await expect(row).toContainText("Cudze zdjęcia");
  await row.getByRole("button", { name: "Rozwiąż" }).click();
  await adminPage.getByLabel("Notatka moderatora (opcjonalnie)").fill("Ostrzeżenie wysłane");
  await adminPage.getByRole("alertdialog").getByRole("button", { name: "Rozwiąż" }).click();
  await expect(adminPage.getByText("Zgłoszenie rozwiązane")).toBeVisible();
  await adminContext.close();
});

test("Should_BlockUser_And_HideTheirProfile", async ({ page, request }) => {
  const user = await registerViaApi(request, "Blokujacy");
  const other = await registerViaApi(request, "Natret");

  await signIn(page, user);
  await page.goto(`/#/app/user/${other.id}`);
  await page.getByRole("button", { name: "Zablokuj" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Zablokuj" }).click();
  await expect(page.getByText(`Zablokowano: ${other.displayName}`)).toBeVisible();

  const profile = await request.get(`${API_URL}/users/${user.id}`, {
    headers: { Authorization: `Bearer ${other.token}` },
  });
  expect(profile.status()).toBe(404);

  await page.goto("/#/app/profile");
  await page.getByRole("button", { name: "Zablokowani użytkownicy" }).click();
  await page.getByRole("button", { name: "Odblokuj" }).click();
  await expect(page.getByText(`Odblokowano: ${other.displayName}`)).toBeVisible();
});
