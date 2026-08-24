import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { rangeStart, type TimeRange } from '../utils/date';
import { assertDevice } from './reading.service';

interface AggregateRow {
  avg_temperature: Prisma.Decimal | null; min_temperature: Prisma.Decimal | null; max_temperature: Prisma.Decimal | null;
  avg_humidity: Prisma.Decimal | null; min_humidity: Prisma.Decimal | null; max_humidity: Prisma.Decimal | null;
  avg_light: Prisma.Decimal | null; min_light: Prisma.Decimal | null; max_light: Prisma.Decimal | null;
}
interface MotionRow { events: bigint | number | null }
interface ChartRow { timestamp: Date; temperature: Prisma.Decimal; humidity: Prisma.Decimal; light: Prisma.Decimal }

const value = (input: Prisma.Decimal | null): number | null => input === null ? null : Number(input);

export async function getAnalytics(deviceId: string, range: Exclude<TimeRange, '1h'>) {
  await assertDevice(deviceId);
  const from = rangeStart(range);
  const [aggregateRows, motionRows] = await Promise.all([
    prisma.$queryRaw<AggregateRow[]>`
      SELECT AVG("temperature") AS avg_temperature, MIN("temperature") AS min_temperature, MAX("temperature") AS max_temperature,
             AVG("humidity") AS avg_humidity, MIN("humidity") AS min_humidity, MAX("humidity") AS max_humidity,
             AVG("light") AS avg_light, MIN("light") AS min_light, MAX("light") AS max_light
      FROM "SensorReading" WHERE "deviceId" = ${deviceId} AND "recordedAt" >= ${from}`,
    // Include one pre-range sample as a baseline. On reset, the new count represents events since reboot.
    prisma.$queryRaw<MotionRow[]>`
      WITH samples AS (
        (SELECT "motionCount", "recordedAt", false AS in_range FROM "SensorReading"
         WHERE "deviceId" = ${deviceId} AND "recordedAt" < ${from} ORDER BY "recordedAt" DESC LIMIT 1)
        UNION ALL
        (SELECT "motionCount", "recordedAt", true AS in_range FROM "SensorReading"
         WHERE "deviceId" = ${deviceId} AND "recordedAt" >= ${from})
      ), deltas AS (
        SELECT "motionCount", in_range, LAG("motionCount") OVER (ORDER BY "recordedAt") AS previous
        FROM samples
      )
      SELECT COALESCE(SUM(CASE WHEN NOT in_range OR previous IS NULL THEN 0
                         WHEN "motionCount" >= previous THEN "motionCount" - previous
                         ELSE "motionCount" END), 0)::bigint AS events FROM deltas`,
  ]);
  const row = aggregateRows[0];
  return {
    temperature: { average: value(row?.avg_temperature ?? null), minimum: value(row?.min_temperature ?? null), maximum: value(row?.max_temperature ?? null) },
    humidity: { average: value(row?.avg_humidity ?? null), minimum: value(row?.min_humidity ?? null), maximum: value(row?.max_humidity ?? null) },
    light: { average: value(row?.avg_light ?? null), minimum: value(row?.min_light ?? null), maximum: value(row?.max_light ?? null) },
    motion: { events: Number(motionRows[0]?.events ?? 0) },
  };
}

export async function getEnvironmentChart(deviceId: string, range: TimeRange) {
  await assertDevice(deviceId);
  const from = rangeStart(range);
  const bucket = { '1h': '1 minute', '24h': '5 minutes', '7d': '1 hour', '30d': '6 hours' }[range];
  const rows = await prisma.$queryRaw<ChartRow[]>(Prisma.sql`
    SELECT date_bin(${bucket}::interval, "recordedAt", TIMESTAMP '2000-01-01') AS timestamp,
           AVG("temperature") AS temperature, AVG("humidity") AS humidity, AVG("light") AS light
    FROM "SensorReading"
    WHERE "deviceId" = ${deviceId} AND "recordedAt" >= ${from}
    GROUP BY 1 ORDER BY 1 ASC`);
  return rows.map((row) => ({ timestamp: row.timestamp, temperature: Number(row.temperature), humidity: Number(row.humidity), light: Number(row.light) }));
}
