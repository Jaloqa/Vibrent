const STORAGE_KEY = "vibrent.session";

interface StoredSession {
  token: string;
  expiresAt: string;
}

export function readToken(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as StoredSession;
    if (typeof session.token !== "string") return null;
    return new Date(session.expiresAt).getTime() > Date.now() ? session.token : null;
  } catch {
    return null;
  }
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
