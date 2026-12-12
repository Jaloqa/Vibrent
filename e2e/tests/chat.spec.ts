import { expect, test } from "@playwright/test";
import { createEventViaApi, decideViaApi, likeViaApi, registerViaApi, signIn } from "./helpers";

test("Should_DeliverChatMessagesLive_When_OrganizerAndParticipantTalk", async ({
  browser,
  request,
}) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Czatujacy");
  const event = await createEventViaApi(request, organizer.token, { title: "Wieczór z czatem" });
  const { applicationId } = await likeViaApi(request, participant.token, event.id);
  await decideViaApi(request, organizer.token, applicationId, "Accepted");

  const organizerContext = await browser.newContext();
  const participantContext = await browser.newContext();
  const organizerPage = await organizerContext.newPage();
  const participantPage = await participantContext.newPage();
  await signIn(organizerPage, organizer);
  await signIn(participantPage, participant);
  await organizerPage.goto(`/#/app/chat/${event.id}`);
  await participantPage.goto(`/#/app/chat/${event.id}`);
  await expect(organizerPage.getByText("Napisz pierwszą wiadomość do grupy.")).toBeVisible();
  await expect(participantPage.getByText("Napisz pierwszą wiadomość do grupy.")).toBeVisible();

  await participantPage.getByLabel("Wiadomość").fill("Do zobaczenia na miejscu!");
  await participantPage.getByRole("button", { name: "Wyślij" }).click();

  const organizerMessages = organizerPage.getByRole("list", { name: "Wiadomości" });
  await expect(organizerMessages).toContainText("Do zobaczenia na miejscu!");
  await expect(organizerMessages).toContainText("Czatujacy");

  await organizerPage.getByLabel("Wiadomość").fill("Czekam przy wejściu");
  await organizerPage.getByRole("button", { name: "Wyślij" }).click();
  await expect(participantPage.getByRole("list", { name: "Wiadomości" })).toContainText(
    "Czekam przy wejściu",
  );

  await participantPage.reload();
  await expect(participantPage.getByRole("list", { name: "Wiadomości" })).toContainText(
    "Do zobaczenia na miejscu!",
  );

  await organizerContext.close();
  await participantContext.close();
});

test("Should_LockChat_When_NotAccepted", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const stranger = await registerViaApi(request, "Obcy");
  const event = await createEventViaApi(request, organizer.token);

  await signIn(page, stranger);
  await page.goto(`/#/app/chat/${event.id}`);

  await expect(page.getByRole("heading", { name: "Czat jest dostępny po akceptacji" })).toBeVisible();
});
