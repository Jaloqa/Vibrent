import path from "node:path";
import { expect, test } from "@playwright/test";
import { PASSWORD, registerViaApi, signIn, uniqueEmail } from "./helpers";

const avatar = path.join(import.meta.dirname, "..", "fixtures", "avatar.jpg");

async function fillOnboarding(page: import("@playwright/test").Page, email: string) {
  await page.goto("/#/start");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Hasło", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Dalej" }).click();

  await page.getByLabel("Imię lub pseudonim").fill("Ewa");
  await page.getByLabel("Data urodzenia").fill("1998-05-12");
  await page.getByLabel("Wgraj własne zdjęcie").setInputFiles(avatar);
  await page.getByRole("button", { name: "Dalej" }).click();

  await page.getByRole("button", { name: "Spokojny" }).click();
  await page.getByRole("button", { name: "Dalej" }).click();

  for (const name of ["Sport", "Kino", "Muzyka"])
    await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("button", { name: "Dalej" }).click();

  await page.getByLabel("Krótki opis").fill("Lubię spontaniczne wyjścia i dobrą kawę.");
  await page.getByRole("button", { name: "Dalej" }).click();

  await page.getByRole("button", { name: "Zezwól na lokalizację" }).click();
  await expect(page.getByRole("button", { name: /Udostępniono/ })).toBeVisible();
  await page.getByRole("button", { name: "Zakończ" }).click();
}

test("Should_RegisterAndLandOnFeed", async ({ page }) => {
  await fillOnboarding(page, uniqueEmail("ewa"));

  await expect(page.getByRole("heading", { name: "Gotowe, Ewa!" })).toBeVisible();
  await page.getByRole("button", { name: "Zacznij odkrywać" }).click();
  await expect(page).toHaveURL(/#\/app$/);
});

test("Should_ShowEmailTaken_When_EmailAlreadyRegistered", async ({ page, request }) => {
  const existing = await registerViaApi(request, "Taken");

  await fillOnboarding(page, existing.email);

  await expect(page.getByRole("alert")).toContainText("Konto z tym adresem e-mail już istnieje");
  await expect(page.getByRole("heading", { name: "Załóż konto" })).toBeVisible();
});

test("Should_SignIn_When_CredentialsValid", async ({ page, request }) => {
  const account = await registerViaApi(request, "Adam");

  await signIn(page, account);

  await expect(page).toHaveURL(/#\/app/);
});

test("Should_ShowInvalidCredentials_When_PasswordWrong", async ({ page, request }) => {
  const account = await registerViaApi(request, "Bob");

  await page.goto("/#/login");
  await page.getByLabel("E-mail").fill(account.email);
  await page.getByLabel("Hasło", { exact: true }).fill("ZleHaslo999");
  await page.getByRole("button", { name: "Zaloguj się" }).click();

  await expect(page.getByRole("alert")).toContainText("Nieprawidłowy e-mail lub hasło");
});

test("Should_ShowSignIn_When_StoredTokenInvalid", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "vibrent.session",
      JSON.stringify({ token: "invalid", expiresAt: new Date(Date.now() + 3_600_000).toISOString() }),
    ),
  );

  await page.goto("/#/app");

  await expect(page.getByRole("heading", { name: "Zaloguj się" })).toBeVisible();
});
