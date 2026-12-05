# Spięcie frontendu z API

## Cel

Prototyp UI (PR #8) działa wyłącznie na danych demo w pamięci przeglądarki. Na zaliczenie MVP frontend ma korzystać z prawdziwego API we wszystkim, co backend obsługuje, a funkcje, których backend nie ma (albo które są poza MVP), mają działać dalej jako mock. Całość ma być pokryta testami i uruchamialna lokalnie przez Docker Compose (API + baza + RustFS + frontend), zgodnie z wymaganiami pozafunkcjonalnymi z opisu dziedziny.

## Cele, poza zakresem, anty-cele

Cele:

- Wszystkie funkcje MVP z sekcji 2.2 opisu dziedziny działają na API: konta i profile (rejestracja, logowanie, wylogowanie, zmiana hasła, edycja profilu, zdjęcie), wydarzenia organizatora (tworzenie, edycja, anulowanie, usuwanie, lista własnych ze statusem i wolnymi miejscami), feed ze swipe, szczegóły wydarzenia, zgłoszenia (like, panel organizatora, akceptacja / odrzucenie, moje zgłoszenia, wycofanie).
- Panel administratora na istniejących endpointach (lista użytkowników, blokada, odblokowanie, anulowanie wydarzenia).
- Zdjęcia wydarzeń i awatary trafiają do RustFS przez API. Dane demonstracyjne (konta, wydarzenia, zdjęcia, zgłoszenia) są wgrywane skryptem seedującym przez API, więc po `docker compose up` aplikacja nie jest pusta.
- Czytelne komunikaty błędów API (brak miejsc, nieprawidłowe dane, problemy z połączeniem) na podstawie `code` z ProblemDetails.
- Testy: jednostkowe frontendu (Vitest) i end-to-end (Playwright) na pełnym stosie z Docker Compose.

Poza zakresem (zostają jako mock, oznaczone w UI jako wersja demonstracyjna):

- czat, powiadomienia, mapa i szacowanie czasu dojazdu, zgłaszanie nadużyć, blokowanie innych użytkowników przez użytkownika, oceny po spotkaniu, symulowana lokalizacja GPS, katalog miejsc (venues), cechy / zainteresowania / data urodzenia w profilu.

Anty-cele:

- Zmiany w kontrakcie API lub backendzie tylko po to, żeby dopasować go do prototypu. Frontend dostosowuje się do domeny backendu (wydarzenia z limitem miejsc, kategorie z bazy), nie odwrotnie.
- Mock udający dane z serwera w miejscu, gdzie serwer już je ma (np. przywracanie odrzuconych kart: dislike w backendzie jest trwały, więc tej funkcji nie udajemy, tylko ją usuwamy).

## Ograniczenia

- Stack z `docs/STACK.md`. Nowe zależności frontendu: `openapi-typescript` (generowanie typów z kontraktu, zapowiedziane w STACK.md), `openapi-fetch` (klient REST na wygenerowanych typach), `vitest` (testy jednostkowe), `@playwright/test` (e2e, już w stacku). STACK.md zostaje zaktualizowany.
- Typy żądań i odpowiedzi pochodzą wyłącznie z `contracts/openapi.yaml` (wygenerowany plik jest commitowany, skrypt `npm run api:types` go odświeża).
- API nie ma CORS. W trybie dev Vite proxy, w Docker Compose nginx, oba wystawiają API pod `/api` (prefiks obcinany). Adresy mediów z API (`/media/...`) są poprzedzane `/api` po stronie frontendu.
- Kod, identyfikatory i commity po angielsku, bez komentarzy (CLAUDE.md). Istniejący polski tekst UI zostaje.

## Rozważone podejścia

1. **Przepięcie w miejscu** — ekrany prototypu zostają, dane MVP z API, reducer tylko dla mocków. Najmniejszy diff, praca prototypu rozpoznawalna. Część logiki 1:1 (spotkanie z jednym uczestnikiem) i tak do przepisania.
2. Adapter API → stare typy `Meeting` / `JoinRequest` — najszybszy, ale łamie zasadę typów z kontraktu i gubi informacje (limit miejsc, kategorie). Odrzucony.
3. Nowa struktura `features/` z ekranami od nowa — najczystsza, ale największy diff i praktycznie przepisany prototyp.

**Wybrane: 1 z kodem API w `features/`** (decyzja użytkownika). Ekrany zostają w `screens/` i `components/`, cały nowy kod komunikacji z API, sesji i mapowania żyje w `src/shared/api` i `src/features/<feature>`; `store.tsx` zostaje tylko dla mocków.

## Projekt

### Struktura

```
frontend/src/
  shared/api/        schema.ts (generowany), client.ts, problems.ts, media.ts, useQuery.ts
  features/auth/     sesja (token w localStorage), AuthProvider, login, rejestracja, wylogowanie
  features/profile/  profil, edycja, awatar, zmiana hasła
  features/categories/  kategorie + prezentacja (ikona, kolor, zdjęcie zastępcze)
  features/feed/     feed z kursorem, swipe
  features/events/   szczegóły, tworzenie, edycja, anulowanie, usuwanie, zdjęcie, moje wydarzenia
  features/applications/  zgłoszenia do wydarzenia, decyzje, moje zgłoszenia, wycofanie
  features/admin/    użytkownicy, blokady, anulowanie wydarzeń, ekran admina
  features/location/ przeliczenie symulowanej pozycji x/y (metry od Rynku w Krakowie) na lat/lng i z powrotem
```

### Mapa ekranów

| Ekran | Dane | Mock |
|---|---|---|
| Landing, Onboarding | rejestracja i logowanie przez API; krok profilu zapisuje `displayName`, `bio`, `city`, awatar (plik albo preset wgrany jako plik) | data urodzenia, cechy, zainteresowania (lokalnie per id użytkownika) |
| Discover + SwipeDeck | `GET /events/feed` z kursorem, filtr kategorii i promienia (pozycja symulowana → lat/lng), `POST /events/{id}/swipe` | ETA liczone z odległości; zakładka „Pominięte” usunięta |
| MeetingDetails | `GET /events/{id}`, stan mojego zgłoszenia z `GET /applications/mine` | przyciski czatu i mapy prowadzą do ekranów demo |
| Create (tworzenie i edycja) | kategoria z API, miejsce z katalogu albo z mapy (adres + lat/lng), tytuł, opis, data i godzina, limit miejsc, zdjęcie → `POST/PUT /events`, `PUT /events/{id}/image` | katalog miejsc (venues) |
| MyMeetings | zakładki: moje wydarzenia (`/events/mine`) i moje zgłoszenia (`/applications/mine`) z wycofaniem | — |
| Organizer | wydarzenie, lista zgłoszeń z profilem chętnego, akceptuj / odrzuć, edytuj, anuluj, usuń | — |
| Match | pokazywany, gdy moje zgłoszenie zmieni się na `Accepted` i nie było jeszcze oglądane (lista obejrzanych w localStorage) | — |
| Finished | wydarzenie w stanie `Finished` | oceny |
| Chat, MeetingMap, Notifications, ReportSheet | — | lokalne, powiązane z prawdziwymi id wydarzeń i użytkowników; powiadomienia wyprowadzone z prawdziwych zgłoszeń + mockowe |
| Profile | `GET/PUT /users/me`, awatar, zmiana hasła, wylogowanie | cechy i zainteresowania |
| Admin (nowy) | `/admin/users` z paginacją, blokada / odblokowanie; anulowanie wydarzenia z ekranu szczegółów | — |
| DemoPanel | szybkie logowanie na konta z seeda | przełączniki mocków (błąd mapy, symulacja pozycji) |

Kategorie: UI pokazuje 5 kategorii z backendu (Imprezy, Domówki, Gry planszowe, Wspólne wyjścia, Sport). Prezentacja (ikona, kolor, zdjęcie zastępcze dla wydarzeń bez zdjęcia) jest mapowana po stałych GUID-ach z seeda migracji, z neutralnym wariantem dla nieznanej kategorii.

### Błędy

`problems.ts` tłumaczy `code` z ProblemDetails (`Event.NoFreeSeats`, `Auth.InvalidCredentials`, `Swipe.AlreadySwiped`, …) na polskie komunikaty, błędy walidacji (400 z `errors`) na komunikaty przy polach, a brak połączenia na komunikat o problemie z serwerem. Odpowiedź 401 kończy sesję i przenosi do logowania.

### Zdjęcia i RustFS

- Zdjęcia wydarzeń i awatary są wgrywane przez API do RustFS i wyświetlane z `/api/media/...`.
- Skrypt `npm run seed` (w `frontend/scripts/seed`) zakłada przez API konta demo z awatarami, wydarzenia z prototypu ze zdjęciami (przeliczone na kategorie, adresy i współrzędne backendu, daty w przyszłości) oraz przykładowe zgłoszenia. Zdjęcia są pobrane z Unsplash (licencja Unsplash), zmniejszone i zcommitowane w repo, więc seed nie potrzebuje internetu. Seed jest idempotentny (istniejące konto → logowanie, istniejące wydarzenia → pominięte).
- Zdjęcia zastępcze kategorii i presety awatarów są statycznymi plikami frontendu (`public/`), a nie linkami do Unsplash.
- Zdjęcia w częściach mockowych i na stronie powitalnej (katalog aktywności, miejsca) zostają linkami do Unsplash, bo nie są treścią użytkowników.

### Docker Compose

Nowa usługa `web`: obraz wielostopniowy (build Vite → nginx), nginx serwuje SPA i przekierowuje `/api/` do `api:8080`. Port `WEB_PORT` (domyślnie 3000) w `.env.example`.

### Testy

- Vitest: klient API (nagłówek JWT, 401, parsowanie ProblemDetails, błąd sieci), tłumaczenie kodów błędów, przeliczanie współrzędnych, prezentacja kategorii, wykrywanie nowych akceptacji (Match), wyprowadzanie powiadomień.
- Playwright (`e2e/`, osobny `package.json`, raport JUnit): na pełnym stosie z Compose. Scenariusze: rejestracja i logowanie (w tym błędne hasło), tworzenie wydarzenia ze zdjęciem (zdjęcie serwowane z RustFS), swipe like → organizator akceptuje → uczestnik widzi akceptację → wycofanie, dislike usuwa kartę z feedu, brak wolnych miejsc przy akceptacji, edycja profilu z awatarem, blokada konta przez admina (rola nadawana przez `docker compose exec db psql`).
- Backend: bez zmian, więc bez nowych testów backendu.

## Pozostawione wykonawcy

Wygląd nowych pól (data, godzina, limit miejsc, zdjęcie) i ekranu admina ma pasować do istniejących komponentów z `components/ui.tsx`. Szczegóły podziału hooków między feature'ami, dobór zdjęć demo i treść komunikatów błędów zostają do decyzji wykonawcy.
