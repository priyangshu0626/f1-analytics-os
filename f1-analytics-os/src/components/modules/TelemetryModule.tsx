"use client";

import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RaceDriver, RaceLap, RaceSession, TelemetrySample } from "@/lib/services/openf1";

const firstYear = 2023;
const thisYear = new Date().getUTCFullYear();
const years = Array.from({ length: thisYear - firstYear + 1 }, (_, index) => thisYear - index);
const selectClass = "block w-full rounded-lg border border-white/15 bg-[#131318] px-3 py-2 text-sm text-white disabled:opacity-50";

function useTelemetry<T>(params: string | null, attempt: number) {
  const [result, setResult] = useState<{ key: string; data: T[]; error?: string }>();
  const key = params ? `${attempt}:${params}` : null;

  useEffect(() => {
    if (!params || !key) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/telemetry?${params}`, { signal: controller.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Telemetry could not be loaded.");
        if (!controller.signal.aborted && key) setResult({ key, data: body.data });
      } catch (error) {
        if (!controller.signal.aborted && key) {
          const message = error instanceof Error ? error.message : "Telemetry could not be loaded.";
          setResult({ key, data: [], error: message });
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [params, key]);

  const current = key && result?.key === key ? result : undefined;
  return { data: current?.data ?? [], error: current?.error, loading: Boolean(key && !current) };
}

function formatLapTime(seconds: number | null) {
  if (seconds === null) return "";
  const milliseconds = Math.round(seconds * 1000);
  return `${Math.floor(milliseconds / 60000)}:${((milliseconds % 60000) / 1000).toFixed(3).padStart(6, "0")}`;
}

export default function TelemetryModule() {
  const [year, setYear] = useState(thisYear);
  const [raceChoice, setRaceChoice] = useState<number>();
  const [driverChoice, setDriverChoice] = useState<number>();
  const [lapChoice, setLapChoice] = useState<number>();
  const [attempt, setAttempt] = useState(0);

  const races = useTelemetry<RaceSession>(`view=races&year=${year}`, attempt);
  const race = raceChoice ?? races.data[0]?.session_key;
  const drivers = useTelemetry<RaceDriver>(race ? `view=drivers&session=${race}` : null, attempt);
  const driver = driverChoice ?? drivers.data[0]?.driver_number;
  const lapParams = race && driver ? `session=${race}&driver=${driver}` : null;
  const laps = useTelemetry<RaceLap>(lapParams ? `view=laps&${lapParams}` : null, attempt);
  const fastestLap = laps.data.reduce<RaceLap | undefined>((best, candidate) => (
    !best || (candidate.lap_duration ?? Infinity) < (best.lap_duration ?? Infinity) ? candidate : best
  ), undefined);
  const selectedLap = lapChoice ?? fastestLap?.lap_number;
  const samples = useTelemetry<TelemetrySample>(
    lapParams && selectedLap ? `view=samples&${lapParams}&lap=${selectedLap}` : null,
    attempt,
  );
  const states = [races, drivers, laps, samples];
  const error = states.find((state) => state.error)?.error;
  const loading = states.some((state) => state.loading);
  const speeds = samples.data.flatMap((row) => row.speed === null ? [] : [row.speed]);
  const topSpeed = speeds.length ? Math.max(...speeds) : null;
  const lapTime = laps.data.find((item) => item.lap_number === selectedLap)?.lap_duration ?? null;

  return (
    <section className="space-y-5" aria-labelledby="telemetry-heading">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="telemetry-heading" className="text-xl font-semibold text-white">Race Telemetry</h2>
          <p className="mt-1 text-sm text-zinc-400">Explore recorded laps from completed Grands Prix, from 2023 onward.</p>
        </div>
        <a className="text-sm text-sky-300 hover:underline" href="https://openf1.org/docs/" target="_blank" rel="noreferrer">
          Data source · OpenF1
        </a>
      </header>

      <div className="chart-container grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-1 text-sm text-zinc-300">Season
          <select className={selectClass} value={year} onChange={(event) => {
            setYear(Number(event.target.value));
            setRaceChoice(undefined);
            setDriverChoice(undefined);
            setLapChoice(undefined);
          }}>
            {years.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm text-zinc-300">Grand Prix
          <select className={selectClass} value={race ?? ""} disabled={!races.data.length} onChange={(event) => {
            setRaceChoice(Number(event.target.value));
            setDriverChoice(undefined);
            setLapChoice(undefined);
          }}>
            {!races.data.length && <option value="">No races available</option>}
            {races.data.map((item) => (
              <option key={item.session_key} value={item.session_key}>
                {item.country_name} · {item.circuit_short_name} · {item.date_start.slice(0, 10)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-zinc-300">Driver
          <select className={selectClass} value={driver ?? ""} disabled={!drivers.data.length} onChange={(event) => {
            setDriverChoice(Number(event.target.value));
            setLapChoice(undefined);
          }}>
            {!drivers.data.length && <option value="">No drivers available</option>}
            {drivers.data.map((item) => (
              <option key={item.driver_number} value={item.driver_number}>
                #{item.driver_number} {item.full_name}{item.team_name ? ` · ${item.team_name}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-zinc-300">Lap
          <select className={selectClass} value={selectedLap ?? ""} disabled={!laps.data.length} onChange={(event) => {
            setLapChoice(Number(event.target.value));
          }}>
            {!laps.data.length && <option value="">No timed laps available</option>}
            {laps.data.map((item) => (
              <option key={item.lap_number} value={item.lap_number}>
                Lap {item.lap_number} · {formatLapTime(item.lap_duration)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? (
        <div className="chart-container flex flex-wrap items-center gap-4">
          <p role="alert" className="text-sm text-zinc-300">{error}</p>
          <button className="rounded-md bg-sky-500/20 px-3 py-1.5 text-sm text-sky-200" onClick={() => setAttempt((value) => value + 1)}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <p role="status" className="chart-container text-sm text-zinc-400">Loading OpenF1 data…</p>
      ) : !samples.data.length && (
        <p role="status" className="chart-container text-sm text-zinc-400">No telemetry samples for this selection.</p>
      )}

      {samples.data.length > 0 && (
        <>
          <dl className="chart-container grid grid-cols-3 gap-3 text-sm">
            <div><dt className="text-zinc-400">Lap time</dt><dd className="font-data text-white">{formatLapTime(lapTime) || "—"}</dd></div>
            <div><dt className="text-zinc-400">Top recorded speed</dt><dd className="font-data text-white">{topSpeed === null ? "—" : `${topSpeed} km/h`}</dd></div>
            <div><dt className="text-zinc-400">Samples</dt><dd className="font-data text-white">{samples.data.length}</dd></div>
          </dl>
          <Trace title="Speed" unit="km/h" data={samples.data} primary="speed" />
          <Trace title="Throttle and brake" unit="%" data={samples.data} primary="throttle" secondary="brake" domain={[0, 100]} />
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <Trace title="Gear" data={samples.data} primary="gear" domain={[0, 8]} stepped />
            <Trace title="Engine RPM" data={samples.data} primary="rpm" />
          </div>
        </>
      )}
    </section>
  );
}

function Trace({ title, unit, data, primary, secondary, domain, stepped = false }: {
  title: string;
  unit?: string;
  data: TelemetrySample[];
  primary: Exclude<keyof TelemetrySample, "seconds">;
  secondary?: "brake";
  domain?: [number, number];
  stepped?: boolean;
}) {
  return (
    <section className="chart-container">
      <h3 className="mb-2 text-sm font-semibold text-white">{title}{unit ? ` (${unit})` : ""}</h3>
      {secondary && <p className="mb-2 text-xs text-zinc-400">Blue: throttle · Red: brake on/off</p>}
      <div className="h-52 min-w-0">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 208 }}>
          <LineChart data={data}>
            <CartesianGrid stroke="#27272a" vertical={false} />
            <XAxis dataKey="seconds" type="number" unit="s" domain={[0, "dataMax"]} tick={{ fill: "#a1a1aa", fontSize: 11 }} />
            <YAxis domain={domain} tick={{ fill: "#a1a1aa", fontSize: 11 }} width={44} />
            <Tooltip labelFormatter={(value) => `${Number(value).toFixed(2)} s into lap`}
              contentStyle={{ background: "#131318", borderColor: "#3f3f46" }} labelStyle={{ color: "#fff" }} />
            <Line type={stepped ? "stepAfter" : "linear"} dataKey={primary} stroke="#38bdf8" strokeWidth={2} dot={false} isAnimationActive={false} />
            {secondary && <Line type="stepAfter" dataKey={secondary} stroke="#f87171" strokeWidth={1.5} dot={false} isAnimationActive={false} />}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
