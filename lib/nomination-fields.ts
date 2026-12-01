import type { FormField } from "./application-schema";
import { REGIONS } from "./regions";

/** Every dynamic nomination collects a region, even when the original appendix omitted it. */
export function withRequiredRegion(fields: FormField[]): FormField[] {
  // An empty schema uses the legacy form, which already has a region field.
  if (fields.length === 0) return fields;
  const region: FormField = {
    name: "region",
    label: "Субъект Российской Федерации номинанта",
    type: "select",
    required: true,
    options: REGIONS.filter((name) => name !== "Другой регион"),
  };
  return fields.some((field) => field.name === "region")
    ? fields.map((field) => field.name === "region" ? { ...field, ...region } : field)
    : [region, ...fields];
}
