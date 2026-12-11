import { describe, expect, it } from "vitest";
import { ApiError } from "./client";
import { fieldMessage, problemMessage } from "./problems";

const problem = (status: number, code?: string, extra: Partial<ApiError> = {}) =>
  Object.assign(new ApiError({ kind: "problem", status, code }), extra);

describe("problemMessage", () => {
  it("Should_ExplainNoFreeSeats_When_CodeIsEventNoFreeSeats", () => {
    expect(problemMessage(problem(409, "Event.NoFreeSeats"))).toContain("Brak wolnych miejsc");
  });

  it("Should_ExplainConnectionProblem_When_NetworkError", () => {
    expect(problemMessage(new ApiError({ kind: "network", status: 0 }))).toContain("połączenia");
  });

  it("Should_AskToWait_When_TooManyRequests", () => {
    expect(problemMessage(problem(429))).toContain("Za dużo prób");
  });

  it("Should_UseTitle_When_CodeUnknown", () => {
    expect(problemMessage(problem(409, "Something.New", { title: "Custom title" }))).toBe(
      "Custom title",
    );
  });

  it("Should_ExplainInvalidData_When_ValidationWithoutCode", () => {
    expect(problemMessage(problem(400))).toContain("Nieprawidłowe dane");
  });

  it("Should_ExplainImageRules_When_FileFieldIsRejected", () => {
    const error = problem(400, undefined, { fieldErrors: { File: ["Too large"] } });

    expect(problemMessage(error)).toBe("Wybierz zdjęcie JPEG, PNG lub WebP do 5 MB.");
  });

  it("Should_ReturnGenericMessage_When_ErrorIsNotApiError", () => {
    expect(problemMessage(new Error("boom"))).toContain("Coś poszło nie tak");
  });
});

describe("fieldMessage", () => {
  it("Should_ReturnPolishMessage_When_KnownFieldHasErrorsInDifferentCase", () => {
    const error = problem(400, undefined, { fieldErrors: { StartsAt: ["Must be in the future"] } });

    expect(fieldMessage(error, "startsAt")).toBe("Data i godzina muszą być w przyszłości.");
  });

  it("Should_ReturnServerMessage_When_FieldUnknown", () => {
    const error = problem(400, undefined, { fieldErrors: { Extra: ["Server text", "Other"] } });

    expect(fieldMessage(error, "extra")).toBe("Server text");
  });

  it("Should_ReturnUndefined_When_FieldHasNoErrors", () => {
    expect(fieldMessage(problem(400), "title")).toBeUndefined();
  });
});
