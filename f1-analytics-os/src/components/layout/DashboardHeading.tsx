import { Activity, ArrowUpRight, BarChart3, Globe, LayoutDashboard, MessageSquare, Users, Zap } from "lucide-react";

const sections = {
  "command-center": {
    title: "Command Center",
    description: "Track the championship, compare constructors, and see what changed across the grid.",
    icon: LayoutDashboard,
    color: "#61dcf4",
  },
  commercial: {
    title: "Commercial Intelligence",
    description: "Compare team performance, audience reach, and news coverage.",
    icon: BarChart3,
    color: "#76d4ff",
  },
  fans: {
    title: "Fan Intelligence",
    description: "Track team audiences and sentiment across recent Formula 1 headlines.",
    icon: Users,
    color: "#c1a6ff",
  },
  markets: {
    title: "Market Intelligence",
    description: "Explore regional market indicators, currencies, and country profiles.",
    icon: Globe,
    color: "#67e4bd",
  },
  simulator: {
    title: "Race Simulator",
    description: "Compare modeled commercial outcomes under different race scenarios.",
    icon: Zap,
    color: "#fbcb77",
  },
  telemetry: {
    title: "Race Telemetry",
    description: "Explore recorded speed, throttle, and braking on completed Grand Prix laps since 2023.",
    icon: Activity,
    color: "#61dcf4",
  },
  copilot: {
    title: "AI Copilot",
    description: "Explore strategy questions about teams, fans, and race weekends.",
    icon: MessageSquare,
    color: "#d4a8fc",
  },
} as const;

export default function DashboardHeading({ module, openTelemetry }: { module: string; openTelemetry: () => void }) {
  const section = Object.hasOwn(sections, module) ? sections[module as keyof typeof sections] : sections["command-center"];
  const Icon = section.icon;
  return (
    <header className="dashboard-heading" style={{ "--section-accent": section.color } as React.CSSProperties}>
      <div className="dashboard-heading-icon"><Icon size={26} strokeWidth={1.7} aria-hidden /></div>
      <div className="dashboard-heading-copy">
        <h1>{section.title}</h1>
        <p>{section.description}</p>
      </div>
      {module === "command-center" && (
        <button className="dashboard-heading-action" onClick={openTelemetry}>
          Race Telemetry <ArrowUpRight size={17} aria-hidden />
        </button>
      )}
      {module === "telemetry" && (
        <a className="dashboard-heading-action" href="https://openf1.org/docs/" target="_blank" rel="noreferrer">
          OpenF1 data <ArrowUpRight size={17} aria-hidden />
        </a>
      )}
    </header>
  );
}
