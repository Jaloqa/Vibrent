import { describe, expect, it } from "vitest";
import { categoryStyle, SEEDED_CATEGORY_IDS } from "./categories";

describe("categoryStyle", () => {
  it("Should_GiveEachSeededCategoryDistinctStyle", () => {
    const styles = SEEDED_CATEGORY_IDS.map(categoryStyle);

    expect(new Set(styles.map((s) => s.solid)).size).toBe(5);
    expect(new Set(styles.map((s) => s.photo)).size).toBe(5);
  });

  it("Should_UseLocalPhotos_When_CategoryKnown", () => {
    for (const id of SEEDED_CATEGORY_IDS) expect(categoryStyle(id).photo).toMatch(/^\/categories\/.+\.jpg$/);
  });

  it("Should_ReturnNeutralStyle_When_CategoryUnknown", () => {
    const style = categoryStyle("00000000-0000-0000-0000-000000000000");

    expect(style.solid).toBe("#64748b");
    expect(style.photo).toBe("/categories/wspolne-wyjscia.jpg");
  });
});
