/** Read-only audit. Run on the application server: npx tsx scripts/audit-application-regions.ts */
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { canonicalRegion, REGIONS } from "../lib/regions";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const known = new Set(REGIONS.filter((r) => r !== "Другой регион"));
const missing = (value: string) => !value.trim() || ["—", "-", "не указан"].includes(value.trim().toLowerCase());
const norm = (value: string) => value.toLowerCase().replace(/ё/g, "е").replace(/\s*[‐‑‒–—−-]\s*/g, "-").replace(/\s+/g, " ");
const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function main() {
  const season = await db.season.findFirst({ where: { isActive: true } });
  if (!season) throw new Error("Нет активного сезона");
  const rows = await db.application.findMany({
    where: { nomination: { seasonId: season.id } },
    select: { id: true, region: true, orgName: true, payload: true,
      nomination: { select: { title: true, formSchema: true } } },
    orderBy: { createdAt: "asc" },
  });
  const report = rows.filter((a) => missing(a.region)).map((a) => {
    const p = (a.payload ?? {}) as Record<string, unknown>;
    const fields = (Array.isArray(a.nomination.formSchema) ? a.nomination.formSchema : []) as { name: string; label: string }[];
    const locationKeys = new Set([
      "region", "orgRegion", "nomRegion", "orgAddress", "address",
      ...fields.filter((f) => /адрес|место нахождения|субъект российской|^регион$/i.test(f.label)).map((f) => f.name),
    ]);
    const evidence: { field: string; value: string; candidates: string[] }[] = [];
    for (const key of locationKeys) {
      const value = typeof p[key] === "string" ? p[key] as string : "";
      if (!value.trim()) continue;
      const exact = canonicalRegion(value);
      const candidates = known.has(exact) ? [exact] : [...known].filter((r) =>
        new RegExp(`(^|[^\\p{L}])${escaped(norm(r))}(?=$|[^\\p{L}])`, "u").test(norm(value)));
      evidence.push({ field: key, value, candidates });
    }
    const candidates = [...new Set(evidence.flatMap((e) => e.candidates))];
    return { id: a.id, orgName: a.orgName, nomination: a.nomination.title,
      currentRegion: a.region, candidate: candidates.length === 1 ? candidates[0] : null,
      needsReview: true, evidence };
  });
  console.log(JSON.stringify({ season: season.year, applications: rows.length,
    withRegion: rows.length - report.length, withoutRegion: report.length,
    // Evidence must be reviewed before any mutation, including conflicting address/nominee regions.
    applicationsWithoutRegion: report }, null, 2));
}
main().catch((e) => { console.error(e instanceof Error ? e.message : "Ошибка аудита"); process.exitCode = 1; })
  .finally(() => db.$disconnect());
