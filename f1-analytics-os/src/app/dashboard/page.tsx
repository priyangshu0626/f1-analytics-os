"use client";
import { useAppStore } from "@/lib/store";
import { useLiveData } from "@/lib/api";
import { motion, AnimatePresence, MotionConfig, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Sidebar from "@/components/layout/Sidebar";
import DashboardHeading from "@/components/layout/DashboardHeading";
import Topbar from "@/components/layout/Topbar";
import CommandPalette from "@/components/layout/CommandPalette";

// Dynamic imports for code splitting
const CommandCenter = dynamic(() => import("@/components/modules/CommandCenter"), { loading: () => <ModuleLoader /> });
const CommercialModule = dynamic(() => import("@/components/modules/CommercialModule"), { loading: () => <ModuleLoader /> });
const FanModule = dynamic(() => import("@/components/modules/FanModule"), { loading: () => <ModuleLoader /> });
const MarketModule = dynamic(() => import("@/components/modules/MarketModule"), { loading: () => <ModuleLoader /> });
const SimulatorModule = dynamic(() => import("@/components/modules/SimulatorModule"), { loading: () => <ModuleLoader /> });
const TelemetryModule = dynamic(() => import("@/components/modules/TelemetryModule"), { loading: () => <ModuleLoader /> });
const CopilotModule = dynamic(() => import("@/components/modules/CopilotModule"), { loading: () => <ModuleLoader /> });

function ModuleLoader() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl shimmer" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 h-80 rounded-2xl shimmer" />
        <div className="h-80 rounded-2xl shimmer" />
      </div>
    </div>
  );
}

const modules: Record<string, React.ComponentType> = {
  "command-center": CommandCenter,
  commercial: CommercialModule,
  fans: FanModule,
  markets: MarketModule,
  simulator: SimulatorModule,
  telemetry: TelemetryModule,
  copilot: CopilotModule,
};

interface NewsItem {
  title: string;
}

export default function DashboardPage() {
  const { activeModule, sidebarOpen, setActiveModule } = useAppStore();
  useEffect(() => {
    const requestedModule = new URLSearchParams(window.location.search).get("module");
    setActiveModule(requestedModule && Object.hasOwn(modules, requestedModule) ? requestedModule : "command-center");
  }, [setActiveModule]);
  const ActiveModule = modules[activeModule] || CommandCenter;
  const scrollContainer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollContainer.current?.scrollTo({ top: 0 });
  }, [activeModule]);

  const { data: newsItems } = useLiveData<NewsItem[]>("/news", []);
  const reducedMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <div className="dashboard-shell">
        <Sidebar />
        <motion.main
          initial={false}
          animate={{ marginLeft: sidebarOpen ? 236 : 72 }}
          transition={{ duration: reducedMotion ? 0 : 0.25 }}
          className="dashboard-main"
        >
          <Topbar />
          <div className="dashboard-scroll" ref={scrollContainer}>
            <div className="dashboard-content">
              <DashboardHeading module={activeModule} openTelemetry={() => setActiveModule("telemetry")} />
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeModule}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.18 }}
                >
                  <ActiveModule />
                </motion.div>
              </AnimatePresence>
              {activeModule === "command-center" && newsItems.length > 0 && (
                <section className="chart-container dashboard-news" aria-labelledby="dashboard-news-heading">
                  <h2 id="dashboard-news-heading">Latest headlines</h2>
                  <ul>{newsItems.slice(0, 5).map(({ title }, index) => <li key={`${index}-${title}`}>{title}</li>)}</ul>
                </section>
              )}
            </div>
          </div>
        </motion.main>
        <CommandPalette />
      </div>
    </MotionConfig>
  );
}
