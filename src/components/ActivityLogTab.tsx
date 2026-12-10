import React, { useState } from 'react';
import { ActivityLog } from '../types/roblox';
import {
  ShieldAlert,
  Search,
  Filter,
  Download,
  Trash2,
  Clock,
  Terminal,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface ActivityLogTabProps {
  logs: ActivityLog[];
  onClearLogs: () => void;
}

export const ActivityLogTab: React.FC<ActivityLogTabProps> = ({ logs, onClearLogs }) => {
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs.filter((log) => {
    const matchesCategory = filterCategory === 'all' || log.category === filterCategory;
    const matchesSearch =
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.target.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.adminUsername.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `Roblox_Admin_Audit_Logs_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getCategoryBadge = (cat: ActivityLog['category']) => {
    switch (cat) {
      case 'spawn':
        return 'bg-emerald-950/80 border-emerald-400 text-emerald-300';
      case 'edit':
        return 'bg-cyan-950/80 border-cyan-400 text-cyan-300';
      case 'despawn':
        return 'bg-rose-950/80 border-rose-400 text-rose-300';
      case 'security':
        return 'bg-red-950 border-red-500 text-red-300 animate-pulse';
      case 'player_action':
        return 'bg-purple-950/80 border-purple-400 text-purple-300';
      default:
        return 'bg-slate-800 border-white/20 text-slate-300';
    }
  };

  return (
    <div className="space-y-5">
      {/* Search & Export Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari aksi, admin, atau detail log audit..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-xs text-white placeholder-slate-500 outline-hidden"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-hidden cursor-pointer"
          >
            <option value="all">Semua Kategori</option>
            <option value="spawn">Spawn NPC</option>
            <option value="edit">Edit NPC</option>
            <option value="despawn">Despawn / Hapus</option>
            <option value="player_action">Aksi Pemain</option>
            <option value="security">Security & Izin</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportJSON}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-cyan-300" />
            <span>Ekspor JSON</span>
          </button>

          <button
            onClick={onClearLogs}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus Log</span>
          </button>
        </div>
      </div>

      {/* Terminal Audit Log Container */}
      <div className="rounded-2xl bg-slate-950 border border-white/10 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-white/10 text-xs">
          <div className="flex items-center gap-2 text-cyan-400 font-mono font-semibold">
            <Terminal className="w-4 h-4" />
            <span>Server Audit Trail Stream [Luau RemoteEvent Synchronized]</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">{filteredLogs.length} Entri</span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            Tidak ada riwayat aktivitas yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="divide-y divide-white/5 font-mono text-xs max-h-[550px] overflow-y-auto">
            {filteredLogs.map((log) => (
              <div key={log.id} className="p-3.5 hover:bg-white/5 transition-colors space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{log.timestamp}</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${getCategoryBadge(log.category)}`}>
                      {log.category}
                    </span>
                    <span className="font-bold text-white">{log.action}</span>
                  </div>

                  <span className="text-[11px] text-purple-400 font-semibold">
                    Admin: @{log.adminUsername} (ID: {log.adminUserId})
                  </span>
                </div>

                <div className="text-slate-300 text-[11px] pl-4 border-l-2 border-cyan-500/40">
                  <span className="text-cyan-300 font-semibold">{log.target}: </span>
                  <span>{log.details}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
