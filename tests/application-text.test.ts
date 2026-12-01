import { describe, expect, it } from "vitest";
import { APPLICATION_TEXT_LIMIT, applicationTextError, applicationTextLength, normalizeApplicationText } from "@/lib/application-text";
import { buildPayloadSchema } from "@/lib/application-schema";

describe("application text transport and boundaries", () => {
  it("counts Windows and browser line breaks identically at the limit", async () => {
    const browser = "я\n".repeat(2500).trimEnd() + "я";
    const fd = new FormData();
    fd.set("answer", browser);
    const request = new Request("http://localhost/", { method: "POST", body: fd });
    const received = String((await request.formData()).get("answer"));
    expect(applicationTextLength(browser)).toBe(APPLICATION_TEXT_LIMIT);
    expect(applicationTextLength(received)).toBe(APPLICATION_TEXT_LIMIT);
    expect(applicationTextError("Ответ", received)).toBeNull();
    expect(normalizeApplicationText(received)).toBe(browser);
  });
  it("counts emoji as code points and rejects overflow", () => {
    expect(applicationTextError("Ответ", "🙂".repeat(5000))).toBeNull();
    expect(applicationTextError("Ответ", "🙂".repeat(5001))).toContain("5001");
  });
  it("uses the same limit for the alternative submission schema", () => {
    const schema = buildPayloadSchema([{ name: "answer", label: "Ответ", type: "textarea", required: true }]);
    expect(schema.safeParse({ answer: "я".repeat(5000) }).success).toBe(true);
    expect(schema.safeParse({ answer: "я".repeat(5001) }).success).toBe(false);
    expect(schema.safeParse({ answer: " \r\n " }).success).toBe(false);
    expect(schema.parse({ answer: "а\r\nб" }).answer).toBe("а\nб");
  });
});
