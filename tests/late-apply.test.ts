import { afterAll, describe, it, expect, vi } from "vitest";

async function load(key: string | undefined) {
  vi.resetModules();
  if (key === undefined) delete process.env.LATE_APPLY_KEY;
  else process.env.LATE_APPLY_KEY = key;
  return import("../lib/late-apply");
}

describe("late apply key", () => {
  afterAll(() => {
    delete process.env.LATE_APPLY_KEY;
  });

  it("is disabled when LATE_APPLY_KEY is empty", async () => {
    const m = await load(undefined);
    expect(m.lateApplyConfigured()).toBe(false);
    expect(m.isLateApplyKey("")).toBe(false);
    expect(m.isLateApplyKey("anything")).toBe(false);
  });

  it("accepts only the exact configured key", async () => {
    const m = await load("test-late-key-123456");
    expect(m.lateApplyConfigured()).toBe(true);
    expect(m.isLateApplyKey("test-late-key-123456")).toBe(true);
    expect(m.isLateApplyKey(" test-late-key-123456 ")).toBe(true);
    expect(m.isLateApplyKey("test-late-key-123457")).toBe(false);
    expect(m.isLateApplyKey("wrong")).toBe(false);
    expect(m.isLateApplyKey("")).toBe(false);
    expect(m.isLateApplyKey(null)).toBe(false);
  });
});
