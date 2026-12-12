# Vibrent

A web app for joining social events by swiping event cards. Organizers accept or reject applicants, admins moderate accounts and events. The domain description (in Polish) is in [docs/articles/Vibrent-Opis-dziedziny-projektu.md](docs/articles/Vibrent-Opis-dziedziny-projektu.md); the stack is in [docs/STACK.md](docs/STACK.md).

## Run everything

Requirements: Docker with Compose. Node.js 24 is needed only for frontend development and the end-to-end tests.

```
cp .env.example .env
docker compose up -d --build --wait
docker compose run --rm seed
```

`docker compose run --rm seed` fills the database with demo data through the API and grants the admin role. With Node.js installed, `cd frontend && npm install && npm run seed` does the same. To start from an empty database, run `docker compose down -v`.

If a port is already taken on your machine, change `WEB_PORT`, `API_PORT`, `DB_PORT`, `RUSTFS_PORT` or `RUSTFS_CONSOLE_PORT` in `.env`.

| Service | URL |
|---|---|
| Web app | http://localhost:3000 |
| API and Swagger UI | http://localhost:8080/swagger |
| RustFS console | http://localhost:9001 |
| PostgreSQL | localhost:5433 |

## Default local credentials

These come from `.env.example` and are meant only for running the app on your own machine. Change them in `.env` anywhere else; `.env` is git-ignored.

| What | Login | Password / key |
|---|---|---|
| PostgreSQL (database `vibrent`, `localhost:5433`) | `vibrent` | `vibrent` |
| RustFS console (http://localhost:9001) | `vibrent` | `change-me-rustfs-secret` |
| Demo accounts in the app (see below) | e.g. `kuba@demo.vibrent.pl` | `Demo1234!` |
| Admin in the app, created by the seed | `admin@demo.vibrent.pl` | `Demo1234!` |
| Admin created by the end-to-end tests | `admin@e2e.vibrent.pl` | `Admin1234!` |

The API signs its tokens with `JWT_SIGNING_KEY` from `.env`; changing it signs everyone out. There is no admin sign-up: to make any account an admin, run the query below and sign in again.

```
docker compose exec db psql -U vibrent -d vibrent -c "UPDATE \"Users\" SET \"Role\" = 'Admin' WHERE \"Email\" = '<email>';"
```

## Demo accounts

The seed creates accounts, events with images stored in RustFS and sample applications through the API. Running it again changes nothing. All accounts use the password `Demo1234!`:

| Account | Scenario |
|---|---|
| `ola@demo.vibrent.pl` | Browses events, waits for Kuba's decision |
| `kuba@demo.vibrent.pl` | Organizer with pending applications |
| `tomek@demo.vibrent.pl` | Organizer with an accepted participant |
| `marta@demo.vibrent.pl` | Accepted to Tomek's event |
| `admin@demo.vibrent.pl` | Admin panel: blocking accounts, cancelling events |

## Features

Everything in the app is served by the API: accounts and profiles with avatars and interests, events with images, the feed with likes and Super Likes (three per 24 hours, shown first to the organizer), applications, the organizer and admin panels, ratings after events, reports and blocking, live event chat, notifications in the app, live and by e-mail (including reminders before an event), and place search on the map. The browser keeps only the device's GPS position and travel mode.

Notification e-mails are caught by Mailpit in Docker Compose: open `http://localhost:8025`. Place names and address search use OpenStreetMap Nominatim through the API; set `GEOCODING_CONTACT_EMAIL` to your address as its usage policy asks.

## Tests

```
cd backend && dotnet test --logger junit
cd frontend && npm test
cd e2e && npm ci && npm run test:docker
```

The end-to-end tests run against the Compose stack in the official Playwright Docker image (desktop and mobile viewports) and write a JUnit report to `e2e/results/junit.xml`.

GitHub Actions (`.github/workflows/ci.yml`) runs all of these on every pull request, and also checks that `frontend/src/shared/api/schema.ts` matches `contracts/openapi.yaml`.
