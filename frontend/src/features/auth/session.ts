const STORAGE_KEY = "vibrent.session";

interface StoredSession {
  token: string;
  expiresAt: string;
}

function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as StoredSession;
    return typeof session.token === "string" ? session : null;
  } catch {
    return null;
  }
}

export function readToken(): string | null {
  const session = readSession();
  return session && new Date(session.expiresAt).getTime() > Date.now() ? session.token : null;
}

export function readStoredToken(): string | null {
  return readSession()?.token ?? null;
}

export function writeToken(token: string, expiresAt: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, expiresAt } satisfies StoredSession));
  } catch {
    return;
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}
