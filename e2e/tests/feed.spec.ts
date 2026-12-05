import { expect, test, type Page } from "@playwright/test";
import { API_URL, CATEGORY, createEventViaApi, registerViaApi, signIn } from "./helpers";

const soon = () => new Date(Date.now() + 20 * 60 * 1000).toISOString();

const deck = (page: Page) => page.locator('[aria-roledescription="talia kart"]');

async function topCardTitle(page: Page) {
  const heading = deck(page).getByRole("heading", { level: 3 }).first();
  await expect(heading).toBeVisible();
  return (await heading.textContent())!.trim();
}

test.beforeEach(async ({ request }) => {
  const organizer = await registerViaApi(request, "FeedOrganizer");
  await createEventViaApi(request, organizer.token, { startsAt: soon() });
  await createEventViaApi(request, organizer.token, { startsAt: soon(), categoryId: CATEGORY.parties });
});

test("Should_RemoveCard_When_Disliked", async ({ page, request }) => {
  const participant = await registerViaApi(request, "Swiper");
  await signIn(page, participant);
  await page.goto("/#/app");

  const title = await topCardTitle(page);
  await page.getByRole("button", { name: "Odrzuć – pomiń propozycję" }).click();
  await expect(page.getByRole("status")).toContainText("Pominięto wydarzenie");

  await page.reload();
  await expect(deck(page).getByRole("heading", { level: 3 }).first()).toBeVisible();
  await expect(deck(page).getByRole("heading", { level: 3, name: title, exact: true })).toHaveCount(0);
});

test("Should_CreatePendingApplication_When_Liked", async ({ page, request }) => {
  const participant = await registerViaApi(request, "Liker");
  await signIn(page, participant);
  await page.goto("/#/app");

  const title = await topCardTitle(page);
  await page.getByRole("button", { name: "Chcę dołączyć" }).click();
  await expect(page.getByRole("status")).toContainText("Zgłoszenie wysłane");

  const response = await request.get(`${API_URL}/applications/mine`, {
    headers: { Authorization: `Bearer ${participant.token}` },
  });
  const { items } = (await response.json()) as { items: { eventTitle: string; status: string }[] };
  expect(items).toContainEqual(expect.objectContaining({ eventTitle: title, status: "Pending" }));
});

test("Should_ShowOnlySelectedCategory_When_CategoryChosen", async ({ page, request }) => {
  const participant = await registerViaApi(request, "Filter");
  await signIn(page, participant);
  await page.goto("/#/app");

  await page.getByRole("group", { name: "Kategoria" }).getByRole("button", { name: "Imprezy" }).click();

  await expect(deck(page).getByRole("heading", { level: 3 }).first()).toBeVisible();
  await expect(deck(page).getByText("Imprezy", { exact: true }).first()).toBeVisible();
  await expect(deck(page).getByText("Sport", { exact: true })).toHaveCount(0);
});

test("Should_OpenDetails_When_CardInfoClicked", async ({ page, request }) => {
  const participant = await registerViaApi(request, "Viewer");
  await signIn(page, participant);
  await page.goto("/#/app");

  const title = await topCardTitle(page);
  await page.getByRole("button", { name: "Szczegóły propozycji" }).click();

  await expect(page).toHaveURL(/#\/app\/meeting\//);
  await expect(page.getByRole("heading", { name: title, level: 1 }).first()).toBeVisible();
});
