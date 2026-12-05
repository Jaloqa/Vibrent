import { describe, expect, it } from "vitest";
import { mediaUrl } from "./media";

describe("mediaUrl", () => {
  it("Should_PrefixApiBase_When_PathIsMedia", () => {
    expect(mediaUrl("/media/events/a.jpg")).toBe("/api/media/events/a.jpg");
  });

  it("Should_ReturnUndefined_When_PathMissing", () => {
    expect(mediaUrl(null)).toBeUndefined();
    expect(mediaUrl(undefined)).toBeUndefined();
  });

  it("Should_KeepAbsoluteUrl_When_PathIsAbsolute", () => {
    expect(mediaUrl("https://cdn.test/a.jpg")).toBe("https://cdn.test/a.jpg");
  });
});
