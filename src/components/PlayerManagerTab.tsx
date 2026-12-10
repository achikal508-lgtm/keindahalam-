import React, { useState } from 'react';
import { PlayerData, AdminWhitelistEntry, AdminRole, NpcData } from '../types/roblox';
import {
  Users,
  Search,
  Shield,
  Heart,
  Zap,
  Navigation,
  UserX,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Activity,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface PlayerManagerTabProps {
  players: PlayerData[];
  whitelist: AdminWhitelistEntry[];
  npcs: NpcData[];
  onTeleportPlayer: (userId: number, targetPos: { x: number; y: number; z: number }) => void;
  onHealPlayer: (userId: number) => void;
  onChangeSpeed: (userId: number, speed: number) => void;
  onToggleFreeze: (userId: number) => void;
  onKickPlayer: (userId: number, reason: string) => void;
  onAddWhitelist: (entry: AdminWhitelistEntry) => void;
  onRemoveWhitelist: (userId: number) => void;
}

export const PlayerManagerTab: React.FC<PlayerManagerTabProps> = ({
  players,
  whitelist,
  npcs,
  onTeleportPlayer,
  onHealPlayer,
  onChangeSpeed,
  onToggleFreeze,
  onKickPlayer,
  onAddWhitelist,
  onRemoveWhitelist
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerData | null>(null);
  const [speedInput, setSpeedInput] = useState<number>(16);
  const [kickReason, setKickReason] = useState<string>('Melanggar aturan komunitas');

  // Whitelist modal state
  const [isAddingWhitelist, setIsAddingWhitelist] = useState(false);
  const [newUserId, setNewUserId] = useState<string>('');
  const [newUsername, setNewUsername] = useState<string>('');
  const [newRole, setNewRole] = useState<AdminRole>('Admin');

  const filteredPlayers = players.filter(
    (p) =>
      p.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(p.userId).includes(searchQuery)
  );

  const handleAddWhitelistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(newUserId);
    if (isNaN(id) || !newUsername.trim()) return;

    onAddWhitelist({
      userId: id,
      username: newUsername.trim(),
      role: newRole,
      addedBy: 'NexusOwner',
      addedAt: new Date().toISOString().replace('T', ' ').substring(0, 19)
    });

    setNewUserId('');
    setNewUsername('');
    setIsAddingWhitelist(false);
  };

  const getRoleBadge = (role: AdminRole) => {
    switch (role) {
      case 'Owner':
        return 'bg-amber-950/80 border-amber-400 text-amber-300';
      case 'SuperAdmin':
        return 'bg-purple-950/80 border-purple-400 text-purple-300';
      case 'Admin':
        return 'bg-cyan-950/80 border-cyan-400 text-cyan-300';
      case 'Moderator':
        return 'bg-emerald-950/80 border-emerald-400 text-emerald-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Whitelist Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pemain berdasarkan Username atau UserId..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-xs text-white placeholder-slate-500 outline-hidden"
          />
        </div>

        <button
          onClick={() => setIsAddingWhitelist(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs tracking-wide shadow-lg shadow-purple-600/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Izin Admin (UserId)</span>
        </button>
      </div>

      {/* Players List Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredPlayers.map((player) => (
          <div
            key={player.userId}
            className={`p-4 rounded-2xl bg-slate-900 border transition-all ${
              selectedPlayer?.userId === player.userId
                ? 'border-cyan-400 shadow-xl shadow-cyan-500/10'
                : 'border-white/10 hover:border-white/20'
            }`}
          >
            {/* Player Info Row */}
            <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-800 border border-cyan-400/30 flex items-center justify-center text-cyan-300 font-bold text-sm">
                  {player.username[0].toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{player.displayName}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${getRoleBadge(player.role)}`}>
                      {player.role}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    @{player.username} · ID: {player.userId}
                  </span>
                </div>
              </div>

              {/* Ping badge */}
              <div className="text-right">
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                  <Activity className="w-3 h-3" />
                  <span>{player.ping}ms</span>
                </span>
                <span className="text-[10px] text-slate-500 block">Server Ping</span>
              </div>
            </div>

            {/* Health & Speed status */}
            <div className="py-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-lg bg-slate-950 border border-white/5">
                <span className="text-[10px] text-slate-400 block">Health</span>
                <span className="font-bold text-rose-400">
                  {player.health}/{player.maxHealth}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-white/5">
                <span className="text-[10px] text-slate-400 block">WalkSpeed</span>
                <span className="font-bold text-amber-400">{player.walkSpeed}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-white/5">
                <span className="text-[10px] text-slate-400 block">Status</span>
                <span className={`font-bold ${player.isFrozen ? 'text-cyan-300' : 'text-emerald-400'}`}>
                  {player.isFrozen ? 'BEKU (Frozen)' : 'Aktif'}
                </span>
              </div>
            </div>

            {/* Quick Admin Actions Toolbar */}
            <div className="pt-2 border-t border-white/5 flex flex-wrap items-center gap-2">
              <button
                onClick={() => onHealPlayer(player.userId)}
                title="Pulihkan HP"
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-500/30 text-emerald-300 text-xs font-semibold cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5" />
                <span>Heal</span>
              </button>

              <button
                onClick={() => onToggleFreeze(player.userId)}
                title={player.isFrozen ? 'Lepas Bekukan' : 'Bekukan Pemain'}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-300 text-xs font-semibold cursor-pointer"
              >
                {player.isFrozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{player.isFrozen ? 'Unfreeze' : 'Freeze'}</span>
              </button>

              {/* Teleport to NPC dropdown */}
              {npcs.length > 0 && (
                <button
                  onClick={() => {
                    const firstNpc = npcs[0];
                    onTeleportPlayer(player.userId, firstNpc.position);
                  }}
                  title="Teleport ke NPC terdekat"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-950/60 hover:bg-purple-900 border border-purple-500/30 text-purple-300 text-xs font-semibold cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>TP to NPC</span>
                </button>
              )}

              <button
                onClick={() => {
                  const reason = prompt('Alasan Kick:', 'Pelanggaran aturan game.');
                  if (reason) onKickPlayer(player.userId, reason);
                }}
                title="Keluarkan dari server"
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer ml-auto"
              >
                <UserX className="w-3.5 h-3.5" />
                <span>Kick</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Admin Whitelist Table */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-400" />
            <h3 className="font-bold text-white text-base">
              Whitelist Administrator Terverifikasi Server ({whitelist.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Server-Side Verified</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="pb-2">Roblox UserId</th>
                <th className="pb-2">Username</th>
                <th className="pb-2">Role Level</th>
                <th className="pb-2">Ditambahkan Oleh</th>
                <th className="pb-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {whitelist.map((w) => (
                <tr key={w.userId} className="hover:bg-white/5">
                  <td className="py-2.5 font-mono text-cyan-300 font-bold">{w.userId}</td>
                  <td className="py-2.5 text-white">{w.username}</td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${getRoleBadge(w.role)}`}>
                      {w.role}
                    </span>
                  </td>
                  <td className="py-2.5 text-slate-400">{w.addedBy}</td>
                  <td className="py-2.5 text-right">
                    {w.role !== 'Owner' && (
                      <button
                        onClick={() => onRemoveWhitelist(w.userId)}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Whitelist Modal */}
      {isAddingWhitelist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-purple-500/40 rounded-2xl p-6 space-y-4 text-white">
            <h3 className="font-bold text-lg text-white">Tambah Administrator Baru</h3>
            <form onSubmit={handleAddWhitelistSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs text-slate-300">Roblox UserId (Angka)</label>
                <input
                  type="number"
                  required
                  placeholder="Contoh: 123456789"
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300">Roblox Username</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Akun Roblox"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300">Tingkat Izin (Role)</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="SuperAdmin">SuperAdmin (Level 3)</option>
                  <option value="Admin">Admin (Level 2)</option>
                  <option value="Moderator">Moderator (Level 1)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingWhitelist(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg"
                >
                  Simpan ke Server
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
