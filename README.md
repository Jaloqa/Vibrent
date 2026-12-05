# Vibrent

A web app for joining social events by swiping event cards. Organizers accept or reject applicants, admins moderate accounts and events. The domain description (in Polish) is in [docs/articles/Vibrent-Opis-dziedziny-projektu.md](docs/articles/Vibrent-Opis-dziedziny-projektu.md); the stack is in [docs/STACK.md](docs/STACK.md).

## Run everything

Requirements: Docker with Compose, and Node.js 24 for the seed and the tests.

```
cp .env.example .env
docker compose up -d --build
cd frontend && npm install && npm run seed
```

| Service | URL |
|---|---|
| Web app | http://localhost:3000 |
| API and Swagger UI | http://localhost:8080/swagger |
| RustFS console | http://localhost:9001 |
| PostgreSQL | localhost:5433 |

## Demo accounts

`npm run seed` creates accounts, events with images stored in RustFS and sample applications through the API. Running it again changes nothing. All accounts use the password `Demo1234!`:

| Account | Scenario |
|---|---|
| `ola@demo.vibrent.pl` | Browses events, waits for Kuba's decision |
| `kuba@demo.vibrent.pl` | Organizer with pending applications |
| `tomek@demo.vibrent.pl` | Organizer with an accepted participant |
| `marta@demo.vibrent.pl` | Accepted to Tomek's event |
| `admin@demo.vibrent.pl` | Admin panel: blocking accounts, cancelling events |

The "Demo" button in the app switches between these accounts. It is shown when the frontend is built with `VITE_DEMO=true` (the Compose default in `.env.example`); set it to `false` for anything other than a local demo.

## What is real and what is a demo

Accounts, profiles with avatars, events with images, the feed with swipes, applications, the organizer panel and the admin panel use the API. Features outside the MVP are simulated in the browser and marked as demo: the map and travel times, event chat, ratings, reports and the user's location.

## Tests

```
cd backend && dotnet test --logger junit
cd frontend && npm test
cd e2e && npm ci && npm run test:docker
```

The end-to-end tests run against the Compose stack in the official Playwright Docker image (desktop and mobile viewports) and write a JUnit report to `e2e/results/junit.xml`.
