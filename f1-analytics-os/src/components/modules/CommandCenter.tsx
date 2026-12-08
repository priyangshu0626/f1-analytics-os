"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import type { AIInsight } from "@/lib/data";
import type { DriverStanding, ConstructorStanding } from "@/lib/services/f1-api";
import { useLiveData } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { formatNumber, cn } from "@/lib/utils";
import {
  Trophy, TrendingUp, Activity, Brain,
  AlertTriangle, Lightbulb, Zap,
  Shield, BarChart3, Video, Newspaper
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";
import SourceBadge from "@/components/ui/SourceBadge";

const iconMap: Record<string, React.ElementType> = {
  "championship-leader": Trophy,
  "constructor-leader": Shield,
  "youtube-reach": Video,
  "news-volume": Newspaper,
  "sentiment": Brain,
  "season-progress": Activity,
};

const colorMap: Record<string, string> = {
  "championship-leader": "#10b981",
  "constructor-leader": "#0ea5e9",
  "youtube-reach": "#ef4444",
  "news-volume": "#a855f7",
  "sentiment": "#f59e0b",
  "season-progress": "#06b6d4",
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } }
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } }
};

const insightIcons: Record<string, React.ElementType> = {
  opportunity: Lightbulb,
  anomaly: Zap,
  risk: AlertTriangle,
  growth: TrendingUp,
  prediction: BarChart3,
};
const insightColors: Record<string, string> = {
  opportunity: "text-sky-400",
  anomaly: "text-amber-400",
  risk: "text-red-400",
  growth: "text-emerald-400",
  prediction: "text-purple-400",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload) return null;
  return (
    <div className="glass-panel p-3 text-xs min-w-[160px]">
      <p className="text-zinc-400 mb-2 font-medium">{label}</p>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex justify-between gap-4 py-0.5">
          <span className="text-zinc-400">{p.name}</span>
          <span className="font-data text-white">{p.value}pts</span>
        </div>
      ))}
    </div>
  );
}

interface KPIData { id: string; label: string; value: string | number; prefix?: string; suffix?: string; source: { name: string; dataType: string; updatedAt: string } }
interface CommercialData { profiles: Array<{ constructorName: string; commercialScore: number; championshipPoints: number; youtubeSubscribers: number; newsMentions: number; sentimentScore: number; standingsPosition: number }>; pointsProgression: Array<Record<string, string | number>> }

export default function CommandCenter() {
  const { selectedTeam } = useAppStore();
  const [hiddenSeries, setHiddenSeries] = useState<Set<string>>(() => new Set());

  // All real data
  const { data: kpis, loading: kpisLoading } = useLiveData<KPIData[]>("/kpis", []);
  const { data: commercial, loading: commercialLoading } = useLiveData<CommercialData>("/commercial", { profiles: [], pointsProgression: [] });
  const { data: standingsData } = useLiveData<{ drivers: DriverStanding[], constructors: ConstructorStanding[] }>("/standings", { drivers: [], constructors: [] });
  const { data: aiInsights, loading: alertsLoading } = useLiveData<AIInsight[]>("/alerts", []);

  const profiles = selectedTeam === "All Teams"
    ? commercial.profiles
    : commercial.profiles.filter((p) => p.constructorName.toLowerCase().includes(selectedTeam.toLowerCase()) || selectedTeam.toLowerCase().includes(p.constructorName.toLowerCase()));

  const chartColors = ["#77E5F7", "#FDA480", "#D0A8FF", "#77E6AF", "#F3D17C"];
  const series = profiles.slice(0, 5).map((profile, index) => ({
    name: profile.constructorName,
    color: chartColors[index],
  }));

  function toggleSeries(name: string) {
    setHiddenSeries((previous) => {
      const next = new Set(previous);
      if (next.has(name)) next.delete(name);
      else if (series.filter((item) => !next.has(item.name)).length > 1) next.add(name);
      return next;
    });
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Real KPI Cards */}
      <motion.div variants={item} className="command-metric-grid">
        {kpisLoading && !kpis.length && <p className="metric-empty" role="status">Loading championship metrics…</p>}
        {!kpisLoading && !kpis.length && <p className="metric-empty">Championship metrics are temporarily unavailable.</p>}
        {kpis.map((kpi) => {
          const Icon = iconMap[kpi.id] || Activity;
          const color = colorMap[kpi.id] || "#0ea5e9";
          return (
            <motion.div key={kpi.id} variants={item} className="metric-card command-metric" style={{ "--metric-accent": color } as React.CSSProperties}>
              <div className="command-metric-top">
                <div className="command-metric-label">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15` }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <span className="text-xs text-zinc-500 font-medium">{kpi.label}</span>
                </div>
              </div>
              <div className="command-metric-value">
                {kpi.prefix}{typeof kpi.value === "number" ? formatNumber(kpi.value) : kpi.value}
                {kpi.suffix && <span className="command-metric-suffix">{kpi.suffix.replace(/^\s*—\s*/, "")}</span>}
              </div>
              <SourceBadge
                source={kpi.source?.name || "API"}
                dataType={(kpi.source?.dataType as "LIVE DATA" | "CALCULATED") || "LIVE DATA"}
                updatedAt={kpi.source?.updatedAt}
                compact
              />
            </motion.div>
          );
        })}
      </motion.div>

      <div className="command-analysis-grid">
        {/* Points Progression — REAL race-by-race data */}
        <motion.div variants={item} className="chart-container championship-chart">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Championship Points Progression</h2>
              <p>Cumulative constructor points across {commercial.pointsProgression.length} completed races</p>
            </div>
            <SourceBadge source="Jolpica F1 API" dataType="LIVE DATA" compact />
          </div>
          {series.length > 0 && commercial.pointsProgression.length > 0 ? (
            <>
              <div className="chart-legend" role="group" aria-label="Toggle constructors on chart">
                {series.map(({ name, color }) => (
                  <button key={name} type="button" aria-pressed={!hiddenSeries.has(name)} onClick={() => toggleSeries(name)}>
                    <span style={{ backgroundColor: color }} aria-hidden />{name}
                  </button>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={274} initialDimension={{ width: 620, height: 274 }}>
                <AreaChart data={commercial.pointsProgression} margin={{ top: 12, right: 12, bottom: 2, left: 0 }}>
                  <defs>
                    {series.map(({ name, color }, index) => (
                      <linearGradient key={name} id={`constructor-points-${index}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity={0.23} />
                        <stop offset="100%" stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="race" minTickGap={32} axisLine={false} tickLine={false} tickMargin={12} />
                  <YAxis width={42} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  {series.map(({ name, color }, index) => (
                    <Area key={name} hide={hiddenSeries.has(name)} type="monotone" dataKey={name}
                      stroke={color} fill={`url(#constructor-points-${index})`} strokeWidth={2}
                      isAnimationActive={false} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </>
          ) : <p className="dashboard-chart-empty" role="status">{commercialLoading ? "Loading race results…" : "No points progression available for this selection."}</p>}
        </motion.div>

        {/* AI Strategic Alerts */}
        <motion.div variants={item} className="chart-container flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="dashboard-panel-title">Strategic Alerts</h2>
          </div>
          <p className="text-[10px] text-zinc-500 mb-3">Analysis of the latest championship standings</p>
          <div className="flex-1 space-y-3 overflow-y-auto max-h-[300px]">
            {!alertsLoading && aiInsights.length === 0 && <p className="text-sm text-zinc-400">No strategic alerts available.</p>}
            {aiInsights.map((insight) => {
              const Icon = insightIcons[insight.type] || AlertTriangle;
              return (
                <div key={insight.id} className="dashboard-alert">
                  <div className="flex items-start gap-3">
                    <div className={cn("mt-0.5", insightColors[insight.type])}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-white mb-1 ">{insight.title}</p>
                      <p className="text-xs text-zinc-400 leading-relaxed">{insight.summary}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={cn("badge", {
                          "badge-danger": insight.severity === "high",
                          "badge-warning": insight.severity === "medium",
                          "badge-success": insight.severity === "low",
                        })}>{insight.severity}</span>
                        <span className="text-[9px] text-zinc-600">{insight.timestamp}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Real Standings Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <motion.div variants={item} className="chart-container">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold text-white">Driver Championship</h3>
            <SourceBadge source="Jolpica F1 API" dataType="LIVE DATA" compact />
          </div>
          <div className="mt-3 space-y-2 max-h-[400px] overflow-y-auto pr-1">
            {standingsData.drivers.slice(0, 10).map((d, idx) => (
              <div key={d.driverId} className="dashboard-standings-row">
                <div className="flex items-center gap-3">
                  <span className={cn("position-badge", idx === 0 ? "p1" : idx === 1 ? "p2" : idx === 2 ? "p3" : "bg-white/[0.06] text-zinc-400")}>
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{d.givenName} {d.familyName}</p>
                    <p className="text-[10px] text-zinc-500">{d.constructorName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-data text-sm font-bold text-white">{d.points}</p>
                  <p className="text-[9px] text-zinc-500">pts</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div variants={item} className="chart-container">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold text-white">Constructor Championship</h3>
            <SourceBadge source="Jolpica F1 API" dataType="LIVE DATA" compact />
          </div>
          <div className="mt-3 space-y-2 max-h-[400px] overflow-y-auto pr-1">
            {standingsData.constructors.map((c, idx) => (
              <div key={c.constructorId} className="dashboard-standings-row">
                <div className="flex items-center gap-3">
                  <span className={cn("position-badge", idx === 0 ? "p1" : idx === 1 ? "p2" : idx === 2 ? "p3" : "bg-white/[0.06] text-zinc-400")}>
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{c.constructorName}</p>
                    <p className="text-[10px] text-zinc-500">{c.wins} wins</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-data text-sm font-bold text-white">{c.points}</p>
                  <p className="text-[9px] text-zinc-500">pts</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
