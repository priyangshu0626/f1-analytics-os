"use client";

import Link from "next/link";
import { Activity, BarChart3, ChevronLeft, ChevronRight, Globe, LayoutDashboard, MessageSquare, Users, Zap } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const navItems = [
  { id: "command-center", label: "Command Center", icon: LayoutDashboard },
  { id: "telemetry", label: "Race Telemetry", icon: Activity },
  { id: "commercial", label: "Commercial Intel", icon: BarChart3 },
  { id: "fans", label: "Fan Intelligence", icon: Users },
  { id: "markets", label: "Market Intel", icon: Globe },
  { id: "simulator", label: "Race Simulator", icon: Zap },
  { id: "copilot", label: "AI Copilot", icon: MessageSquare },
];

export default function Sidebar() {
  const { sidebarOpen, toggleSidebar, activeModule, setActiveModule } = useAppStore();
  const reducedMotion = useReducedMotion();

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarOpen ? 236 : 72 }}
      transition={{ duration: reducedMotion ? 0 : 0.25 }}
      className={cn("dashboard-sidebar", !sidebarOpen && "is-collapsed")}
    >
      <Link href="/" className="dashboard-brand" aria-label="F1 Analytics OS home">
        <span className="dashboard-brand-mark"><Activity size={20} aria-hidden /></span>
        <span className="dashboard-brand-name">F1 Analytics <b>OS</b></span>
      </Link>
      <nav className="dashboard-nav" aria-label="Dashboard modules">
        {navItems.map(({ id, icon: Icon, label }) => (
          <button key={id} type="button" className={cn("sidebar-link", activeModule === id && "active")}
            aria-label={label} aria-current={activeModule === id ? "page" : undefined}
            title={sidebarOpen ? undefined : label} onClick={() => setActiveModule(id)}>
            <Icon size={18} strokeWidth={1.75} aria-hidden />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="dashboard-sidebar-footer">
        <button type="button" aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          className="sidebar-link" onClick={toggleSidebar}>
          {sidebarOpen ? <ChevronLeft size={17} aria-hidden /> : <ChevronRight size={17} aria-hidden />}
          <span>Collapse sidebar</span>
        </button>
      </div>
    </motion.aside>
  );
}
