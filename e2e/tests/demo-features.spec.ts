import { expect, test } from "@playwright/test";
import { createEventViaApi, decideViaApi, likeViaApi, registerViaApi, signIn } from "./helpers";

test("Should_OpenEventMap_When_ParticipantAccepted", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizator");
  const participant = await registerViaApi(request, "Uczestnik");
  const event = await createEventViaApi(request, organizer.token, { title: "Wieczór na Błoniach" });
  const { applicationId } = await likeViaApi(request, participant.token, event.id);
  await decideViaApi(request, organizer.token, applicationId, "Accepted");

  await signIn(page, participant);
  await expect(page.getByRole("heading", { name: "Jesteś na liście!" })).toBeVisible();

  await page.goto(`/#/app/map/${event.id}`);
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.getByText("Błonia, Kraków")).toBeVisible();
});
