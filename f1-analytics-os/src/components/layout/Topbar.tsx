"use client";

import { ChevronDown, Command, Filter, Search } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { TEAMS } from "@/lib/data";

export default function Topbar() {
  const { setCommandPaletteOpen, selectedTeam, setSelectedTeam, activeModule } = useAppStore();
  const teamFilter = ["command-center", "commercial", "fans", "simulator"].includes(activeModule);

  return (
    <header className="dashboard-topbar">
      <button className="dashboard-search" onClick={() => setCommandPaletteOpen(true)} aria-label="Search dashboard">
        <Search size={17} aria-hidden />
        <span>Search dashboard</span>
        <kbd><Command size={11} aria-hidden /> K</kbd>
      </button>
      {teamFilter && (
        <label className="dashboard-team">
          <Filter size={15} aria-hidden />
          <select aria-label="Filter by team" value={selectedTeam} onChange={(event) => setSelectedTeam(event.target.value)}>
            {TEAMS.map((team) => <option key={team} value={team}>{team}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden />
        </label>
      )}
    </header>
  );
}
