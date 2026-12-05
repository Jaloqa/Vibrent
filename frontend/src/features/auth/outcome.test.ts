import { describe, expect, it } from "vitest";
import { ApiError } from "../../shared/api/client";
import { profileLoadFailure } from "./outcome";

describe("profileLoadFailure", () => {
  it("Should_SignOut_When_TokenRejected", () => {
    expect(profileLoadFailure(new ApiError({ kind: "problem", status: 401 }))).toBe("anonymous");
    expect(profileLoadFailure(new ApiError({ kind: "problem", status: 403 }))).toBe("anonymous");
  });

  it("Should_KeepSession_When_ServerUnavailable", () => {
    expect(profileLoadFailure(new ApiError({ kind: "network", status: 502 }))).toBe("unavailable");
    expect(profileLoadFailure(new ApiError({ kind: "problem", status: 500 }))).toBe("unavailable");
    expect(profileLoadFailure(new Error("boom"))).toBe("unavailable");
  });
});
