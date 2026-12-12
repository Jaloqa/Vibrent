# Technology stack

Agreed stack for Vibrent (frontend, backend, infrastructure), aligned with the project domain description in `docs/articles/Vibrent-Opis-dziedziny-projektu.md`. Items marked TBD are not final yet.

## Infrastructure

| Technology | Purpose |
|---|---|
| Docker | Container images and isolated environments |
| Docker Compose | Running the whole system locally: API + database + object storage + frontend (nginx) |
| RustFS | S3-compatible object storage written in Rust (MinIO alternative), used for avatars and event images |
| GitHub Actions | CI on every pull request: backend build and tests, frontend type check, tests and build, API types in sync with the contract, end-to-end tests against Docker Compose |
| Mailpit | Local SMTP server with a web inbox (`http://localhost:8025`) that catches notification e-mails in Docker Compose |
| PostGIS (TBD) | Geospatial queries for the radius-based event feed, if plain lat/lng filtering is not enough |

## Frontend

| Technology | Purpose |
|---|---|
| React | Web frontend framework shared by the whole team |
| Vite | Build tool and dev server |
| TypeScript | Static typing; API types are generated from the OpenAPI contract |
| openapi-typescript | Generates `src/shared/api/schema.ts` from `contracts/openapi.yaml` (`npm run api:types`) |
| Tailwind CSS | Utility styling used by the UI prototype |
| openapi-fetch | Typed REST client on the generated schema: JWT attached by middleware, errors mapped to `ApiError` |
| nginx | Serves the built frontend in Docker Compose and proxies `/api` to the API |
| Responsive, mobile-first UI | Works on phones and desktop; swipe gestures with button fallback for accessibility |
| Leaflet + OpenStreetMap | Event map and picking the meeting place; tiles from `tile.openstreetmap.org` |
| @microsoft/signalr | Live chat messages and notification updates over WebSockets |

## Backend

| Technology | Purpose |
|---|---|
| .NET 10 | Runtime (LTS), Linux containers |
| Minimal APIs | HTTP endpoints without controllers, fits Vertical Slice |
| Vertical Slice | Each feature (`Auth`, `Users`, `Events`, `Feed`, `Swipes`, `Applications`, `Ratings`, `Reports`, `Chat`, `Notifications`, `Geocoding`, `Admin`) owns endpoint, handler, model and validation |
| MediatR 12.5.0 | Mediator pattern, CQRS, pipeline behaviors (last Apache-2.0 release, do not upgrade) |
| PostgreSQL | Relational database |
| EF Core + Npgsql | ORM for CRUD and schema migrations |
| Database transactions | Consistency of `AcceptedCount` vs `Capacity` when accepting or withdrawing applications concurrently |
| ASP.NET Core Identity `PasswordHasher` + JWT | Email + password authentication; only the Identity password hasher is used, users live in the domain `User` entity; JWT tokens issued by the API |
| RBAC | Role-based access control: User, Admin. Organizer is not a role: any user who owns an event organizes it |
| Optimistic concurrency (`xmin`) | Protects `AcceptedCount` and application status against concurrent updates; conflicts return 409 |
| FluentValidation | Server-side validation rules in separate classes, run in a MediatR pipeline behavior |
| Pagination | Offset or cursor-based pagination for list endpoints |
| AWSSDK.S3 | S3 client for RustFS (custom endpoint, path-style addressing): uploads, downloads and deletes of avatars and event images |
| SignalR | Real-time hub (`/hubs/realtime`) for event chat and notification pushes; JWT from the `access_token` query string |
| MailKit | Sends notification e-mails over SMTP from a background worker (outbox in the `Notifications` table) |
| OpenStreetMap Nominatim | Place names and address search, called by the API through `HttpClient` with caching and at most one request per second |
| Serilog | Structured logging |
| OpenAPI contract | Shared API specification agreed before implementation (`contracts/openapi.yaml`) |
| Swagger UI | API documentation and exploration served by the API |
| ENV | Configuration through `appsettings` and environment variables, secrets outside the code |

## Testing

| Technology | Purpose |
|---|---|
| xUnit | Unit and integration tests for .NET |
| Testcontainers | Real PostgreSQL (and RustFS) in Docker for integration tests |
| Moq | Mocks in .NET tests |
| Bogus | Realistic fake test data |
| Shouldly | Assertions (free FluentAssertions alternative) |
| Vitest | Unit tests for frontend logic (API client, error messages, form mapping, notifications) |
| Playwright | End-to-end UI tests on desktop and mobile viewports, run in the official Playwright Docker image against Docker Compose |
| JUnit XML | Test report format for CI |

## Considered for later (not in MVP)

| Technology | When it would make sense |
|---|---|
| Redis | Caching the event feed if performance requires it |
| Dapper | Complex read queries (e.g. the feed) if EF Core is not sufficient |
| Polly / `Microsoft.Extensions.Http.Resilience` | Resilience for outgoing HTTP once external services are added (maps, notifications) |
| Elastic APM | Distributed tracing and metrics if the system grows beyond a single API |
| API versioning (`Asp.Versioning`) | Parallel API versions once there are external clients (e.g. a mobile app) |
