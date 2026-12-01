import { describe, expect, it } from "vitest";
import { parseBirthDate } from "@/lib/birth-date";
const now = new Date("2026-11-27T10:00:00Z");
describe("birth dates without arbitrary age cutoffs", () => {
  it.each(["1949-06-10", "1969-06-10", "2016-01-01", "2000-02-29", "2026-11-27"])("accepts %s", (value) => {
    expect(parseBirthDate(value, now)?.toISOString().slice(0, 10)).toBe(value);
  });
  it.each(["2026-11-28", "2025-02-29", "1949-02-30", "0000-01-01", "1949-13-01", "", "10.06.1949"])("rejects %s", (value) => {
    expect(parseBirthDate(value, now)).toBeNull();
  });
  it("uses the Moscow calendar day", () => {
    expect(parseBirthDate("2026-11-28", new Date("2026-11-27T22:00:00Z"))).not.toBeNull();
  });
});
