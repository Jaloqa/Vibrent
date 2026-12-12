import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { DEMO_PASSWORD } from "../../src/features/demo/accounts.ts";
import { ADMIN, IMAGES_DIR, LIKES, SEED_USERS, seedEvents } from "./data.ts";

const API = process.env.SEED_API_URL ?? "http://localhost:8080";
const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));

interface Reply {
  status: number;
  body: any;
}

async function call(method: string, path: string, token?: string, body?: unknown): Promise<Reply> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData))
    headers["Content-Type"] = "application/json";
  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

function expectOk(reply: Reply, what: string) {
  if (reply.status >= 300)
    throw new Error(`${what}: HTTP ${reply.status} ${JSON.stringify(reply.body)}`);
  return reply.body;
}

async function account(email: string, displayName: string): Promise<string> {
  const registered = await call("POST", "/auth/register", undefined, {
    email,
    password: DEMO_PASSWORD,
    displayName,
  });
  if (registered.status === 201) return registered.body.accessToken;
  if (registered.body?.code !== "Auth.EmailTaken") expectOk(registered, `register ${email}`);
  return expectOk(
    await call("POST", "/auth/login", undefined, { email, password: DEMO_PASSWORD }),
    `login ${email}`,
  ).accessToken;
}

async function image(file: string): Promise<FormData> {
  const form = new FormData();
  form.append(
    "file",
    new Blob([await readFile(new URL(file, IMAGES_DIR))], { type: "image/jpeg" }),
    file,
  );
  return form;
}

async function waitForApi(): Promise<void> {
  const deadline = Date.now() + 120_000;
  for (;;) {
    try {
      if ((await fetch(`${API}/health`)).ok) return;
    } catch {}
    if (Date.now() > deadline) throw new Error(`API at ${API} did not become healthy in time`);
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }
}

function grantAdmin(email: string): boolean {
  const user = process.env.POSTGRES_USER ?? "vibrent";
  const db = process.env.POSTGRES_DB ?? "vibrent";
  try {
    execFileSync(
      "docker",
      [
        "compose",
        "exec",
        "-T",
        "db",
        "psql",
        "-U",
        user,
        "-d",
        db,
        "-q",
        "-c",
        `UPDATE "Users" SET "Role" = 'Admin' WHERE "Email" = '${email}';`,
      ],
      { cwd: REPO_ROOT, stdio: "ignore" },
    );
    return true;
  } catch {
    return false;
  }
}

await waitForApi();

const tokens = new Map<string, string>();
for (const user of SEED_USERS) {
  const token = await account(user.email, user.displayName);
  tokens.set(user.key, token);
  expectOk(
    await call("PUT", "/users/me", token, {
      displayName: user.displayName,
      bio: user.bio.slice(0, 500),
      city: "Kraków",
      birthDate: user.birthDate,
      showAge: user.showAge,
      styles: user.styles,
      interests: user.interests,
      hobbies: user.hobbies,
      favoriteCategoryIds: user.favoriteCategoryIds,
    }),
    `profile ${user.key}`,
  );
  const me = expectOk(await call("GET", "/users/me", token), `me ${user.key}`);
  if (!me.avatarUrl)
    expectOk(
      await call("PUT", "/users/me/avatar", token, await image(user.avatarFile)),
      `avatar ${user.key}`,
    );
  console.log(`user  ${user.email}`);
}

const eventIds = new Map<string, string>();
let created = 0;
for (const event of seedEvents()) {
  const token = tokens.get(event.organizer)!;
  const mine = expectOk(
    await call("GET", "/events/mine?pageSize=100", token),
    `events of ${event.organizer}`,
  );
  const existing = mine.items.find((e: { title: string }) => e.title === event.request.title);
  if (existing) {
    eventIds.set(event.key, existing.id);
    continue;
  }
  const saved = expectOk(await call("POST", "/events", token, event.request), `event ${event.key}`);
  expectOk(
    await call("PUT", `/events/${saved.id}/image`, token, await image(event.imageFile)),
    `image ${event.key}`,
  );
  eventIds.set(event.key, saved.id);
  created++;
  console.log(`event ${event.request.title}`);
}

const organizerOf = new Map(seedEvents().map((e) => [e.key, e.organizer]));
for (const like of LIKES) {
  const eventId = eventIds.get(like.event)!;
  const swipe = await call("POST", `/events/${eventId}/swipe`, tokens.get(like.user), {
    decision: "Like",
  });
  if (swipe.status >= 300 && swipe.body?.code !== "Swipe.AlreadySwiped")
    expectOk(swipe, `like ${like.user}`);
  if (!like.accept) continue;
  const organizerToken = tokens.get(organizerOf.get(like.event)!)!;
  const applications = expectOk(
    await call("GET", `/events/${eventId}/applications?pageSize=100`, organizerToken),
    "applications",
  );
  const applicant = SEED_USERS.find((u) => u.key === like.user)!;
  const application = applications.items.find(
    (a: { applicant: { displayName: string }; status: string }) =>
      a.applicant.displayName === applicant.displayName,
  );
  if (application?.status === "Pending")
    expectOk(
      await call("PATCH", `/applications/${application.id}`, organizerToken, {
        status: "Accepted",
      }),
      "accept",
    );
}

await account(ADMIN.email, ADMIN.displayName);
const grantsAdminItself = process.env.SEED_GRANT_ADMIN !== "false";
const adminGranted = grantsAdminItself && grantAdmin(ADMIN.email);

console.log(
  `\nSeed finished: ${SEED_USERS.length} users, ${created} new events (${eventIds.size} total).`,
);
console.log(`Demo password: ${DEMO_PASSWORD}`);
if (adminGranted) console.log(`Admin account: ${ADMIN.email}`);
else if (grantsAdminItself)
  console.log(
    `Admin role not granted automatically. Run from the repository root:\n  docker compose exec db psql -U vibrent -d vibrent -c "UPDATE \\"Users\\" SET \\"Role\\" = 'Admin' WHERE \\"Email\\" = '${ADMIN.email}';"`,
  );
