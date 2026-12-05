# Frontend API Integration Implementation Plan

**Goal:** Wire the UI prototype to the Vibrent API for every MVP feature, keep out-of-MVP features as local mocks, move user images to RustFS, run the frontend in Docker Compose and cover it with Vitest and Playwright tests.

**Architecture:** Screens in `frontend/src/screens` and `components` stay; all API, session and mapping code lives in `frontend/src/shared/api` and `frontend/src/features/<feature>`. `store.tsx` keeps only mock state (chat, notifications, map, reports, location, profile extras). API types are generated from `contracts/openapi.yaml`.

**Tech Stack:** React 19, Vite 8, TypeScript, Tailwind 4, openapi-typescript, openapi-fetch, Vitest, Playwright, nginx, Docker Compose.

**Spec:** `docs/specs/2026-12-05-frontend-api-integration.md`

## Global Constraints

- No backend or contract changes.
- Request and response types come only from the generated `frontend/src/shared/api/schema.ts`; no hand-written duplicates.
- API is reached under `/api` (Vite proxy in dev, nginx in Compose), prefix stripped. Media paths from the API (`/media/...`) are rendered as `/api/media/...`.
- Code, identifiers and commit messages in English, no comments, Conventional Commits, no AI attribution anywhere.
- Existing Polish UI copy stays; new UI copy is Polish.
- Mocked features are labelled in the UI as demo ("wersja demonstracyjna").
- Every new dependency is listed in `docs/STACK.md`.

## Review Focus

1. A stored token that expired or belongs to a blocked account: app must drop the session and show sign-in, not a blank screen (unit test in Task 1, e2e in Task 11).
2. API down or unreachable: every API action shows the connection message, no uncaught promise (unit test in Task 1).
3. Accepting the last seat after it was taken: organizer sees the no-free-seats message and the list refreshes (e2e in Task 11).
4. Uploading a non-image or oversized file as event image or avatar: `Media.UnsupportedImage` / validation message, form stays usable (e2e in Task 11).
5. Event date in the past or capacity below accepted count when editing: field-level validation message from the 400 response (unit test of field mapping in Task 1, e2e in Task 11).

---

### Task 1: Shared API layer and tooling

**Files:**
- Modify: `frontend/package.json` (deps `openapi-fetch`; devDeps `openapi-typescript`, `vitest`; scripts `api:types`, `test`, `typecheck`)
- Modify: `frontend/vite.config.ts` (dev and preview proxy `/api` → `http://localhost:8080`, rewrite strips `/api`; `test` config for Vitest, environment `node`)
- Create: `frontend/src/shared/api/schema.ts` (generated: `openapi-typescript ../contracts/openapi.yaml -o src/shared/api/schema.ts`)
- Create: `frontend/src/shared/api/client.ts`, `problems.ts`, `media.ts`, `useQuery.ts`
- Test: `frontend/src/shared/api/client.test.ts`, `problems.test.ts`, `media.test.ts`

**Interfaces:**
- Produces:
  - `api` (openapi-fetch client typed with `paths`, baseUrl `import.meta.env.VITE_API_BASE ?? "/api"`)
  - `configureAuth(handlers: { getToken: () => string | null; onUnauthorized: () => void }): void`
  - `class ApiError extends Error { kind: "problem" | "network"; status: number; code?: string; fieldErrors: Record<string, string[]> }`
  - `unwrap<T>(request: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T>` — throws `ApiError`; network `TypeError` → `kind: "network"`, `status: 0`
  - `problemMessage(error: unknown): string`, `fieldMessage(error: unknown, field: string): string | undefined` (field match is case-insensitive, `Title` ↔ `title`)
  - `mediaUrl(path: string | null | undefined): string | undefined`
  - `useQuery<T>(key: string | null, fetcher: () => Promise<T>): { data?: T; error?: unknown; loading: boolean; reload: () => void }`, `invalidate(prefix: string): void` (reloads every mounted query whose key starts with prefix)
  - `components["schemas"]` re-exported as `Schemas`

- [ ] **Step 1:** Install deps, generate schema, add proxy and Vitest config. Run `npm run typecheck`; expected: no errors.
- [ ] **Step 2: Write failing tests**
  - `client.test.ts`: `Should_SendBearerToken_When_TokenConfigured` (mock `fetch`, assert `Authorization: Bearer t1`); `Should_CallOnUnauthorized_When_ResponseIs401`; `Should_ThrowProblemErrorWithCode_When_ResponseIsProblem` (body `{status:409, code:"Event.NoFreeSeats"}` → `kind "problem"`, `code "Event.NoFreeSeats"`, `status 409`); `Should_ThrowNetworkError_When_FetchRejects` (`kind "network"`, `status 0`); `Should_MapValidationErrors_When_ResponseIs400` (`errors: {Title: ["x"]}` → `fieldErrors.Title`).
  - `problems.test.ts`: `Event.NoFreeSeats` → message containing "Brak wolnych miejsc"; network error → message containing "połączenia"; unknown code with `title` → title; `fieldMessage(err, "title")` returns first message of `Title`.
  - `media.test.ts`: `/media/events/a.jpg` → `/api/media/events/a.jpg`; `null` → `undefined`; absolute `https://…` unchanged.
- [ ] **Step 3:** Run `npm test`; expected: FAIL (modules missing).
- [ ] **Step 4:** Implement the produced interfaces. `problems.ts` holds a Polish message for every code in the backend `*Errors.cs` (`Application.*`, `Auth.*`, `Category.NotFound`, `Event.*`, `Media.*`, `Swipe.AlreadySwiped`, `User.*`) plus 401/403 fallbacks.
- [ ] **Step 5:** Run `npm test` and `npm run build`; expected: PASS, build succeeds.
- [ ] **Step 6:** Commit `feat: add typed API client generated from the contract`.

### Task 2: Session and authentication

**Files:**
- Create: `frontend/src/features/auth/session.ts`, `AuthProvider.tsx`, `session.test.ts`
- Modify: `frontend/src/App.tsx` (wrap in `AuthProvider`; guard `/app` by `status === "authenticated"`, `/admin` by `profile.role === "Admin"`), `screens/Landing.tsx` ("Zaloguj się" → `/login`), `screens/Onboarding.tsx` (step 0 calls `register`; new `/login` mode with email + password calling `login`), `components/Shell.tsx` (logout)

**Interfaces:**
- Consumes: `api`, `unwrap`, `configureAuth`, `problemMessage` (Task 1)
- Produces:
  - `readToken(): string | null`, `writeToken(token: string, expiresAt: string): void`, `clearToken(): void` (localStorage key `vibrent.session`; expired token read as `null`)
  - `useAuth(): { status: "loading" | "anonymous" | "authenticated"; profile?: Schemas["Profile"]; login(email: string, password: string): Promise<void>; register(input: Schemas["RegisterRequest"]): Promise<void>; logout(): void; refreshProfile(): Promise<void> }`
  - The mock store's `currentUserId` is set to `profile.id` on sign-in and to `null` on logout, so mock data keys on real user ids.

- [ ] **Step 1: Failing tests** (`session.test.ts`, fake `localStorage`): `Should_ReturnToken_When_NotExpired`; `Should_ReturnNull_When_Expired`; `Should_ReturnNull_When_StorageCorrupted`.
- [ ] **Step 2:** Run `npm test`; expected: FAIL.
- [ ] **Step 3:** Implement session and provider; provider loads `/users/me` on start when a token exists and clears it on 401.
- [ ] **Step 4:** Wire screens; sign-in errors use `problemMessage`, register field errors use `fieldMessage`.
- [ ] **Step 5:** `npm test`, `npm run build`; manual check against Compose: register, sign out, sign in, wrong password message. Expected: all work.
- [ ] **Step 6:** Commit `feat: sign in and register through the API`.

### Task 3: Categories and coordinates

**Files:**
- Create: `frontend/src/features/categories/categories.ts`, `useCategories.ts`, `categories.test.ts`
- Create: `frontend/src/features/location/coords.ts`, `coords.test.ts`
- Create: `frontend/public/categories/{imprezy,domowki,gry-planszowe,wspolne-wyjscia,sport}.jpg`

**Interfaces:**
- Produces:
  - `categoryStyle(id: string): { icon: LucideIconName; tint: string; text: string; dot: string; solid: string; photo: string }` keyed by the seeded GUIDs `019a9c40-0000-7000-8000-00000000000{1..5}`; unknown id → neutral slate style with `/categories/wspolne-wyjscia.jpg`
  - `useCategories(): { categories: Schemas["Category"][]; loading: boolean }` (cached after first load)
  - `MAP_ORIGIN = { lat: 50.0617, lng: 19.9373 }`, `toLatLng(p: { x: number; y: number }): { lat: number; lng: number }`, `toXY(p: { lat: number; lng: number }): { x: number; y: number }` — `x` metres east, `y` metres as used by the prototype map (sign taken from `MapView.tsx`)

- [ ] **Step 1: Failing tests:** `toXY(toLatLng({x: 120, y: -280}))` round-trips within 1 m; `toLatLng({x:0,y:0})` equals `MAP_ORIGIN`; 1000 m east ≈ +0.01398° lng; every seeded GUID has a distinct style; unknown GUID returns the neutral style.
- [ ] **Step 2:** `npm test`; expected FAIL. **Step 3:** implement. **Step 4:** `npm test`; expected PASS.
- [ ] **Step 5:** Commit `feat: add category presentation and map coordinates`.

### Task 4: Profile and avatar

**Files:**
- Create: `frontend/src/features/profile/api.ts`, `extras.ts`, `extras.test.ts`
- Create: `frontend/public/avatars/preset-{1..6}.jpg` (from `AVATAR_PRESETS`)
- Modify: `screens/Profile.tsx` (own profile and edit from `useAuth().profile`; avatar upload/remove; change password form; logout), `screens/Onboarding.tsx` (profile steps save `displayName`, `bio`, `city` via `updateProfile`; avatar preset fetched from `/avatars/…` and uploaded as a file), `components/ui.tsx` `Avatar` accepts URL from `mediaUrl`

**Interfaces:**
- Produces: `updateProfile(body: Schemas["UpdateProfileRequest"]): Promise<Schemas["Profile"]>`, `uploadAvatar(file: Blob): Promise<Schemas["Profile"]>`, `removeAvatar(): Promise<void>`, `changePassword(body: Schemas["ChangePasswordRequest"]): Promise<void>`; `readExtras(userId: string): ProfileExtras`, `writeExtras(userId: string, extras: ProfileExtras)` where `ProfileExtras = { birthYear?: number; showAge: boolean; styles: string[]; interests: string[]; hobbies: string[] }` (localStorage, demo)

- [ ] **Step 1: Failing test** `extras.test.ts`: defaults for unknown user; write/read round-trip per user id.
- [ ] **Step 2–4:** run, implement, pass.
- [ ] **Step 5:** Manual: edit profile, upload JPEG avatar (served from `/api/media/avatars/...`), upload `.txt` → "Nieobsługiwany format" message, change password with wrong current password → message.
- [ ] **Step 6:** Commit `feat: edit profile, avatar and password through the API`.

### Task 5: Events (create, edit, details, cancel, delete, image)

**Files:**
- Create: `frontend/src/features/events/api.ts`, `form.ts`, `form.test.ts`
- Modify: `screens/Create.tsx` (steps: category from `useCategories`, details with title, description, date and time, capacity 1–1000, optional image; place from `VENUES` or `PlacePicker` → `address` + `toLatLng`; edit mode `/app/create?edit=<id>` prefilled from `getEvent`), `screens/MeetingDetails.tsx` (from `getEvent`; organizer → link to Organizer; admin → cancel as admin), `components/cards.tsx` (card props from `FeedCard`/`Event`, photo `mediaUrl(imageUrl) ?? categoryStyle(categoryId).photo`)

**Interfaces:**
- Consumes: Tasks 1, 3
- Produces: `getEvent(id)`, `createEvent(body: Schemas["EventRequest"])`, `updateEvent(id, body)`, `cancelEvent(id)`, `deleteEvent(id)`, `uploadEventImage(id, file: Blob)`, `removeEventImage(id)`, `useMyEvents(page: number)`; query keys prefixed `events`; `toEventRequest(draft: EventDraft): Schemas["EventRequest"]` and `fromEvent(e: Schemas["Event"]): EventDraft` where `EventDraft = { categoryId: string; title: string; description: string; date: string; time: string; capacity: number; address: string; position: { x: number; y: number } }`

- [ ] **Step 1: Failing tests** (`form.test.ts`): `toEventRequest` builds ISO `startsAt` from local `date`+`time`, converts position with `toLatLng`, trims title; `fromEvent(…)` → `toEventRequest` round-trips; missing `extra` text is appended to description only when present.
- [ ] **Step 2–4:** run, implement, pass.
- [ ] **Step 5:** Manual: create event with image (image visible), edit capacity, cancel, delete event without applications, delete with applications → "ma zgłoszenia" message.
- [ ] **Step 6:** Commit `feat: create, edit and manage events through the API`.

### Task 6: Feed and swipes

**Files:**
- Create: `frontend/src/features/feed/useFeed.ts`
- Modify: `screens/Discover.tsx` (cards from `useFeed`; filters: one category or all, radius km with the mock position converted by `toLatLng`; empty state; error state with retry), `components/SwipeDeck.tsx` (`onSwipe(card, "Like" | "Dislike")`, buttons kept), `components/Dismissed.tsx` removed with its entry points

**Interfaces:**
- Produces: `useFeed(filters: { categoryId?: string; position?: { lat: number; lng: number }; radiusKm?: number }): { cards: Schemas["FeedCard"][]; loading: boolean; error?: unknown; swipe(card: Schemas["FeedCard"], decision: Schemas["SwipeDecision"]): Promise<Schemas["Swipe"]>; reload(): void }` — fetches next page with `nextCursor` when fewer than 3 cards remain; removes swiped card optimistically and restores it on error except `Swipe.AlreadySwiped`; `invalidate("applications")` after a like.

- [ ] **Step 1:** Implement; covered by e2e in Task 11 (`Should_RemoveCard_When_Disliked`, swipe-like flow).
- [ ] **Step 2:** `npm run build`; manual: like and dislike with buttons and gestures, filter by category.
- [ ] **Step 3:** Commit `feat: feed and swipes through the API`.

### Task 7: Applications, organizer panel, match and notifications

**Files:**
- Create: `frontend/src/features/applications/api.ts`, `match.ts`, `notifications.ts`, `match.test.ts`, `notifications.test.ts`
- Modify: `screens/Organizer.tsx` (event summary, applicants with profile preview, accept/reject, edit/cancel/delete actions), `screens/MyMeetings.tsx` (tabs "Organizuję" from `useMyEvents`, "Moje zgłoszenia" from `useMyApplications` with status badges and withdraw), `screens/Match.tsx` (route `/app/match/:eventId`), `App.tsx` match redirect from `useUnseenAcceptance`, `screens/Notifications.tsx`, `screens/UserProfile` part of `Profile.tsx` (applicant preview from application data)

**Interfaces:**
- Produces: `useEventApplications(eventId: string, status?: Schemas["ApplicationStatus"])`, `decideApplication(id: string, status: "Accepted" | "Rejected"): Promise<Schemas["ApplicationDecision"]>`, `useMyApplications(status?)`, `withdrawApplication(id: string)`; `unseenAcceptances(apps: Schemas["MyApplication"][], seen: string[]): Schemas["MyApplication"][]`, `readSeenMatches(userId)`, `markMatchSeen(userId, applicationId)`; `deriveNotifications(input: { myApplications: Schemas["MyApplication"][]; myEvents: Schemas["MyEvent"][] }): AppNotification[]` (accepted / rejected application → notification per application; event with `pendingApplications > 0` → one "nowe zgłoszenia" notification linking to `/app/organize/:id`)

- [ ] **Step 1: Failing tests:** `unseenAcceptances` returns only `Accepted` ones not in `seen`; withdrawn after accept is not returned; `deriveNotifications` yields one item per decided application and one per event with pending applications, none for `Pending` own applications.
- [ ] **Step 2–4:** run, implement, pass.
- [ ] **Step 5:** Manual with two accounts: like → pending on organizer list → accept → participant sees match screen once → withdraw frees a seat.
- [ ] **Step 6:** Commit `feat: applications and organizer panel through the API`.

### Task 8: Mocks on real ids and store cleanup

**Files:**
- Modify: `store.tsx` (drop actions now served by the API: `register`, `update_profile` fields kept in profile extras, `publish`, `send_request`, `cancel_request`, `accept`, `reject`, `cancel_meeting`, `dismiss`, `restore_*`, `simulate_request`, `advance_time`, `switch_user` → `set_current_user`; mock messages, notifications read state, reports, blocks, location and travel mode keyed by real ids), `screens/Chat.tsx`, `screens/MeetingMap.tsx`, `screens/Finished.tsx`, `components/ReportSheet.tsx`, `components/DemoPanel.tsx` (seed accounts quick sign-in through `login` with password `Demo1234!`; mock toggles), `components/Location.tsx`
- Delete: unused demo meetings/requests from `data/demo.ts` once nothing imports them; `screens/DesignSystem.tsx` stays

- [ ] **Step 1:** Each mock screen loads the real event (`getEvent`) and keeps its demo behaviour; a "wersja demonstracyjna" badge on Chat, MeetingMap, Notifications (mock part), ReportSheet, Finished rating.
- [ ] **Step 2:** `npm run typecheck && npm test && npm run build`; expected: clean.
- [ ] **Step 3:** Commit `refactor: keep only out-of-scope features as local mocks`.

### Task 9: Admin panel

**Files:**
- Create: `frontend/src/features/admin/api.ts`, `AdminScreen.tsx`
- Modify: `App.tsx` (route `/app/admin`), `components/Shell.tsx` (nav entry for admins)

**Interfaces:**
- Produces: `useAdminUsers(page: number, pageSize = 20)`, `blockUser(id)`, `unblockUser(id)`, `cancelEventAsAdmin(id)` (used by MeetingDetails from Task 5)

- [ ] **Step 1:** Implement the paged user list with block/unblock and error messages (`User.CannotBlockAdmin`).
- [ ] **Step 2:** `npm run build`; manual: grant admin via psql, block a user, that user's next request signs them out.
- [ ] **Step 3:** Commit `feat: admin panel for users and events`.

### Task 10: Demo seed with images in RustFS, and frontend in Docker Compose

**Files:**
- Create: `frontend/scripts/seed/seed.ts`, `frontend/scripts/seed/data.ts`, `frontend/scripts/seed/images/*.jpg` (user avatars and event photos from the prototype, `w=800`, `q=75`)
- Modify: `frontend/package.json` script `seed` (`node scripts/seed/seed.ts`, env `SEED_API_URL` default `http://localhost:8080`)
- Create: `frontend/Dockerfile` (node build → nginx), `frontend/nginx.conf` (SPA fallback, `location /api/` → `http://api:8080/`, `client_max_body_size 6m`), `frontend/.dockerignore`
- Modify: `docker-compose.yml` (service `web`, port `${WEB_PORT:-3000}:80`, depends on `api`), `.env.example` (`WEB_PORT=3000`)

**Interfaces:**
- Seed accounts: `ola|kuba|julia|tomek|marta|natalia|bartek@demo.vibrent.pl`, password `Demo1234!`, display names from `DEMO_USERS`; events from `DEMO_MEETINGS` with organizer, category mapping (pub/drink/impreza → Imprezy; znajomi/wspolny-czas → Domówki; gaming/bilard/kregle → Gry planszowe; kawa/spacer/kino/restauracja/miasto/other → Wspólne wyjścia; silownia/bieganie/rower → Sport), venue address and `toLatLng(venue)`, `startsAt` = now + 1–5 days, capacity 2–8; pending applications: Ola and Bartek like Kuba's event.

- [ ] **Step 1:** Implement seed (idempotent: `Auth.EmailTaken` → login; organizer with events in `/events/mine` → skip their events).
- [ ] **Step 2:** `docker compose up -d --build && (cd frontend && npm run seed)` twice; expected: second run creates nothing; `http://localhost:3000` shows seeded cards with images from `/api/media/events/...`.
- [ ] **Step 3:** Commit `feat: seed demo data with images stored in RustFS` and `chore: run the frontend in Docker Compose`.

### Task 11: End-to-end tests

**Files:**
- Create: `e2e/package.json` (`@playwright/test`, scripts `test`), `e2e/playwright.config.ts` (`baseURL` `E2E_BASE_URL` default `http://localhost:3000`, projects chromium desktop + Pixel 7, reporters list + junit `results/junit.xml`), `e2e/tests/helpers.ts`, `e2e/tests/*.spec.ts`, `e2e/fixtures/{event.jpg,not-an-image.txt}`
- Modify: `.gitignore` (`e2e/results/`, `e2e/test-results/`, `e2e/playwright-report/`)

**Interfaces:**
- `helpers.ts`: `uniqueEmail(prefix)`, `registerViaApi(request, prefix)` returning `{ email, password, token }`, `createEventViaApi(token, overrides)`, `signIn(page, email, password)`, `grantAdmin(email)` (runs `docker compose exec -T db psql …` from repo root).

Tests (each creates its own data):
- `auth.spec.ts`: `Should_RegisterAndLandOnFeed`, `Should_ShowInvalidCredentials_When_PasswordWrong`, `Should_SignOut_When_TokenInvalid` (corrupt stored token → sign-in screen).
- `events.spec.ts`: `Should_CreateEventWithImage_And_ServeImageFromStorage` (image request to `/api/media/events/` returns 200), `Should_ShowUnsupportedImage_When_FileIsNotImage`, `Should_ShowValidation_When_StartsAtInPast`, `Should_CancelAndDeleteOwnEvent`.
- `applications.spec.ts`: `Should_ApplyAcceptAndWithdraw` (main flow: organizer creates, participant likes via button, organizer accepts, participant sees match and accepted status, withdraws, organizer sees free seat again), `Should_RemoveCard_When_Disliked`, `Should_ShowNoFreeSeats_When_AcceptingBeyondCapacity` (capacity 1, two applicants).
- `profile.spec.ts`: `Should_UpdateProfileAndAvatar`, `Should_RejectWrongCurrentPassword`.
- `admin.spec.ts`: `Should_BlockUser_And_SignTheUserOut`.

- [ ] **Step 1:** Write the specs. **Step 2:** `docker compose up -d --build && cd e2e && npm ci && npx playwright install chromium && npm test`; expected: all PASS, `results/junit.xml` written.
- [ ] **Step 3:** Commit `test: add end-to-end tests for the main flows`.

### Task 12: Documentation

**Files:**
- Modify: `docs/STACK.md` (openapi-typescript, openapi-fetch, Vitest, nginx; REST client row filled), `CLAUDE.md` (frontend and e2e commands, seed, `api:types`), `README.md` (run the whole stack, demo accounts)

- [ ] **Step 1:** Update docs. **Step 2:** Commit `docs: document frontend integration, seed and e2e tests`.
