import { describe, expect, it } from "vitest";
import { DAILY_LIMITS, decideQuota, startOfUtcDay } from "./quota";

describe("decideQuota", () => {
  it("allows usage below the limit", () => {
    expect(decideQuota("DECOMPOSE", 0).allowed).toBe(true);
    expect(decideQuota("DECOMPOSE", DAILY_LIMITS.DECOMPOSE - 1).allowed).toBe(true);
  });

  it("blocks at the limit with a clear message", () => {
    const d = decideQuota("CHECK", DAILY_LIMITS.CHECK);
    expect(d.allowed).toBe(false);
    expect(d.message).toMatch(/Daily limit reached: 50 thesis checks/);
  });

  it("uses the configured limits", () => {
    expect(DAILY_LIMITS).toEqual({ DECOMPOSE: 20, CHECK: 50 });
  });
});

describe("startOfUtcDay", () => {
  it("truncates to midnight UTC", () => {
    expect(startOfUtcDay(new Date("2026-12-16T23:59:59.999Z")).toISOString()).toBe(
      "2026-12-16T00:00:00.000Z",
    );
  });
});
