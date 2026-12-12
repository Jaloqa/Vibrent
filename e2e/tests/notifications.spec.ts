import { expect, test, type APIRequestContext } from "@playwright/test";
import { createEventViaApi, decideViaApi, likeViaApi, registerViaApi, signIn } from "./helpers";

const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025";

async function subjectsSentTo(request: APIRequestContext, email: string): Promise<string[]> {
  const response = await request.get(`${MAILPIT_URL}/api/v1/search`, {
    params: { query: `to:"${email}"` },
  });
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { messages: { Subject: string }[] };
  return body.messages.map((m) => m.Subject);
}

test("Should_ShowNotificationLive_When_SomeoneApplies", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Chetna");
  const event = await createEventViaApi(request, organizer.token, { title: "Spacer po Plantach" });

  await signIn(page, organizer);
  await page.goto("/#/app/notifications");
  await expect(page.getByRole("heading", { name: "Brak powiadomień" })).toBeVisible();

  await likeViaApi(request, participant.token, event.id);

  await expect(page.getByText("Chetna chce dołączyć do „Spacer po Plantach”.")).toBeVisible();
  await page.getByText("Chetna chce dołączyć do „Spacer po Plantach”.").click();
  await expect(page).toHaveURL(new RegExp(`/app/organize/${event.id}`));
});

test("Should_SendEmail_When_OrganizerAcceptsApplication", async ({ request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Przyjeta");
  const event = await createEventViaApi(request, organizer.token, { title: "Kawa na Kazimierzu" });
  const { applicationId } = await likeViaApi(request, participant.token, event.id);

  await decideViaApi(request, organizer.token, applicationId, "Accepted");

  await expect
    .poll(() => subjectsSentTo(request, participant.email), { timeout: 30_000 })
    .toContain("Jesteś na liście: Kawa na Kazimierzu");
  await expect
    .poll(() => subjectsSentTo(request, organizer.email), { timeout: 30_000 })
    .toContain("Nowe zgłoszenie: Kawa na Kazimierzu");
});
