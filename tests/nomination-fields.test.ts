import { describe, expect, it } from "vitest";
import { withRequiredRegion } from "@/lib/nomination-fields";
import { buildPayloadSchema } from "@/lib/application-schema";

describe("region collection for dynamic nominations", () => {
  it("requires a canonical region when an organisation or media appendix omits it", () => {
    const fields = withRequiredRegion([{ name: "orgAddress", label: "Адрес", type: "text" }]);
    const schema = buildPayloadSchema(fields);
    expect(schema.safeParse({ orgAddress: "Москва" }).success).toBe(false);
    expect(schema.safeParse({ orgAddress: "Москва", region: "Москва" }).success).toBe(true);
    expect(schema.safeParse({ region: "—" }).success).toBe(false);
  });
  it("upgrades existing fields without duplicating or mutating them", () => {
    const original = [{ name: "region", label: "Регион", type: "text" as const }];
    const fields = withRequiredRegion(original);
    expect(fields).toHaveLength(1);
    expect(fields[0]).toMatchObject({ type: "select", required: true });
    expect(original[0].type).toBe("text");
  });
  it("keeps the legacy form enabled for an empty schema", () => {
    expect(withRequiredRegion([])).toEqual([]);
  });
});

import { commonFieldsSchema } from "@/lib/application-schema";
it("also rejects a missing or placeholder region through the common form endpoint", () => {
  const region = commonFieldsSchema.shape.region;
  for (const value of ["", "—", "Другой регион", "неизвестно"]) {
    expect(region.safeParse(value).success).toBe(false);
  }
  expect(region.parse("Кемеровская область - Кузбасс")).toBe("Кемеровская область — Кузбасс");
});
