import { expect, test } from "@playwright/test";

test("Should_SendSecurityHeaders_When_AppIsServed", async ({ request }) => {
  const response = await request.get("/");

  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("script-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
});
