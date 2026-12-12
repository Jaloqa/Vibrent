import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import {
  API_URL,
  createEventViaApi,
  decideViaApi,
  dateInput,
  getEventViaApi,
  inDays,
  likeViaApi,
  registerViaApi,
  signIn,
} from "./helpers";

const fixture = (name: string) => path.join(import.meta.dirname, "..", "fixtures", name);

async function fillDetails(page: Page, title: string, date: Date, image?: string) {
  await page.getByRole("radio", { name: "Sport" }).click();
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByLabel("Tytuł").fill(title);
  await page.getByLabel("Opis").fill("Spokojne bieganie po Błoniach, tempo konwersacyjne.");
  await page.getByLabel("Data").fill(dateInput(date));
  await page.getByLabel("Godzina").fill("18:30");
  await page.getByLabel("Limit miejsc").fill("5");
  if (image) await page.getByLabel("Wgraj zdjęcie wydarzenia").setInputFiles(fixture(image));
  await page.getByRole("button", { name: "Dalej" }).click();
}

async function pickMyLocation(page: Page, name: string) {
  await page.getByRole("button", { name: /Wskaż miejsce spotkania/ }).click();
  const sheet = page.getByRole("dialog", { name: "Miejsce spotkania" });
  await sheet.getByRole("button", { name: "Moja lokalizacja" }).click();
  await sheet.getByLabel("Nazwa miejsca").fill(name);
  await sheet.getByRole("button", { name: "Zapisz to miejsce" }).click();
  await expect(page.getByRole("button", { name: "Wybrane" })).toBeVisible();
}

async function createEventViaUi(page: Page, title: string, image?: string) {
  await page.goto("/#/app/create");
  await fillDetails(page, title, inDays(3), image);
  await pickMyLocation(page, "Wejście na Błonia");
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByRole("button", { name: "Opublikuj" }).click();
  await expect(page.getByRole("heading", { name: "Wydarzenie opublikowane!" })).toBeVisible();
}

async function findMyEvent(page: Page, token: string, title: string) {
  const response = await page.request.get(`${API_URL}/events/mine?pageSize=100`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const { items } = (await response.json()) as { items: { id: string; title: string }[] };
  const event = items.find((e) => e.title === title);
  expect(event).toBeDefined();
  return event!;
}

test("Should_CreateEventWithImage_And_ServeImageFromStorage", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizer");
  await signIn(page, organizer);

  await createEventViaUi(page, "Bieganie z obrazkiem", "event.jpg");

  const { id } = await findMyEvent(page, organizer.token, "Bieganie z obrazkiem");
  const event = (await (await getEventViaApi(request, organizer.token, id)).json()) as {
    imageUrl: string;
    capacity: number;
  };
  expect(event.capacity).toBe(5);
  expect(event.imageUrl).toMatch(/^\/media\/events\//);
  const image = await page.request.get(`/api${event.imageUrl}`);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/jpeg");

  await page.goto(`/#/app/meeting/${id}`);
  await expect(page.getByRole("heading", { name: "Bieganie z obrazkiem", level: 1 }).first()).toBeVisible();
  await expect(page.locator(`img[src="/api${event.imageUrl}"]`)).toBeVisible();
});

test("Should_ShowUnsupportedImage_When_EventImageIsNotImage", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizer");
  await signIn(page, organizer);

  await createEventViaUi(page, "Bieganie bez obrazka", "not-an-image.txt");

  await expect(page.getByRole("status")).toContainText("Nieobsługiwany format zdjęcia");
});

test("Should_ShowValidation_When_StartsAtInPast", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizer");
  await signIn(page, organizer);

  await page.goto("/#/app/create");
  await fillDetails(page, "Bieganie wczoraj", inDays(-1));

  await expect(page.getByRole("alert").first()).toContainText("Data i godzina muszą być w przyszłości");
});

test("Should_EditEvent", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizer");
  const event = await createEventViaApi(request, organizer.token);
  await signIn(page, organizer);

  await page.goto(`/#/app/event/${event.id}/edit`);
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByLabel("Tytuł").fill("Zmieniony tytuł");
  await page.getByLabel("Limit miejsc").fill("10");
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(page.getByRole("status")).toContainText("Zmiany zapisane");

  const updated = (await (await getEventViaApi(request, organizer.token, event.id)).json()) as {
    title: string;
    capacity: number;
  };
  expect(updated).toMatchObject({ title: "Zmieniony tytuł", capacity: 10 });
});

test("Should_ShowCapacityError_When_LimitBelowAcceptedParticipants", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizer");
  const event = await createEventViaApi(request, organizer.token, { capacity: 3 });
  for (const name of ["Pierwsza", "Druga"]) {
    const participant = await registerViaApi(request, name);
    const { applicationId } = await likeViaApi(request, participant.token, event.id);
    await decideViaApi(request, organizer.token, applicationId, "Accepted");
  }
  await signIn(page, organizer);

  await page.goto(`/#/app/event/${event.id}/edit`);
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByLabel("Limit miejsc").fill("1");
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByRole("button", { name: "Dalej" }).click();
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();

  await expect(page.getByLabel("Limit miejsc")).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("Limit miejsc nie może być mniejszy niż liczba zaakceptowanych");
});

test("Should_CancelAndDeleteOwnEvent", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizer");
  const toCancel = await createEventViaApi(request, organizer.token);
  const toDelete = await createEventViaApi(request, organizer.token);
  await signIn(page, organizer);

  await page.goto(`/#/app/meeting/${toCancel.id}`);
  await page.getByRole("button", { name: "Odwołaj", exact: true }).click();
  await page.getByRole("button", { name: "Tak, odwołaj" }).click();
  await expect(page.getByText("Odwołane").first()).toBeVisible();

  await page.goto(`/#/app/meeting/${toDelete.id}`);
  await page.getByRole("button", { name: "Usuń", exact: true }).click();
  await page.getByRole("button", { name: "Tak, usuń" }).click();
  await expect(page.getByRole("status")).toContainText("Wydarzenie zostało usunięte");
  expect((await getEventViaApi(request, organizer.token, toDelete.id)).status()).toBe(404);
});

test("Should_ShowHasApplications_When_DeletingEventWithApplications", async ({ page, request }) => {
  const organizer = await registerViaApi(request, "Organizer");
  const participant = await registerViaApi(request, "Participant");
  const event = await createEventViaApi(request, organizer.token);
  await likeViaApi(request, participant.token, event.id);
  await signIn(page, organizer);

  await page.goto(`/#/app/meeting/${event.id}`);
  await page.getByRole("button", { name: "Usuń", exact: true }).click();
  await page.getByRole("button", { name: "Tak, usuń" }).click();

  await expect(page.getByRole("status")).toContainText("Nie można usunąć wydarzenia, które ma zgłoszenia");
});
