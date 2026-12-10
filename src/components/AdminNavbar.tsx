import React from 'react';
import { Bot, Users, ShieldAlert, FileCode, Activity, Terminal, Sparkles } from 'lucide-react';

export type MainAdminTab = 'npcs' | 'players' | 'logs' | 'exporter';

interface AdminNavbarProps {
  activeTab: MainAdminTab;
  onTabChange: (tab: MainAdminTab) => void;
  npcCount: number;
  playerCount: number;
  serverTps?: number;
}

export const AdminNavbar: React.FC<AdminNavbarProps> = ({
  activeTab,
  onTabChange,
  npcCount,
  playerCount,
  serverTps = 60.0
}) => {
  const navItems = [
    { id: 'npcs', label: 'NPC Manager & 3D Editor', icon: Bot, count: npcCount },
    { id: 'players', label: 'Pemain & Whitelist', icon: Users, count: playerCount },
    { id: 'logs', label: 'Log Aktivitas Audit', icon: ShieldAlert },
    { id: 'exporter', label: 'Roblox Studio Luau Hub', icon: FileCode }
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-white/10 px-4 md:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
      {/* Brand & Server Status */}
      <div className="flex items-center justify-between w-full md:w-auto gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-cyan-500/20">
            <Bot className="w-5 h-5 text-slate-950 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight text-white flex items-center gap-1.5">
                <span>Roblox Nexus</span>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                  Admin & NPC Studio
                </span>
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                Luau v2.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Server-Side Permission & PathfindingService Suite</p>
          </div>
        </div>

        {/* Live Server Heartbeat */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-emerald-500/30 text-[11px] font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-300 font-bold">{serverTps.toFixed(1)} TPS</span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300">Server Online</span>
        </div>
      </div>

      {/* Desktop Navigation Tabs */}
      <nav className="hidden md:flex items-center gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id as MainAdminTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-600/20 text-cyan-300 border border-cyan-400/50 shadow-lg shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Mobile Bottom Tab Bar (Responsive Touch Target for Android/Phones) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 backdrop-blur-lg border-t border-white/10 px-2 py-2 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id as MainAdminTab)}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all cursor-pointer ${
                isActive ? 'text-cyan-300 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] whitespace-nowrap">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
