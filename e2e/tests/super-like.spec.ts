import { expect, test } from "@playwright/test";
import { API_URL, createEventViaApi, likeViaApi, registerViaApi, signIn } from "./helpers";

const soon = () => new Date(Date.now() + 30 * 60 * 1000).toISOString();

test("Should_SendSuperLike_And_SpendOneFromDailyPool", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "SuperOrganizer");
  await createEventViaApi(request, organizer.token, { startsAt: soon() });
  const participant = await registerViaApi(request, "SuperLiker");
  await signIn(page, participant);
  await page.goto("/#/app");

  const deck = page.locator('[aria-roledescription="talia kart"]');
  const heading = deck.getByRole("heading", { level: 3 }).first();
  await expect(heading).toBeVisible();
  const title = (await heading.textContent())!.trim();
  await page.getByRole("button", { name: /Super Like.*Zostało dziś: 3/ }).click();
  await expect(page.getByRole("status")).toContainText("Super Like wysłany!");
  await expect(page.getByRole("button", { name: /Super Like.*Zostało dziś: 2/ })).toBeVisible();

  const response = await request.get(`${API_URL}/applications/mine`, {
    headers: { Authorization: `Bearer ${participant.token}` },
  });
  const { items } = (await response.json()) as {
    items: { eventTitle: string; status: string; isSuperLike: boolean }[];
  };
  expect(items).toContainEqual(
    expect.objectContaining({ eventTitle: title, status: "Pending", isSuperLike: true }),
  );
});

test("Should_ShowSuperLikeFirst_When_OrganizerReviewsApplications", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Host");
  const event = await createEventViaApi(request, organizer.token, { startsAt: soon() });
  const liker = await registerViaApi(request, "Zwykly");
  const superLiker = await registerViaApi(request, "Wyrozniony");
  await likeViaApi(request, liker.token, event.id);
  await likeViaApi(request, superLiker.token, event.id, "SuperLike");

  await signIn(page, organizer);
  await page.goto(`/#/app/organize/${event.id}`);

  const rows = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: /^Akceptuj:/ }) });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Wyrozniony");
  await expect(rows.first()).toContainText("Super Like");
  await expect(rows.nth(1)).not.toContainText("Super Like");
});
