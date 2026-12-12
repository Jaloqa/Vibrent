import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";
import { createEventViaApi, decideViaApi, likeViaApi, registerViaApi, signIn, type Account } from "./helpers";

async function openAs(browser: Browser, testInfo: TestInfo, account: Account): Promise<Page> {
  const context = await browser.newContext({ ...testInfo.project.use });
  const page = await context.newPage();
  await signIn(page, account);
  return page;
}

test("Should_ApplyAcceptAndWithdraw", async ({ page, request, browser }, testInfo) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Uczestnik");
  const event = await createEventViaApi(request, organizer.token, { capacity: 2 });

  await signIn(page, participant);
  await page.goto(`/#/app/meeting/${event.id}`);
  await page.getByRole("button", { name: "Chcę dołączyć" }).click();
  await expect(page.getByRole("status")).toContainText("Zgłoszenie wysłane");
  await expect(page.getByText("Oczekuje na akceptację")).toBeVisible();

  const organizerPage = await openAs(browser, testInfo, organizer);
  await organizerPage.goto(`/#/app/organize/${event.id}`);
  const pending = organizerPage.getByRole("region", { name: "Oczekujące" });
  await expect(pending.getByText(participant.displayName)).toBeVisible();
  await organizerPage.getByRole("button", { name: `Akceptuj: ${participant.displayName}` }).click();
  await expect(organizerPage.getByRole("status")).toContainText(`${participant.displayName} dołącza`);
  await expect(organizerPage.getByTestId("seats")).toContainText("1 wolne miejsce");

  await expect(page.getByRole("heading", { name: "Jesteś na liście!" })).toBeVisible();
  await page.getByRole("button", { name: "Zobacz wydarzenie" }).click();
  await expect(page.getByText("Zaakceptowane")).toBeVisible();
  await page.getByRole("button", { name: "Wycofaj zgłoszenie" }).click();
  await expect(page.getByRole("status")).toContainText("Zgłoszenie wycofane");

  await organizerPage.reload();
  await expect(organizerPage.getByTestId("seats")).toContainText("2 wolne miejsca");
  await expect(organizerPage.getByRole("region", { name: "Wycofane" }).getByText(participant.displayName)).toBeVisible();
});

test("Should_ShowMatchWithoutRedirectLoop_When_ApplicationListFails", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Petla");
  const event = await createEventViaApi(request, organizer.token);
  const { applicationId } = await likeViaApi(request, participant.token, event.id);
  await decideViaApi(request, organizer.token, applicationId, "Accepted");
  let listCalls = 0;
  await page.route("**/api/applications/mine?**", (route) => {
    listCalls++;
    return route.request().url().includes("status=Accepted") ? route.continue() : route.fulfill({ status: 500 });
  });

  await signIn(page, participant);

  await expect(page.getByRole("heading", { name: "Jesteś na liście!" })).toBeVisible();
  const settled = listCalls;
  await page.waitForTimeout(2000);
  expect(listCalls - settled).toBeLessThan(3);
});

test("Should_RejectApplication_And_NotifyApplicant", async ({ page, request, browser }, testInfo) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Odrzucony");
  const event = await createEventViaApi(request, organizer.token);
  await likeViaApi(request, participant.token, event.id);

  const organizerPage = await openAs(browser, testInfo, organizer);
  await organizerPage.goto(`/#/app/organize/${event.id}`);
  await organizerPage.getByRole("button", { name: `Profil: ${participant.displayName}` }).click();
  await expect(organizerPage.getByRole("dialog").getByRole("heading", { name: participant.displayName })).toBeVisible();
  await organizerPage.keyboard.press("Escape");
  await organizerPage.getByRole("button", { name: `Odrzuć: ${participant.displayName}` }).click();
  await expect(organizerPage.getByRole("region", { name: "Odrzucone" }).getByText(participant.displayName)).toBeVisible();

  await signIn(page, participant);
  await page.goto("/#/app/meetings/zgloszenia");
  await expect(page.getByRole("listitem", { name: event.title }).getByText("Odrzucone")).toBeVisible();
  await page.goto("/#/app/notifications");
  await expect(page.getByText("Zgłoszenie odrzucone")).toBeVisible();
});

test("Should_ShowNoFreeSeats_When_AcceptingBeyondCapacity", async ({ request, browser }, testInfo) => {
  const organizer = await registerViaApi(request, "Organizator");
  const first = await registerViaApi(request, "Pierwszy");
  const second = await registerViaApi(request, "Drugi");
  const event = await createEventViaApi(request, organizer.token, { capacity: 1 });
  await likeViaApi(request, first.token, event.id);
  await likeViaApi(request, second.token, event.id);

  const organizerPage = await openAs(browser, testInfo, organizer);
  await organizerPage.goto(`/#/app/organize/${event.id}`);
  await organizerPage.getByRole("button", { name: `Akceptuj: ${first.displayName}` }).click();
  await expect(organizerPage.getByText("Komplet uczestników")).toBeVisible();
  await organizerPage.getByRole("button", { name: `Akceptuj: ${second.displayName}` }).click();

  await expect(organizerPage.getByRole("status")).toContainText("Brak wolnych miejsc");
  await expect(organizerPage.getByRole("region", { name: "Oczekujące" }).getByText(second.displayName)).toBeVisible();
});

test("Should_WithdrawFromMyApplications", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Wycofujacy");
  const event = await createEventViaApi(request, organizer.token);
  await likeViaApi(request, participant.token, event.id);

  await signIn(page, participant);
  await page.goto("/#/app/meetings/zgloszenia");
  const item = page.getByRole("listitem", { name: event.title });
  await item.getByRole("button", { name: "Wycofaj zgłoszenie" }).click();
  await page.getByRole("button", { name: "Tak, wycofaj" }).click();

  await expect(item.getByText("Wycofane")).toBeVisible();
});

test("Should_ShowPendingApplicationsInOrganizerList", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Chetny");
  const event = await createEventViaApi(request, organizer.token);
  await likeViaApi(request, participant.token, event.id);

  await signIn(page, organizer);
  await page.goto("/#/app/meetings/organizuje");
  await expect(page.getByRole("button", { name: `${event.title} – panel organizatora` })).toContainText("1 nowe zgłoszenie");
  await page.goto("/#/app/notifications");
  await expect(page.getByText(`${participant.displayName} chce dołączyć do „${event.title}”.`)).toBeVisible();
});
