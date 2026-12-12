import { describe, expect, it } from "vitest";
import { ageFrom, commonInterests, ownProfileView, parseHobbies } from "./view";

describe("ageFrom", () => {
  it("counts full years before the birthday", () => {
    expect(ageFrom("2000-06-15", new Date(2026, 5, 14))).toBe(25);
  });

  it("counts the birthday itself as a new year", () => {
    expect(ageFrom("2000-06-15", new Date(2026, 5, 15))).toBe(26);
  });

  it("returns NaN for an invalid date", () => {
    expect(ageFrom("", new Date(2026, 0, 1))).toBeNaN();
  });
});

describe("commonInterests", () => {
  it("matches interests regardless of letter case", () => {
    expect(commonInterests(["Kino", "Sport"], ["kino", "Muzyka"])).toEqual(["kino"]);
  });
});

describe("parseHobbies", () => {
  it("trims, drops empty and duplicate entries", () => {
    expect(parseHobbies(" Szachy, ,szachy, Wspinaczka ")).toEqual(["Szachy", "Wspinaczka"]);
  });

  it("keeps at most six hobbies", () => {
    expect(parseHobbies("a,b,c,d,e,f,g")).toHaveLength(6);
  });
});

describe("ownProfileView", () => {
  it("computes the age from the birth date", () => {
    const view = ownProfileView(
      {
        id: "1",
        email: "ola@example.com",
        displayName: "Ola",
        role: "User",
        birthDate: "1999-01-10",
        showAge: true,
        styles: [],
        interests: ["Kino"],
        hobbies: [],
        favoriteCategoryIds: [],
        emailNotifications: true,
      },
      new Date(2026, 0, 9),
    );
    expect(view.age).toBe(26);
    expect(view.interests).toEqual(["Kino"]);
  });
});
