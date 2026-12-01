import { afterEach, describe, expect, it, vi } from "vitest";
import { checkApplicationRateLimit, APPLICATION_RATE_WINDOW_MS } from "@/lib/application-rate-limit";
afterEach(() => vi.useRealTimers());
describe("application burst protection", () => {
  it("allows multiple nominations and retries from the same person", () => {
    for (let i = 0; i < 10; i++) expect(checkApplicationRateLimit({ ip: "nat-a", email: "one@example.ru" })).toBe(true);
  });
  it("does not block another applicant on the same college network", () => {
    for (let i = 0; i < 30; i++) expect(checkApplicationRateLimit({ ip: "nat-b", userId: "one" })).toBe(true);
    expect(checkApplicationRateLimit({ ip: "nat-b", userId: "one" })).toBe(false);
    expect(checkApplicationRateLimit({ ip: "nat-b", userId: "two" })).toBe(true);
  });
  it("keeps a network-wide abuse limit even if identities rotate", () => {
    for (let i = 0; i < 200; i++) expect(checkApplicationRateLimit({ ip: "nat-c", userId: `c-${i}` })).toBe(true);
    expect(checkApplicationRateLimit({ ip: "nat-c", userId: "c-next" })).toBe(false);
  });
  it("never turns an unknown IP into a site-wide shared limit", () => {
    for (let i = 0; i < 210; i++) expect(checkApplicationRateLimit({ ip: "unknown", userId: `d-${i}` })).toBe(true);
  });
  it("normalizes guest email and expires the restriction", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-27T12:00:00Z"));
    for (let i = 0; i < 30; i++) expect(checkApplicationRateLimit({ ip: "nat-e", email: "User@Example.ru " })).toBe(true);
    expect(checkApplicationRateLimit({ ip: "nat-e", email: "user@example.ru" })).toBe(false);
    vi.advanceTimersByTime(APPLICATION_RATE_WINDOW_MS + 1);
    expect(checkApplicationRateLimit({ ip: "nat-e", email: "user@example.ru" })).toBe(true);
  });
});
