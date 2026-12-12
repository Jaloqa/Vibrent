import { ApiError } from "./client";

const CODE_MESSAGES: Record<string, string> = {
  "Application.CannotWithdraw": "Tego zgłoszenia nie można już wycofać.",
  "Application.NotApplicant": "Tylko autor zgłoszenia może je wycofać.",
  "Application.NotFound": "Nie znaleziono zgłoszenia.",
  "Application.NotPending": "To zgłoszenie zostało już rozpatrzone.",
  "Auth.EmailTaken": "Konto z tym adresem e-mail już istnieje.",
  "Auth.InvalidCredentials": "Nieprawidłowy e-mail lub hasło.",
  "Auth.InvalidCurrentPassword": "Obecne hasło jest nieprawidłowe.",
  "Auth.UserBlocked": "To konto zostało zablokowane.",
  "Category.NotFound": "Wybrana kategoria nie istnieje.",
  "Chat.EventCancelled": "Wydarzenie zostało odwołane – czat jest tylko do odczytu.",
  "Chat.NotParticipant": "Czat jest dostępny tylko dla organizatora i zaakceptowanych uczestników.",
  "Event.Cancelled": "To wydarzenie zostało odwołane.",
  "Event.CapacityBelowAccepted":
    "Limit miejsc nie może być mniejszy niż liczba zaakceptowanych uczestników.",
  "Event.Finished": "To wydarzenie już się odbyło.",
  "Event.HasApplications":
    "Nie można usunąć wydarzenia, które ma zgłoszenia. Zamiast tego możesz je odwołać.",
  "Event.NoFreeSeats": "Brak wolnych miejsc w tym wydarzeniu.",
  "Event.NotFound": "Nie znaleziono wydarzenia.",
  "Event.NotOrganizer": "Tylko organizator może zarządzać tym wydarzeniem.",
  "Event.OwnEvent": "Nie możesz zgłosić się na własne wydarzenie.",
  "Media.NotFound": "Nie znaleziono pliku.",
  "Rating.AlreadyRated": "Ta osoba ma już Twoją ocenę za to wydarzenie.",
  "Rating.CannotRateSelf": "Nie możesz ocenić samego siebie.",
  "Rating.EventCancelled": "Odwołanego wydarzenia nie można ocenić.",
  "Rating.EventNotFinished": "Ocenić można dopiero po rozpoczęciu wydarzenia.",
  "Rating.NotAttendee": "Oceniać mogą tylko organizator i zaakceptowani uczestnicy.",
  "Rating.WindowClosed": "Czas na wystawienie ocen minął (14 dni od wydarzenia).",
  "Report.AlreadyClosed": "To zgłoszenie zostało już zamknięte.",
  "Report.AlreadyReported":
    "Twoje zgłoszenie w tej sprawie jest już w weryfikacji. Można wysłać tylko jedno naraz.",
  "Report.CannotReportSelf": "Nie możesz zgłosić siebie ani własnego wydarzenia.",
  "Report.NotFound": "Nie znaleziono zgłoszenia do moderacji.",
  "Media.UnsupportedImage":
    "Nieobsługiwany format zdjęcia. Wybierz plik JPEG, PNG lub WebP do 5 MB.",
  "Swipe.AlreadySwiped": "To wydarzenie zostało już ocenione.",
  "Swipe.SuperLikeLimitReached":
    "Dzisiejsze Super Like zostały wykorzystane. Kolejne będą dostępne jutro.",
  "User.CannotBlockAdmin": "Nie można zablokować administratora.",
  "User.CannotBlockSelf": "Nie możesz zablokować samego siebie.",
  "User.NotFound": "Nie znaleziono użytkownika.",
};

const STATUS_MESSAGES: Record<number, string> = {
  0: "Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.",
  400: "Nieprawidłowe dane. Popraw zaznaczone pola i spróbuj ponownie.",
  401: "Sesja wygasła. Zaloguj się ponownie.",
  403: "Nie masz uprawnień do tej operacji.",
  404: "Nie znaleziono.",
  409: "Ktoś właśnie zmienił te dane. Odśwież widok i spróbuj ponownie.",
  413: "Plik jest za duży. Maksymalny rozmiar to 5 MB.",
  429: "Za dużo prób w krótkim czasie. Odczekaj chwilę i spróbuj ponownie.",
};

const GENERIC_MESSAGE = "Coś poszło nie tak. Spróbuj ponownie.";
const SERVER_MESSAGE = "Serwer ma chwilowy problem. Spróbuj ponownie za chwilę.";

export function problemMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_MESSAGE;
  if (error.kind === "network") return STATUS_MESSAGES[0];
  if (error.code && CODE_MESSAGES[error.code]) return CODE_MESSAGES[error.code];
  if (error.code && error.title) return error.title;
  const fileError = fieldMessage(error, "file");
  if (fileError) return fileError;
  if (error.status >= 500) return SERVER_MESSAGE;
  return STATUS_MESSAGES[error.status] ?? GENERIC_MESSAGE;
}

const FIELD_MESSAGES: Record<string, string> = {
  email: "Podaj poprawny adres e-mail (maks. 256 znaków).",
  password: "Hasło musi mieć od 8 do 128 znaków.",
  currentpassword: "Podaj obecne hasło.",
  newpassword: "Nowe hasło musi mieć od 8 do 128 znaków i różnić się od obecnego.",
  displayname: "Podaj imię lub pseudonim (maks. 50 znaków).",
  bio: "Opis może mieć maks. 500 znaków.",
  city: "Nazwa miasta może mieć maks. 100 znaków.",
  categoryid: "Wybierz kategorię.",
  title: "Podaj tytuł (maks. 100 znaków).",
  description: "Podaj opis (maks. 2000 znaków).",
  startsat: "Data i godzina muszą być w przyszłości.",
  address: "Podaj adres (maks. 200 znaków).",
  latitude: "Wybierz miejsce na mapie.",
  longitude: "Wybierz miejsce na mapie.",
  capacity: "Limit miejsc musi wynosić od 1 do 1000.",
  file: "Wybierz zdjęcie JPEG, PNG lub WebP do 5 MB.",
};

export function fieldMessage(error: unknown, field: string): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const name = field.toLowerCase();
  const key = Object.keys(error.fieldErrors).find((k) => k.toLowerCase() === name);
  if (!key) return undefined;
  return FIELD_MESSAGES[name] ?? error.fieldErrors[key][0];
}
