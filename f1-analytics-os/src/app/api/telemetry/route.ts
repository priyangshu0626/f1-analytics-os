import { z } from "zod";
import { getOrFetch } from "@/lib/cache";
import {
  FIRST_TELEMETRY_YEAR, OpenF1Error, getLapTelemetry, listRaceDrivers, listRaceLaps, listRaceSessions,
} from "@/lib/services/openf1";

export const maxDuration = 30;

const id = z.coerce.number().int().positive();
const query = z.discriminatedUnion("view", [
  z.object({ view: z.literal("races"), year: id.min(FIRST_TELEMETRY_YEAR) }),
  z.object({ view: z.literal("drivers"), session: id }),
  z.object({ view: z.literal("laps"), session: id, driver: id.max(999) }),
  z.object({ view: z.literal("samples"), session: id, driver: id.max(999), lap: id.max(999) }),
]);

export async function GET(request: Request) {
  const input = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!input.success) return Response.json({ error: "Invalid telemetry selection." }, { status: 400 });

  try {
    const selection = input.data;
    switch (selection.view) {
      case "races": {
        if (selection.year > new Date().getUTCFullYear()) {
          return Response.json({ error: "Select a season that has started." }, { status: 400 });
        }
        return Response.json({ data: await getOrFetch(`openf1:races:${selection.year}`, () => listRaceSessions(selection.year)) });
      }
      case "drivers":
        return Response.json({ data: await listRaceDrivers(selection.session) });
      case "laps":
        return Response.json({ data: await listRaceLaps(selection.session, selection.driver) });
      case "samples":
        return Response.json({ data: await getLapTelemetry(selection.session, selection.driver, selection.lap) });
    }
  } catch (error) {
    if (error instanceof OpenF1Error && error.status === 429) {
      return Response.json({ error: "OpenF1 is rate limiting requests. Try again in a moment." }, { status: 429 });
    }
    if (error instanceof OpenF1Error && [401, 403].includes(error.status)) {
      return Response.json({ error: "OpenF1 temporarily restricted historical access. Try again after the current F1 session." }, { status: 503 });
    }
    return Response.json({ error: "Telemetry is temporarily unavailable. Please try again." }, { status: 502 });
  }
}
