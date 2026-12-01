import { connection } from "next/server";
import { DarkLanding } from "@/components/landing/dark-landing";
import { db, safeDb } from "@/lib/db";
import { canonicalRegion } from "@/lib/regions";

/**
 * Публичный лендинг — тёмный премиум-РСО. Живые счётчики (заявки/регионы/
 * номинации) считаются из БД и передаются в секцию «О премии».
 * В dev без БД показываем сообщение о недоступности статистики.
 * В production ошибки БД обрабатываются общим error boundary.
 */

const DEFAULT_STATS = {
  applications: 0,
  regions: 0,
  regionCounts: {} as Record<string, number>,
  statsSource: "Статистика временно недоступна",
  nominations: 13,
  startAt: undefined as string | undefined,
  endAt: undefined as string | undefined,
};

export default async function Home() {
  // Read counters for every request, never from a prerendered snapshot.
  await connection();
  const stats = await safeDb(async () => {
    const season = await db.season.findFirst({
      where: { isActive: true },
      select: { id: true, startAt: true, endAt: true },
    });
    const where = { nomination: { seasonId: season?.id ?? "" } };
    const [applications, regionGroups, nominations] = await Promise.all([
      db.application.count({ where }),
      db.application.groupBy({ by: ["region"], where, _count: { _all: true } }),
      db.nomination.count({ where: { seasonId: season?.id ?? "" } }),
    ]);

    // Схлопываем регионы к каноническим названиям, чтобы дубли из старых заявок
    // со свободным вводом («татарстан» → «Республика Татарстан») не считались
    // отдельными субъектами.
    const regionCounts: Record<string, number> = {};
    for (const g of regionGroups) {
      if (!g.region || g.region === "—") continue;
      const key = canonicalRegion(g.region);
      regionCounts[key] = (regionCounts[key] ?? 0) + g._count._all;
    }

    return {
      applications,
      regions: Object.keys(regionCounts).length,
      regionCounts,
      statsSource: "",
      nominations,
      startAt: season?.startAt.toISOString(),
      endAt: season?.endAt.toISOString(),
    };
  }, DEFAULT_STATS);

  return <DarkLanding stats={stats} />;
}
