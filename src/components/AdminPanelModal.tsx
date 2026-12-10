import React, { useState } from 'react';
import {
  NPCData,
  PlayerData,
  AuditLog,
  ServerStats,
  AdminRole,
  NPCRole,
  NPCBehavior,
  NPCAnimation,
  ShopItem,
  Vector3D
} from '../types/roblox';
import { ROBLOX_LUAU_SCRIPTS, INSTALLATION_AND_TESTING_GUIDE } from '../data/robloxLuauScripts';
import {
  X,
  Shield,
  Users,
  Bot,
  Activity,
  Code2,
  Sliders,
  Search,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  Zap,
  Copy,
  Check,
  Download,
  AlertTriangle,
  Play,
  Square,
  Compass,
  FileText,
  UserCheck,
  FolderTree,
  ChevronRight,
  Eye,
  Heart,
  Volume2
} from 'lucide-react';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  npcs: NPCData[];
  players: PlayerData[];
  auditLogs: AuditLog[];
  serverStats: ServerStats;
  currentAdminUserId: number;
  onSwitchAdminUserId: (userId: number) => void;
  onSpawnNPC: (npcId: string) => void;
  onDespawnNPC: (npcId: string) => void;
  onUpdateNPC: (npc: NPCData) => void;
  onDeleteNPC: (npcId: string) => void;
  onResetNPC: (npcId: string) => void;
  onAddNPC: (newNpc: NPCData) => void;
  onTeleportTo: (type: 'npc' | 'player', id: string) => void;
  onKickPlayer: (userId: number, reason: string) => void;
  onHealPlayer: (userId: number) => void;
  onFreezePlayer: (userId: number) => void;
  onInspectNPC3D: (npc: NPCData) => void;
  onClearLogs: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  npcs,
  players,
  auditLogs,
  serverStats,
  currentAdminUserId,
  onSwitchAdminUserId,
  onSpawnNPC,
  onDespawnNPC,
  onUpdateNPC,
  onDeleteNPC,
  onResetNPC,
  onAddNPC,
  onTeleportTo,
  onKickPlayer,
  onHealPlayer,
  onFreezePlayer,
  onInspectNPC3D,
  onClearLogs,
}) => {
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'npcs' | 'editor' | 'players' | 'luau' | 'logs'
  >('dashboard');

  // Search & Filter
  const [npcSearch, setNpcSearch] = useState('');
  const [npcFilterRole, setNpcFilterRole] = useState<'all' | NPCRole>('all');
  const [playerSearch, setPlayerSearch] = useState('');
  const [logCategoryFilter, setLogCategoryFilter] = useState<string>('all');

  // NPC Editing State
  const [editingNpc, setEditingNpc] = useState<NPCData | null>(null);

  // Deletion Confirmation Modal State
  const [deletingNpcId, setDeletingNpcId] = useState<string | null>(null);

  // Code Tab state
  const [selectedScriptIndex, setSelectedScriptIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [codeSubView, setCodeSubView] = useState<'scripts' | 'guide'>('scripts');

  // Toast Notification state inside admin modal
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const currentAdminUser = players.find((p) => p.userId === currentAdminUserId) || {
    userId: currentAdminUserId,
    name: 'Unknown User',
    role: 'Guest' as AdminRole,
  };

  const isCurrentAdminAuthorized = ['Owner', 'SuperAdmin', 'Admin'].includes(
    currentAdminUser.role
  );

  // Filtered NPCs
  const filteredNPCs = npcs.filter((npc) => {
    const matchSearch =
      npc.name.toLowerCase().includes(npcSearch.toLowerCase()) ||
      (npc.title || '').toLowerCase().includes(npcSearch.toLowerCase());
    const matchRole = npcFilterRole === 'all' || npc.role === npcFilterRole;
    return matchSearch && matchRole;
  });

  // Filtered Players
  const filteredPlayers = players.filter((p) =>
    (p.name || p.username || '').toLowerCase().includes(playerSearch.toLowerCase())
  );

  // Filtered Logs
  const filteredLogs = auditLogs.filter((log) => {
    if (logCategoryFilter === 'all') return true;
    return log.category === logCategoryFilter;
  });

  // Copy code handler
  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    showToast('Kode Luau berhasil disalin ke clipboard!');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Download Luau Script file
  const handleDownloadScript = (scriptFile: typeof ROBLOX_LUAU_SCRIPTS[0]) => {
    const blob = new Blob([scriptFile.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${scriptFile.name}.luau`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`File ${scriptFile.name}.luau berhasil diunduh!`);
  };

  // Initialize new NPC Template
  const handleCreateNewNPC = () => {
    const newId = `npc-custom-${Date.now().toString().slice(-4)}`;
    const template: NPCData = {
      id: newId,
      name: 'NPC Baru Kustom',
      title: 'Karakter Roblox Luau',
      role: 'civilian',
      isSpawned: true,
      position: { x: (Math.random() - 0.5) * 16, y: 0, z: (Math.random() - 0.5) * 16 },
      rotation: 0,
      walkSpeed: 16,
      health: 100,
      maxHealth: 100,
      behavior: 'idle',
      patrolWaypoints: [{ x: 0, y: 0, z: 0 }],
      guardRadius: 10,
      aggroRadius: 15,
      attackDamage: 10,
      attackCooldown: 1.5,
      respawnTime: 10,
      appearance: {
        skinColor: '#fed7aa',
        torsoColor: '#3b82f6',
        limbColor: '#1e293b',
        facePreset: 'smile',
        hairStyle: 'spikey',
        hairColor: '#00f0ff',
        accessory: 'none',
        rigType: 'R15',
      },
      currentAnimation: 'idle',
      proximityPrompt: {
        enabled: true,
        actionText: 'Bicara',
        objectText: 'Karakter',
        holdDuration: 0.5,
        maxActivationDistance: 12,
        requiresLineOfSight: false,
        keyCode: 'E',
      },
      dialogue: [
        {
          id: 'd-1',
          speaker: 'Karakter',
          text: 'Halo! Saya adalah NPC yang baru dibuat dari Admin Panel.',
          options: [{ id: 'opt-1', label: 'Senang berkenalan denganmu!', action: 'close' }],
        },
      ],
    };

    onAddNPC(template);
    setEditingNpc(template);
    setActiveTab('editor');
    showToast('NPC baru berhasil dibuat dan masuk ke editor!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-6xl h-[92vh] bg-slate-950 border border-cyan-500/40 rounded-2xl shadow-2xl shadow-cyan-950/60 flex flex-col overflow-hidden text-slate-100">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
              <Zap className="w-5 h-5 text-slate-950 font-black" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black tracking-wide text-white uppercase">
                  Roblox Studio Admin Panel & NPC Manager
                </h2>
                <span className="hidden sm:inline px-2 py-0.5 text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40 rounded">
                  Luau v2.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Server-Validated · Token Bucket Rate Limited · PathfindingService AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* UserId Authorization Status & Switcher */}
            <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl">
              <span className="text-[11px] text-slate-400 hidden md:inline">Simulasi User:</span>
              <select
                value={currentAdminUserId}
                onChange={(e) => onSwitchAdminUserId(Number(e.target.value))}
                className="bg-transparent text-xs font-mono font-bold text-cyan-300 focus:outline-none cursor-pointer"
              >
                {players.map((p) => (
                  <option key={p.userId} value={p.userId} className="bg-slate-900 text-slate-200">
                    {p.name} [{p.role}] (ID: {p.userId})
                  </option>
                ))}
              </select>
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isCurrentAdminAuthorized ? 'bg-emerald-400 shadow-sm shadow-emerald-400/80' : 'bg-red-500'
                }`}
                title={isCurrentAdminAuthorized ? 'Otoritas Admin Aktif' : 'Akses Tamu / Terbatas'}
              />
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-900/40 overflow-x-auto scrollbar-none">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Activity },
            { id: 'npcs', label: `NPC Manager (${npcs.length})`, icon: Bot },
            { id: 'editor', label: '3D NPC Editor', icon: Sliders },
            { id: 'players', label: `Pemain (${players.length})`, icon: Users },
            { id: 'luau', label: 'Roblox Luau Code', icon: Code2 },
            { id: 'logs', label: `Audit Logs (${auditLogs.length})`, icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold whitespace-nowrap border-b-2 transition-all ${
                  isActive
                    ? 'border-cyan-400 text-cyan-300 bg-cyan-950/30'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Global Toast Alert */}
        {toastMessage && (
          <div className="absolute top-16 right-6 z-50 px-4 py-2 bg-cyan-950/95 border border-cyan-400 text-cyan-200 text-xs rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Tab Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/80">
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Telemetry Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col justify-between">
                  <div className="text-[11px] font-mono text-slate-400 uppercase">Server Status</div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
                      {serverStats.serverFps} FPS
                    </span>
                    <span className="text-[10px] text-emerald-500">60 Hz Tick</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-2 font-mono">
                    Uptime: {Math.floor((serverStats.uptimeSeconds || 0) / 60)}m {(serverStats.uptimeSeconds || 0) % 60}s
                  </div>
                </div>

                <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col justify-between">
                  <div className="text-[11px] font-mono text-slate-400 uppercase">Active NPCs</div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-xl sm:text-2xl font-black text-cyan-400 font-mono">
                      {npcs.filter((n) => n.isSpawned).length}
                    </span>
                    <span className="text-[10px] text-slate-400">/ {npcs.length} Total</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-2">
                    PathfindingService AI Loop: Aktif
                  </div>
                </div>

                <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col justify-between">
                  <div className="text-[11px] font-mono text-slate-400 uppercase">Pemain Terkoneksi</div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-xl sm:text-2xl font-black text-purple-400 font-mono">
                      {players.length}
                    </span>
                    <span className="text-[10px] text-purple-300 font-mono">~{serverStats.networkPingMs}ms</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-2">
                    Otoritas UserId: Server-Side
                  </div>
                </div>

                <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col justify-between">
                  <div className="text-[11px] font-mono text-slate-400 uppercase">Keamanan & Audit</div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
                      {auditLogs.length}
                    </span>
                    <span className="text-[10px] text-amber-500">Logs</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-2">
                    Token Bucket: 60 req/min
                  </div>
                </div>
              </div>

              {/* Server Security Notice */}
              <div className="p-4 bg-slate-900/90 border border-cyan-500/30 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-cyan-950 text-cyan-400 rounded-xl border border-cyan-500/40">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      Status Otoritas Admin: {currentAdminUser.name} ({currentAdminUser.role})
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {isCurrentAdminAuthorized
                        ? 'Identitas UserId divalidasi server melalui Config.AdminUserIds. Semua aksi diizinkan.'
                        : 'Peringatan: Akun Guest tidak memiliki hak akses eksekusi RemoteFunction. Request akan ditolak di server.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      npcs.forEach((n) => onSpawnNPC(n.id));
                      showToast('Seluruh NPC di-spawn ke Workspace!');
                    }}
                    className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-md shadow-cyan-600/30"
                  >
                    Spawn Semua NPC
                  </button>
                  <button
                    onClick={() => {
                      npcs.forEach((n) => onDespawnNPC(n.id));
                      showToast('Seluruh NPC di-despawn dari Workspace!');
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition-colors"
                  >
                    Despawn Semua
                  </button>
                </div>
              </div>

              {/* Quick Jump & Architecture Guide */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
                  <h4 className="text-xs font-bold text-cyan-400 flex items-center gap-2 mb-2">
                    <FolderTree className="w-4 h-4" />
                    <span>Alur Eksekusi Aman Luau</span>
                  </h4>
                  <ul className="text-xs text-slate-300 space-y-2">
                    <li className="flex items-start gap-2">
                      <span className="text-cyan-400 font-mono">1.</span>
                      <span>Client mengirim permintaan melalui <code className="text-cyan-300">RemoteFunction:InvokeServer</code>.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-cyan-400 font-mono">2.</span>
                      <span><code className="text-purple-300">AdminServer.luau</code> memverifikasi token-bucket rate limiter dan kecocokan UserId.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-cyan-400 font-mono">3.</span>
                      <span><code className="text-purple-300">NPCManagerServer.luau</code> mengeksekusi pathfinding, patroli, atau spawn model R15 ke <code className="text-slate-400">Workspace.NPC_Entities</code>.</span>
                    </li>
                  </ul>
                </div>

                <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
                  <h4 className="text-xs font-bold text-purple-400 flex items-center gap-2 mb-2">
                    <Zap className="w-4 h-4" />
                    <span>Dukungan Android & Touch Screen</span>
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Sistem ini mendeteksi <code className="text-cyan-300">UserInputService.TouchEnabled</code> secara otomatis. Pada perangkat seluler, tombol aksi memiliki ukuran minimum 44px dengan joystick sentuh analog untuk menggerakkan avatar dan tombol floating interaksi [E].
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: NPC MANAGER LIST */}
          {activeTab === 'npcs' && (
            <div className="space-y-4">
              {/* Filter & Action Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 max-w-md">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Cari nama NPC atau gelar..."
                      value={npcSearch}
                      onChange={(e) => setNpcSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <select
                    value={npcFilterRole}
                    onChange={(e) => setNpcFilterRole(e.target.value as any)}
                    className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="all">Semua Peran</option>
                    <option value="merchant">Merchant (Pedagang)</option>
                    <option value="guard">Guard (Penjaga)</option>
                    <option value="guide">Guide (Pemandu)</option>
                    <option value="enemy">Enemy (Musuh)</option>
                    <option value="civilian">Civilian (Warga)</option>
                  </select>
                </div>

                <button
                  onClick={handleCreateNewNPC}
                  className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition-all active:scale-95"
                >
                  <Plus className="w-4 h-4 font-black" />
                  <span>Tambah NPC Baru</span>
                </button>
              </div>

              {/* NPCs Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredNPCs.map((npc) => (
                  <div
                    key={npc.id}
                    className="p-4 bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col justify-between transition-all"
                  >
                    <div>
                      {/* Top Role & Status */}
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-2 py-0.5 text-[10px] uppercase font-mono font-bold rounded border ${
                            npc.role === 'merchant'
                              ? 'text-amber-400 bg-amber-950/60 border-amber-500/40'
                              : npc.role === 'guard'
                              ? 'text-blue-400 bg-blue-950/60 border-blue-500/40'
                              : npc.role === 'guide'
                              ? 'text-cyan-400 bg-cyan-950/60 border-cyan-500/40'
                              : npc.role === 'enemy'
                              ? 'text-red-400 bg-red-950/60 border-red-500/40'
                              : 'text-purple-400 bg-purple-950/60 border-purple-500/40'
                          }`}
                        >
                          {npc.role}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              npc.isSpawned ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                            }`}
                          />
                          <span className="text-[10px] font-mono text-slate-400">
                            {npc.isSpawned ? 'Spawned' : 'Despawned'}
                          </span>
                        </div>
                      </div>

                      {/* Name & Title */}
                      <h4 className="text-sm font-bold text-white mt-2">{npc.name}</h4>
                      <p className="text-[11px] text-slate-400">{npc.title}</p>

                      {/* Stats Overview */}
                      <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800 text-[11px] font-mono">
                        <div>
                          <div className="text-slate-500">HP</div>
                          <div className="font-bold text-emerald-400">
                            {npc.health}/{npc.maxHealth}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Speed</div>
                          <div className="font-bold text-cyan-400">{npc.walkSpeed} s/s</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Behavior</div>
                          <div className="font-bold text-purple-400 capitalize">{npc.behavior}</div>
                        </div>
                      </div>

                      {/* Spatial Position */}
                      <div className="mt-2 text-[10px] font-mono text-slate-500">
                        Pos: X:{npc.position.x.toFixed(1)} Y:{npc.position.y.toFixed(1)} Z:
                        {npc.position.z.toFixed(1)} · Rot: {npc.rotation}°
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            if (npc.isSpawned) {
                              onDespawnNPC(npc.id);
                              showToast(`NPC ${npc.name} di-despawn`);
                            } else {
                              onSpawnNPC(npc.id);
                              showToast(`NPC ${npc.name} di-spawn`);
                            }
                          }}
                          className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                            npc.isSpawned
                              ? 'bg-amber-950/60 text-amber-300 hover:bg-amber-900 border border-amber-500/40'
                              : 'bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900 border border-emerald-500/40'
                          }`}
                        >
                          {npc.isSpawned ? 'Despawn' : 'Spawn'}
                        </button>

                        <button
                          onClick={() => {
                            onTeleportTo('npc', npc.id);
                            showToast(`Teleportasi ke NPC: ${npc.name}`);
                          }}
                          title="Teleport ke NPC"
                          className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <Compass className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => {
                            onInspectNPC3D(npc);
                            setEditingNpc(npc);
                            setActiveTab('editor');
                          }}
                          title="Preview 3D 360°"
                          className="p-1.5 text-slate-400 hover:text-purple-400 hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingNpc(npc);
                            setActiveTab('editor');
                          }}
                          title="Edit Parameter"
                          className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => {
                            onResetNPC(npc.id);
                            showToast(`NPC ${npc.name} di-reset`);
                          }}
                          title="Reset Status"
                          className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setDeletingNpcId(npc.id)}
                          title="Hapus NPC"
                          className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: NPC 3D EDITOR */}
          {activeTab === 'editor' && (
            <div>
              {editingNpc ? (
                <div className="space-y-6">
                  {/* Editor Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <span>Edit NPC: {editingNpc.name}</span>
                        <span className="text-xs font-mono text-cyan-400">({editingNpc.id})</span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Sesuaikan parameter penampilan, koordinat posisi, kecepatan, perilaku AI, dialog, dan ProximityPrompt.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          onInspectNPC3D(editingNpc);
                          showToast('Memuat NPC ke Viewport 3D 360° Studio');
                        }}
                        className="px-3 py-1.5 bg-purple-950/60 border border-purple-500/40 text-purple-300 hover:bg-purple-900 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Preview 3D 360°</span>
                      </button>

                      <button
                        onClick={() => {
                          onUpdateNPC(editingNpc);
                          showToast('Perubahan NPC berhasil disimpan!');
                        }}
                        className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow-md shadow-cyan-500/20"
                      >
                        Simpan Perubahan
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Column 1: Identity, Stats & Spatial */}
                    <div className="space-y-4">
                      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
                        <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                          Identitas & Peran
                        </h4>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Nama NPC</label>
                            <input
                              type="text"
                              value={editingNpc.name}
                              onChange={(e) =>
                                setEditingNpc({ ...editingNpc, name: e.target.value })
                              }
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Gelar / Sub-title</label>
                            <input
                              type="text"
                              value={editingNpc.title || ''}
                              onChange={(e) =>
                                setEditingNpc({ ...editingNpc, title: e.target.value })
                              }
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Peran (Role)</label>
                            <select
                              value={editingNpc.role}
                              onChange={(e) =>
                                setEditingNpc({ ...editingNpc, role: e.target.value as NPCRole })
                              }
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                            >
                              <option value="merchant">Merchant (Pedagang)</option>
                              <option value="guard">Guard (Penjaga)</option>
                              <option value="guide">Guide (Pemandu)</option>
                              <option value="enemy">Enemy (Musuh)</option>
                              <option value="civilian">Civilian (Warga)</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Perilaku AI</label>
                            <select
                              value={editingNpc.behavior}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  behavior: e.target.value as NPCBehavior,
                                })
                              }
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                            >
                              <option value="idle">Idle (Diam di tempat)</option>
                              <option value="patrol">Patrol (Patroli Waypoints)</option>
                              <option value="follow">Follow (Ikuti Pemain Terdekat)</option>
                              <option value="guard">Guard (Jaga Perimeter)</option>
                              <option value="pathfind">Pathfind (A* Navigation)</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Position & Spatial Parameters */}
                      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
                        <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                          Posisi (Workspace Studs) & Rotasi
                        </h4>

                        <div className="grid grid-cols-4 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-500 font-mono block mb-1">X (Studs)</label>
                            <input
                              type="number"
                              value={editingNpc.position.x}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  position: { ...editingNpc.position, x: Number(e.target.value) },
                                })
                              }
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-500 font-mono block mb-1">Y (Tinggi)</label>
                            <input
                              type="number"
                              value={editingNpc.position.y}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  position: { ...editingNpc.position, y: Number(e.target.value) },
                                })
                              }
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-500 font-mono block mb-1">Z (Studs)</label>
                            <input
                              type="number"
                              value={editingNpc.position.z}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  position: { ...editingNpc.position, z: Number(e.target.value) },
                                })
                              }
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-500 font-mono block mb-1">Rotasi (°)</label>
                            <input
                              type="number"
                              min={0}
                              max={360}
                              value={editingNpc.rotation}
                              onChange={(e) =>
                                setEditingNpc({ ...editingNpc, rotation: Number(e.target.value) })
                              }
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white"
                            />
                          </div>
                        </div>

                        {/* Health and WalkSpeed */}
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-slate-400">WalkSpeed</span>
                              <span className="font-mono text-cyan-300">{editingNpc.walkSpeed} studs/s</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={40}
                              value={editingNpc.walkSpeed}
                              onChange={(e) =>
                                setEditingNpc({ ...editingNpc, walkSpeed: Number(e.target.value) })
                              }
                              className="w-full accent-cyan-400 cursor-pointer"
                            />
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-slate-400">Max Health (HP)</span>
                              <span className="font-mono text-emerald-400">{editingNpc.maxHealth}</span>
                            </div>
                            <input
                              type="range"
                              min={10}
                              max={1000}
                              step={10}
                              value={editingNpc.maxHealth}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  maxHealth: Number(e.target.value),
                                  health: Math.min(editingNpc.health, Number(e.target.value)),
                                })
                              }
                              className="w-full accent-emerald-400 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Column 2: Appearance & ProximityPrompt */}
                    <div className="space-y-4">
                      {/* Appearance Customizer */}
                      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
                        <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider">
                          Kustomisasi Penampilan (R15 Rig)
                        </h4>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Wajah (Face)</label>
                            <select
                              value={editingNpc.appearance.facePreset}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  appearance: {
                                    ...editingNpc.appearance,
                                    facePreset: e.target.value as any,
                                  },
                                })
                              }
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                            >
                              <option value="smile">Smile (Senyum)</option>
                              <option value="knight">Knight Visor</option>
                              <option value="cute">Cute Anime</option>
                              <option value="evil">Evil Eyes</option>
                              <option value="determined">Determined</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Rambut / Topi</label>
                            <select
                              value={editingNpc.appearance.hairStyle}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  appearance: {
                                    ...editingNpc.appearance,
                                    hairStyle: e.target.value as any,
                                  },
                                })
                              }
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                            >
                              <option value="none">Tanpa Rambut</option>
                              <option value="spikey">Spikey Neon</option>
                              <option value="tophat">Top Hat</option>
                              <option value="helmet">Knight Helmet</option>
                              <option value="crown">Royal Crown</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Aksesori</label>
                            <select
                              value={editingNpc.appearance.accessory}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  appearance: {
                                    ...editingNpc.appearance,
                                    accessory: e.target.value as any,
                                  },
                                })
                              }
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                            >
                              <option value="none">Tanpa Aksesori</option>
                              <option value="katana">Neon Katana</option>
                              <option value="shield">Energy Shield</option>
                              <option value="wings">Cosmic Wings</option>
                              <option value="goggles">Cyber Goggles</option>
                            </select>
                          </div>
                        </div>

                        {/* Colors */}
                        <div className="grid grid-cols-3 gap-2 pt-2">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Kulit</label>
                            <input
                              type="color"
                              value={editingNpc.appearance.skinColor}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  appearance: {
                                    ...editingNpc.appearance,
                                    skinColor: e.target.value,
                                  },
                                })
                              }
                              className="w-full h-8 bg-slate-950 border border-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Torso / Baju</label>
                            <input
                              type="color"
                              value={editingNpc.appearance.torsoColor}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  appearance: {
                                    ...editingNpc.appearance,
                                    torsoColor: e.target.value,
                                  },
                                })
                              }
                              className="w-full h-8 bg-slate-950 border border-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Celana / Kaki</label>
                            <input
                              type="color"
                              value={editingNpc.appearance.limbColor}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  appearance: {
                                    ...editingNpc.appearance,
                                    limbColor: e.target.value,
                                  },
                                })
                              }
                              className="w-full h-8 bg-slate-950 border border-slate-800 rounded-lg cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      {/* ProximityPrompt Parameters */}
                      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                            Roblox ProximityPrompt
                          </h4>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingNpc.proximityPrompt.enabled}
                              onChange={(e) =>
                                setEditingNpc({
                                  ...editingNpc,
                                  proximityPrompt: {
                                    ...editingNpc.proximityPrompt,
                                    enabled: e.target.checked,
                                  },
                                })
                              }
                              className="w-4 h-4 accent-cyan-400 rounded cursor-pointer"
                            />
                            <span className="text-xs text-slate-300">Aktifkan Prompt</span>
                          </label>
                        </div>

                        {editingNpc.proximityPrompt.enabled && (
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">ActionText</label>
                              <input
                                type="text"
                                value={editingNpc.proximityPrompt.actionText}
                                onChange={(e) =>
                                  setEditingNpc({
                                    ...editingNpc,
                                    proximityPrompt: {
                                      ...editingNpc.proximityPrompt,
                                      actionText: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Contoh: Bicara"
                                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">ObjectText</label>
                              <input
                                type="text"
                                value={editingNpc.proximityPrompt.objectText}
                                onChange={(e) =>
                                  setEditingNpc({
                                    ...editingNpc,
                                    proximityPrompt: {
                                      ...editingNpc.proximityPrompt,
                                      objectText: e.target.value,
                                    },
                                  })
                                }
                                placeholder="Contoh: Gideon"
                                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">
                                HoldDuration ({editingNpc.proximityPrompt.holdDuration}s)
                              </label>
                              <input
                                type="range"
                                min={0}
                                max={2}
                                step={0.1}
                                value={editingNpc.proximityPrompt.holdDuration}
                                onChange={(e) =>
                                  setEditingNpc({
                                    ...editingNpc,
                                    proximityPrompt: {
                                      ...editingNpc.proximityPrompt,
                                      holdDuration: Number(e.target.value),
                                    },
                                  })
                                }
                                className="w-full accent-amber-400 cursor-pointer"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">
                                MaxDistance ({editingNpc.proximityPrompt.maxActivationDistance} studs)
                              </label>
                              <input
                                type="range"
                                min={5}
                                max={30}
                                value={editingNpc.proximityPrompt.maxActivationDistance}
                                onChange={(e) =>
                                  setEditingNpc({
                                    ...editingNpc,
                                    proximityPrompt: {
                                      ...editingNpc.proximityPrompt,
                                      maxActivationDistance: Number(e.target.value),
                                    },
                                  })
                                }
                                className="w-full accent-amber-400 cursor-pointer"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center text-slate-400 space-y-3">
                  <Bot className="w-12 h-12 mx-auto text-slate-600 animate-pulse" />
                  <p className="text-sm">Belum ada NPC yang dipilih untuk diedit.</p>
                  <button
                    onClick={() => setActiveTab('npcs')}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold rounded-xl"
                  >
                    Buka Daftar NPC
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PLAYERS */}
          {activeTab === 'players' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Cari pemain di server..."
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  Total Pemain: {players.length}
                </div>
              </div>

              {/* Players Table */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 font-mono text-[11px] border-b border-slate-800">
                    <tr>
                      <th className="p-3">Pemain</th>
                      <th className="p-3">UserId</th>
                      <th className="p-3">Role / Izin</th>
                      <th className="p-3">Ping</th>
                      <th className="p-3">Kesehatan</th>
                      <th className="p-3">Posisi</th>
                      <th className="p-3 text-right">Aksi Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredPlayers.map((player) => (
                      <tr key={player.userId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-3 font-bold text-white flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px]">
                            👤
                          </div>
                          <span>{player.name}</span>
                          {player.isFrozen && (
                            <span className="px-1.5 py-0.5 bg-blue-950 text-blue-300 text-[9px] rounded border border-blue-500/40">
                              FROZEN
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-mono text-slate-400">{player.userId}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded ${
                              player.role === 'Owner'
                                ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                                : player.role === 'SuperAdmin'
                                ? 'bg-purple-950 text-purple-300 border border-purple-500/40'
                                : player.role === 'Admin'
                                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                                : player.role === 'Moderator'
                                ? 'bg-blue-950 text-blue-300 border border-blue-500/40'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {player.role}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-400">{player.ping}ms</td>
                        <td className="p-3 font-mono text-emerald-400">
                          {player.health}/{player.maxHealth} HP
                        </td>
                        <td className="p-3 font-mono text-slate-500 text-[10px]">
                          X:{player.position.x.toFixed(0)} Z:{player.position.z.toFixed(0)}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                onTeleportTo('player', String(player.userId));
                                showToast(`Teleportasi ke pemain: ${player.name}`);
                              }}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] rounded transition-colors"
                            >
                              Teleport
                            </button>
                            <button
                              onClick={() => {
                                onHealPlayer(player.userId);
                                showToast(`Memulihkan HP pemain: ${player.name}`);
                              }}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[11px] rounded transition-colors"
                            >
                              Heal
                            </button>
                            <button
                              onClick={() => {
                                onFreezePlayer(player.userId);
                                showToast(`Toggle Freeze pemain: ${player.name}`);
                              }}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-blue-300 text-[11px] rounded transition-colors"
                            >
                              Freeze
                            </button>
                            <button
                              onClick={() => {
                                onKickPlayer(player.userId, 'Dikeluarkan oleh admin');
                                showToast(`Kick pemain: ${player.name}`);
                              }}
                              className="px-2 py-1 bg-red-950/60 hover:bg-red-900 text-red-300 text-[11px] rounded border border-red-500/40 transition-colors"
                            >
                              Kick
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: ROBLOX LUAU CODE & GUIDE */}
          {activeTab === 'luau' && (
            <div className="space-y-4">
              {/* Sub-view switch: Scripts vs Guide */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                  <button
                    onClick={() => setCodeSubView('scripts')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                      codeSubView === 'scripts'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Koleksi File Luau ({ROBLOX_LUAU_SCRIPTS.length})
                  </button>
                  <button
                    onClick={() => setCodeSubView('guide')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                      codeSubView === 'guide'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Panduan Setup & Pengujian Studio
                  </button>
                </div>

                {codeSubView === 'scripts' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyCode(ROBLOX_LUAU_SCRIPTS[selectedScriptIndex].code)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors border border-slate-700"
                    >
                      {copiedCode ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{copiedCode ? 'Tersalin!' : 'Salin Kode'}</span>
                    </button>

                    <button
                      onClick={() =>
                        handleDownloadScript(ROBLOX_LUAU_SCRIPTS[selectedScriptIndex])
                      }
                      className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh .luau</span>
                    </button>
                  </div>
                )}
              </div>

              {codeSubView === 'scripts' ? (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Explorer Tree Sidebar */}
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="text-[11px] font-mono text-slate-500 uppercase px-2 py-1">
                      Roblox Explorer
                    </div>
                    {ROBLOX_LUAU_SCRIPTS.map((script, idx) => {
                      const isSelected = selectedScriptIndex === idx;
                      return (
                        <button
                          key={script.path}
                          onClick={() => setSelectedScriptIndex(idx)}
                          className={`w-full text-left p-2.5 rounded-lg text-xs font-mono flex items-center justify-between transition-colors ${
                            isSelected
                              ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-500/40 font-bold'
                              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-[10px] text-slate-500">
                              {script.type === 'ModuleScript'
                                ? '📦'
                                : script.type === 'LocalScript'
                                ? '💻'
                                : '⚙️'}
                            </span>
                            <span className="truncate">{script.name}</span>
                          </div>
                          <ChevronRight
                            className={`w-3.5 h-3.5 ${
                              isSelected ? 'text-cyan-400' : 'text-slate-600'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* Code Viewer */}
                  <div className="md:col-span-3 bg-slate-900/95 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
                    <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                      <div className="font-mono text-xs text-cyan-300">
                        {ROBLOX_LUAU_SCRIPTS[selectedScriptIndex].path}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {ROBLOX_LUAU_SCRIPTS[selectedScriptIndex].type}
                      </span>
                    </div>

                    <div className="p-3 bg-slate-950/40 border-b border-slate-800 text-xs text-slate-400">
                      {ROBLOX_LUAU_SCRIPTS[selectedScriptIndex].description}
                    </div>

                    <pre className="p-4 overflow-x-auto text-xs font-mono text-cyan-100 bg-[#08090f] leading-relaxed max-h-[50vh]">
                      <code>{ROBLOX_LUAU_SCRIPTS[selectedScriptIndex].code}</code>
                    </pre>
                  </div>
                </div>
              ) : (
                /* Guide View */
                <div className="p-6 bg-slate-900/80 border border-slate-800 rounded-xl prose prose-invert max-w-none text-xs text-slate-300 leading-relaxed max-h-[55vh] overflow-y-auto">
                  <div className="whitespace-pre-line font-sans">
                    {INSTALLATION_AND_TESTING_GUIDE}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: AUDIT LOGS */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <select
                    value={logCategoryFilter}
                    onChange={(e) => setLogCategoryFilter(e.target.value)}
                    className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="all">Semua Kategori</option>
                    <option value="spawn">Spawn / Despawn</option>
                    <option value="edit">Edit Konfigurasi</option>
                    <option value="delete">Hapus</option>
                    <option value="security">Keamanan & Izin</option>
                    <option value="player">Tindakan Pemain</option>
                  </select>

                  <span className="text-xs text-slate-500 font-mono">
                    {filteredLogs.length} aktivitas tercatat
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const dataStr =
                        'data:text/json;charset=utf-8,' +
                        encodeURIComponent(JSON.stringify(auditLogs, null, 2));
                      const downloadAnchor = document.createElement('a');
                      downloadAnchor.setAttribute('href', dataStr);
                      downloadAnchor.setAttribute('download', 'roblox_audit_logs.json');
                      downloadAnchor.click();
                      showToast('Log audit berhasil diexport ke file JSON!');
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>

                  <button
                    onClick={onClearLogs}
                    className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900 text-red-300 border border-red-500/40 text-xs font-semibold rounded-lg transition-colors"
                  >
                    Bersihkan Log
                  </button>
                </div>
              </div>

              {/* Logs Table */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
                    <tr>
                      <th className="p-3">Waktu (UTC)</th>
                      <th className="p-3">Admin</th>
                      <th className="p-3">Aksi</th>
                      <th className="p-3">Kategori</th>
                      <th className="p-3">Detail</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-3 text-slate-400 text-[11px] whitespace-nowrap">
                          {log.timestamp}
                        </td>
                        <td className="p-3 font-bold text-white whitespace-nowrap">
                          {log.adminName} ({log.adminUserId})
                        </td>
                        <td className="p-3 text-cyan-300 whitespace-nowrap">{log.action}</td>
                        <td className="p-3 text-purple-300 uppercase text-[10px]">
                          {log.category}
                        </td>
                        <td className="p-3 text-slate-300">{log.details}</td>
                        <td className="p-3 text-right">
                          <span
                            className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded ${
                              log.status === 'success'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                                : log.status === 'denied'
                                ? 'bg-red-950 text-red-300 border border-red-500/40'
                                : 'bg-amber-950 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Delete Confirmation Modal Overlay */}
        {deletingNpcId && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-sm p-5 bg-slate-900 border border-red-500/50 rounded-2xl shadow-2xl space-y-4">
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-6 h-6" />
                <h4 className="text-sm font-bold text-white">Konfirmasi Hapus NPC</h4>
              </div>
              <p className="text-xs text-slate-300">
                Apakah Anda yakin ingin menghapus konfigurasi dan model NPC ini secara permanen dari server? Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setDeletingNpcId(null)}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    onDeleteNPC(deletingNpcId);
                    setDeletingNpcId(null);
                    showToast('NPC berhasil dihapus permanen.');
                  }}
                  className="px-3.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-colors shadow-lg shadow-red-600/30"
                >
                  Hapus Permanen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
