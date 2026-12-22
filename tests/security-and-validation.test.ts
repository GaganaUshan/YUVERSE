import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../src/lib/utils/rate-limit.ts";
import { formatCurrency, sanitizeRedirectPath, slugify } from "../src/lib/utils/format.ts";
import { registerSchema } from "../src/lib/validation/auth.ts";
import { manuscriptSignRequestSchema } from "../src/lib/validation/author.ts";

describe("Security Utilities & Input Validation", () => {
  it("prevents open-redirect attacks in sanitizeRedirectPath", () => {
    assert.equal(sanitizeRedirectPath("/reader/library"), "/reader/library");
    assert.equal(sanitizeRedirectPath("https://evil.example.com", "/"), "/");
    assert.equal(sanitizeRedirectPath("//evil.example.com", "/"), "/");
    assert.equal(sanitizeRedirectPath(undefined, "/login"), "/login");
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test-rate-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, false);
  });

  it("enforces password complexity and matching confirmation on registration", () => {
    const weak = registerSchema.safeParse({
      fullName: "Test Reader",
      email: "reader@example.com",
      password: "password",
      confirmPassword: "password",
    });
    assert.equal(weak.success, false);

    const strong = registerSchema.safeParse({
      fullName: "Test Reader",
      email: "reader@example.com",
      password: "Password123",
      confirmPassword: "Password123",
    });
    assert.equal(strong.success, true);
  });

  it("rejects unauthorized executable MIME types on private manuscript uploads", () => {
    const bad = manuscriptSignRequestSchema.safeParse({
      bookId: "44444444-4444-4444-8444-444444444401",
      fileType: "manuscript_draft",
      filename: "payload.exe",
      mimeType: "application/x-msdownload",
      fileSizeBytes: 1024,
    });
    assert.equal(bad.success, false);
  });

  it("formats LKR/USD currency and generates clean URL slugs", () => {
    assert.equal(formatCurrency(2450, "LKR"), "LKR 2,450.00");
    assert.equal(formatCurrency(8.99, "USD"), "$8.99");
    assert.equal(
      slugify("The College of Zodiac – Book I"),
      "the-college-of-zodiac-book-i",
    );
  });
});
