import { z } from "zod";

export const FIRST_TELEMETRY_YEAR = 2023;

const session = z.object({
  session_key: z.number().int(),
  country_name: z.string(),
  circuit_short_name: z.string(),
  date_start: z.iso.datetime({ offset: true }),
  date_end: z.iso.datetime({ offset: true }),
  is_cancelled: z.boolean().optional(),
});
const driver = z.object({
  driver_number: z.number().int(),
  full_name: z.string(),
  team_name: z.string().nullish(),
});
const lap = z.object({
  lap_number: z.number().int(),
  date_start: z.iso.datetime({ offset: true }).nullable(),
  lap_duration: z.number().positive().nullable(),
});
const sample = z.object({
  date: z.iso.datetime({ offset: true }),
  speed: z.number().nullable(),
  throttle: z.number().min(0).max(100).nullable().catch(null),
  brake: z.number().nullable(),
  n_gear: z.number().nullable(),
  rpm: z.number().nullable(),
});

export type RaceSession = z.infer<typeof session>;
export type RaceDriver = z.infer<typeof driver>;
export type RaceLap = Pick<z.infer<typeof lap>, "lap_number" | "lap_duration">;
export interface TelemetrySample {
  seconds: number;
  speed: number | null;
  throttle: number | null;
  brake: number | null;
  gear: number | null;
  rpm: number | null;
}

export class OpenF1Error extends Error {
  constructor(readonly status: number) {
    super(`OpenF1 returned HTTP ${status}`);
  }
}

async function read<T>(path: string, params: URLSearchParams, schema: z.ZodType<T>) {
  const url = `https://api.openf1.org/v1/${path}?${params}`;
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "F1-Analytics-OS/0.1" },
      signal: AbortSignal.timeout(7000),
      next: { revalidate: 86_400 },
    });
    if (response.status === 404) return null;
    if (response.status === 429 && attempt === 0) {
      const retryAfter = Number(response.headers.get("retry-after")) || 1;
      await new Promise((resolve) => setTimeout(resolve, Math.min(Math.max(retryAfter, 1), 2) * 1000));
      continue;
    }
    if (!response.ok) throw new OpenF1Error(response.status);
    return schema.parse(await response.json());
  }
}

export async function listRaceSessions(year: number): Promise<RaceSession[]> {
  const params = new URLSearchParams({ year: String(year), session_name: "Race" });
  const sessions = await read("sessions", params, z.array(session));
  return (sessions ?? [])
    .filter((item) => !item.is_cancelled && Date.parse(item.date_end) < Date.now())
    .sort((a, b) => Date.parse(b.date_start) - Date.parse(a.date_start));
}

export async function listRaceDrivers(sessionKey: number): Promise<RaceDriver[]> {
  const params = new URLSearchParams({ session_key: String(sessionKey) });
  const drivers = await read("drivers", params, z.array(driver));
  return (drivers ?? []).sort((a, b) => a.driver_number - b.driver_number);
}

function driverParams(sessionKey: number, driverNumber: number) {
  return new URLSearchParams({ session_key: String(sessionKey), driver_number: String(driverNumber) });
}

async function driverLaps(sessionKey: number, driverNumber: number) {
  return await read("laps", driverParams(sessionKey, driverNumber), z.array(lap)) ?? [];
}

export async function listRaceLaps(sessionKey: number, driverNumber: number): Promise<RaceLap[]> {
  const laps = await driverLaps(sessionKey, driverNumber);
  return laps
    .filter((item) => item.date_start && item.lap_duration)
    .sort((a, b) => a.lap_number - b.lap_number)
    .map(({ lap_number, lap_duration }) => ({ lap_number, lap_duration }));
}

export async function getLapTelemetry(sessionKey: number, driverNumber: number, lapNumber: number): Promise<TelemetrySample[]> {
  const laps = await driverLaps(sessionKey, driverNumber);
  const selected = laps.find((item) => item.lap_number === lapNumber);
  if (!selected?.date_start || !selected.lap_duration) return [];

  const start = Date.parse(selected.date_start);
  const nextLap = laps.find((item) => item.lap_number === lapNumber + 1);
  const nextStart = nextLap?.date_start ? Date.parse(nextLap.date_start) : Infinity;
  // A red flag can leave a lap open for minutes. Bound one response to five minutes.
  const end = Math.min(start + selected.lap_duration * 1000, nextStart, start + 300_000);
  if (end <= start) return [];

  const params = driverParams(sessionKey, driverNumber);
  params.set("date>", new Date(start).toISOString());
  params.set("date<", new Date(end).toISOString());
  const data = await read("car_data", params, z.array(sample));

  return (data ?? []).map((item) => ({
    seconds: (Date.parse(item.date) - start) / 1000,
    speed: item.speed,
    throttle: item.throttle,
    brake: item.brake === null ? null : item.brake > 0 ? 100 : 0,
    gear: item.n_gear,
    rpm: item.rpm,
  })).sort((a, b) => a.seconds - b.seconds);
}
