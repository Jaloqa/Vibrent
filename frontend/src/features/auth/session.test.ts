import { beforeEach, describe, expect, it } from "vitest";
import { clearToken, readToken, writeToken } from "./session";

class MemoryStorage {
  private items = new Map<string, string>();
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.items.set(key, value);
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    value: new MemoryStorage(),
    configurable: true,
  });
});

describe("session", () => {
  it("Should_ReturnToken_When_NotExpired", () => {
    writeToken("t1", new Date(Date.now() + 60_000).toISOString());

    expect(readToken()).toBe("t1");
  });

  it("Should_ReturnNull_When_Expired", () => {
    writeToken("t1", new Date(Date.now() - 1_000).toISOString());

    expect(readToken()).toBeNull();
  });

  it("Should_ReturnNull_When_StorageCorrupted", () => {
    localStorage.setItem("vibrent.session", "{not json");

    expect(readToken()).toBeNull();
  });

  it("Should_ReturnNull_When_Cleared", () => {
    writeToken("t1", new Date(Date.now() + 60_000).toISOString());

    clearToken();

    expect(readToken()).toBeNull();
  });
});
