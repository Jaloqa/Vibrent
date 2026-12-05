import { expect, test } from "@playwright/test";
import { createEventViaApi, decideViaApi, likeViaApi, registerViaApi, signIn } from "./helpers";

test("Should_OpenDemoChatAndMap_When_ParticipantAccepted", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Czatujacy");
  const event = await createEventViaApi(request, organizer.token, { title: "Wieczór z czatem" });
  const { applicationId } = await likeViaApi(request, participant.token, event.id);
  await decideViaApi(request, organizer.token, applicationId, "Accepted");

  await signIn(page, participant);
  await expect(page.getByRole("heading", { name: "Jesteś na liście!" })).toBeVisible();

  await page.goto(`/#/app/chat/${event.id}`);
  await expect(page.getByText("Czat demonstracyjny")).toBeVisible();
  await page.getByLabel("Wiadomość").fill("Do zobaczenia na miejscu!");
  await page.getByRole("button", { name: "Wyślij" }).click();
  await expect(page.getByRole("list", { name: "Wiadomości" })).toContainText("Do zobaczenia na miejscu!");

  await page.goto(`/#/app/map/${event.id}`);
  await expect(page.getByText("Mapa demonstracyjna")).toBeVisible();
  await expect(page.getByText("Błonia, Kraków")).toBeVisible();
});

test("Should_LockDemoChat_When_NotAccepted", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const stranger = await registerViaApi(request, "Obcy");
  const event = await createEventViaApi(request, organizer.token);

  await signIn(page, stranger);
  await page.goto(`/#/app/chat/${event.id}`);

  await expect(page.getByRole("heading", { name: "Czat jest dostępny po akceptacji" })).toBeVisible();
});
