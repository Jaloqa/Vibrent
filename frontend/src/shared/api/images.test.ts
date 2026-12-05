import { describe, expect, it } from "vitest";
import { imageChange, imageForm } from "./images";

describe("imageChange", () => {
  it("Should_Keep_When_SelectionUnchanged", () => {
    expect(imageChange("/api/media/avatars/a.jpg", "/api/media/avatars/a.jpg")).toBe("keep");
  });

  it("Should_Keep_When_NothingSelectedAndNothingStored", () => {
    expect(imageChange("", "")).toBe("keep");
  });

  it("Should_Remove_When_SelectionClearedAndImageStored", () => {
    expect(imageChange("", "/api/media/avatars/a.jpg")).toBe("remove");
  });

  it("Should_Upload_When_NewImageSelected", () => {
    expect(imageChange("data:image/png;base64,AAA", "/api/media/avatars/a.jpg")).toBe("upload");
    expect(imageChange("/avatars/preset-1.jpg", "")).toBe("upload");
  });
});

describe("imageForm", () => {
  it("Should_PutBlobUnderFileField", () => {
    const form = imageForm(new Blob(["x"], { type: "image/png" }));

    expect(form.get("file")).toBeInstanceOf(Blob);
  });
});
