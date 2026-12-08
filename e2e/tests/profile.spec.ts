import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { API_URL, PASSWORD, registerViaApi, signIn } from "./helpers";

const fixture = (name: string) => path.join(import.meta.dirname, "..", "fixtures", name);

async function fillProfileExtras(page: Page) {
  await page.getByRole("group", { name: "Mój styl bycia" }).getByRole("button", { name: "Spokojny" }).click();
  const interests = page.getByRole("group", { name: "Zainteresowania" });
  for (const name of ["Sport", "Kino", "Muzyka"])
    await interests.getByRole("button", { name, exact: true }).click();
}

test("Should_SaveProfile_When_OnlyAccountFieldsAreFilled", async ({ page, request }) => {
  const account = await registerViaApi(request, "Kasia");
  await signIn(page, account);

  await page.goto("/#/app/profile/edit");
  await page.getByLabel("Imię lub pseudonim").fill("Kasia Bez Opisu");
  await page.getByLabel("Krótki opis").fill("");
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();

  await expect(page.getByText("Profil zapisany")).toBeVisible();
  const me = await request.get(`${API_URL}/users/me`, {
    headers: { Authorization: `Bearer ${account.token}` },
  });
  expect(await me.json()).toMatchObject({ displayName: "Kasia Bez Opisu", bio: null });
});

test("Should_UpdateProfileAndAvatar", async ({ page, request }) => {
  const account = await registerViaApi(request, "Zosia");
  await signIn(page, account);

  await page.goto("/#/app/profile/edit");
  await page.getByLabel("Imię lub pseudonim").fill("Zosia Nowa");
  await page.getByLabel("Miasto").fill("Kraków");
  await page.getByLabel("Krótki opis").fill("Gram w planszówki i biegam po Błoniach.");
  await fillProfileExtras(page);
  await page.getByLabel("Wgraj własne zdjęcie").setInputFiles(fixture("avatar.jpg"));
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(page.getByText("Profil zapisany")).toBeVisible();

  await page.goto("/#/app/profile");
  await expect(page.getByRole("heading", { name: "Zosia Nowa" })).toBeVisible();
  const me = await request.get(`${API_URL}/users/me`, {
    headers: { Authorization: `Bearer ${account.token}` },
  });
  const profile = (await me.json()) as { displayName: string; city: string; avatarUrl: string };
  expect(profile).toMatchObject({ displayName: "Zosia Nowa", city: "Kraków" });
  expect(profile.avatarUrl).toMatch(/^\/media\/avatars\//);
  const avatar = page.getByRole("img", { name: "Zdjęcie profilowe: Zosia Nowa" });
  await expect(avatar).toHaveAttribute("src", `/api${profile.avatarUrl}`);
  const image = await request.get(new URL(`/api${profile.avatarUrl}`, page.url()).toString());
  expect(image.status()).toBe(200);
});

test("Should_ShowUnsupportedImage_When_AvatarIsNotImage", async ({ page, request }) => {
  const account = await registerViaApi(request, "Olek");
  await signIn(page, account);

  await page.goto("/#/app/profile/edit");
  await page.getByLabel("Krótki opis").fill("Opis, który ma wystarczająco dużo znaków.");
  await fillProfileExtras(page);
  await page.getByLabel("Wgraj własne zdjęcie").setInputFiles(fixture("not-an-image.txt"));
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();

  await expect(page.getByRole("alert")).toContainText("Nieobsługiwany format zdjęcia");
});

test("Should_RejectWrongCurrentPassword", async ({ page, request }) => {
  const account = await registerViaApi(request, "Kasia");
  await signIn(page, account);

  await page.goto("/#/app/profile");
  await page.getByRole("button", { name: "Zmień hasło" }).click();
  await page.getByLabel("Obecne hasło").fill("ZleHaslo999");
  await page.getByLabel("Nowe hasło").fill("NoweHaslo123");
  await page.getByRole("alertdialog").getByRole("button", { name: "Zmień hasło" }).click();

  await expect(page.getByRole("alert")).toContainText("Obecne hasło jest nieprawidłowe");
  await expect(page).toHaveURL(/#\/app\/profile/);
});

test("Should_ChangePassword_And_SignInWithNewOne", async ({ page, request }) => {
  const account = await registerViaApi(request, "Marek");
  await signIn(page, account);

  await page.goto("/#/app/profile");
  await page.getByRole("button", { name: "Zmień hasło" }).click();
  await page.getByLabel("Obecne hasło").fill(PASSWORD);
  await page.getByLabel("Nowe hasło").fill("NoweHaslo123");
  await page.getByRole("alertdialog").getByRole("button", { name: "Zmień hasło" }).click();
  await expect(page.getByText("Hasło zostało zmienione")).toBeVisible();

  await page.getByRole("button", { name: "Wyloguj" }).click();
  await signIn(page, { email: account.email, password: "NoweHaslo123" });
  await expect(page).toHaveURL(/#\/app/);
});
