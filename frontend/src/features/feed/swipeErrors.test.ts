import { describe, expect, it } from "vitest";
import { ApiError } from "../../shared/api/client";
import { shouldRestoreCard } from "./swipeErrors";

const problem = (status: number, code?: string) => new ApiError({ kind: "problem", status, code });

describe("shouldRestoreCard", () => {
  it("Should_Restore_When_ErrorIsTransient", () => {
    expect(shouldRestoreCard(new ApiError({ kind: "network", status: 0 }))).toBe(true);
    expect(shouldRestoreCard(problem(500))).toBe(true);
  });

  it("Should_Restore_When_SuperLikesAreUsedUp", () => {
    expect(shouldRestoreCard(problem(409, "Swipe.SuperLikeLimitReached"))).toBe(true);
  });

  it("Should_Drop_When_EventCannotBeSwipedAnymore", () => {
    for (const code of [
      "Event.Cancelled",
      "Event.Finished",
      "Event.NotFound",
      "Event.OwnEvent",
      "Event.NoFreeSeats",
      "Swipe.AlreadySwiped",
    ])
      expect(shouldRestoreCard(problem(409, code))).toBe(false);
  });
});
