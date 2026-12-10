import React, { useState } from 'react';
import { NpcData, NpcArchetype, NpcBehavior, Waypoint, DialogueNode, MerchantItem } from '../types/roblox';
import {
  X,
  Save,
  Trash2,
  Plus,
  Sliders,
  Palette,
  Bot,
  MessageSquare,
  Sparkles,
  MapPin,
  Shield,
  Heart,
  Zap,
  ShoppingBag,
  Award,
  AlertTriangle
} from 'lucide-react';

interface NpcEditorModalProps {
  isOpen: boolean;
  npc: NpcData | null;
  onClose: () => void;
  onSave: (updatedNpc: NpcData) => void;
}

type TabType = 'general' | 'appearance' | 'behavior' | 'proximity' | 'dialogue';

export const NpcEditorModal: React.FC<NpcEditorModalProps> = ({
  isOpen,
  npc,
  onClose,
  onSave
}) => {
  if (!isOpen || !npc) return null;

  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [formData, setFormData] = useState<NpcData>(JSON.parse(JSON.stringify(npc)));
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleTextChange = (field: keyof NpcData, val: any) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handlePositionChange = (axis: 'x' | 'y' | 'z', val: number) => {
    setFormData((prev) => ({
      ...prev,
      position: { ...prev.position, [axis]: val }
    }));
  };

  const handleAppearanceChange = (key: string, val: any) => {
    setFormData((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, [key]: val }
    }));
  };

  const handleProximityChange = (key: string, val: any) => {
    setFormData((prev) => ({
      ...prev,
      proximityPrompt: { ...prev.proximityPrompt, [key]: val }
    }));
  };

  // Waypoints management
  const handleAddWaypoint = () => {
    const newWp: Waypoint = {
      id: `wp-${Date.now()}`,
      x: formData.position.x + (Math.random() * 10 - 5),
      y: formData.position.y,
      z: formData.position.z + (Math.random() * 10 - 5),
      waitTime: 2
    };
    setFormData((prev) => ({
      ...prev,
      waypoints: [...(prev.waypoints || []), newWp]
    }));
  };

  const handleRemoveWaypoint = (wpId: string) => {
    setFormData((prev) => ({
      ...prev,
      waypoints: (prev.waypoints || []).filter((w) => w.id !== wpId)
    }));
  };

  const handleWaypointChange = (wpId: string, field: keyof Waypoint, val: number) => {
    setFormData((prev) => ({
      ...prev,
      waypoints: (prev.waypoints || []).map((w) => (w.id === wpId ? { ...w, [field]: val } : w))
    }));
  };

  // Save handler with rigorous input validation
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setValidationError('Nama NPC tidak boleh kosong.');
      setActiveTab('general');
      return;
    }
    if (formData.health <= 0 || formData.maxHealth <= 0) {
      setValidationError('Kesehatan NPC harus lebih besar dari 0.');
      setActiveTab('general');
      return;
    }
    if (formData.walkSpeed < 0 || formData.walkSpeed > 150) {
      setValidationError('Kecepatan (WalkSpeed) harus berada di antara 0 dan 150.');
      setActiveTab('general');
      return;
    }

    setValidationError(null);
    onSave(formData);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-md animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl shadow-cyan-500/10 flex flex-col text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                <span>Edit NPC: {formData.name}</span>
                <span className="text-xs uppercase font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/40">
                  {formData.archetype}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Konfigurasi properti Humanoid, PathfindingService, ProximityPrompt, dan penampilan Roblox Studio.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation (Responsive Large Touch Targets) */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-white/10 bg-slate-950/40 overflow-x-auto no-scrollbar">
          {[
            { id: 'general', label: 'Umum & Status', icon: Sliders },
            { id: 'appearance', label: 'Penampilan 3D', icon: Palette },
            { id: 'behavior', label: 'AI & Pathfinding', icon: Bot },
            { id: 'proximity', label: 'ProximityPrompt', icon: Sparkles },
            { id: 'dialogue', label: 'Dialog & Quest', icon: MessageSquare }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-cyan-300 border-t-2 border-x border-cyan-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {validationError && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* TAB 1: GENERAL STATS */}
          {activeTab === 'general' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Nama Lengkap NPC</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => handleTextChange('name', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-xs text-white outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Arketipe / Role</label>
                  <select
                    value={formData.archetype}
                    onChange={(e) => handleTextChange('archetype', e.target.value as NpcArchetype)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-xs text-white outline-hidden"
                  >
                    <option value="merchant">Pedagang (Merchant)</option>
                    <option value="guard">Penjaga (Guard)</option>
                    <option value="guide">Pemandu (Guide)</option>
                    <option value="enemy">Musuh (Hostile Enemy)</option>
                    <option value="quest_giver">Pemberi Quest (Quest Giver)</option>
                  </select>
                </div>
              </div>

              {/* Health, Speed, Respawn */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-950 border border-white/5 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                    <span>Health</span>
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={formData.health}
                    onChange={(e) => handleTextChange('health', Number(e.target.value))}
                    className="w-full p-1 bg-transparent border-b border-slate-700 text-sm font-bold text-white outline-hidden"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-white/5 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    <span>Max Health</span>
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={formData.maxHealth}
                    onChange={(e) => handleTextChange('maxHealth', Number(e.target.value))}
                    className="w-full p-1 bg-transparent border-b border-slate-700 text-sm font-bold text-white outline-hidden"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-white/5 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>WalkSpeed</span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={150}
                    value={formData.walkSpeed}
                    onChange={(e) => handleTextChange('walkSpeed', Number(e.target.value))}
                    className="w-full p-1 bg-transparent border-b border-slate-700 text-sm font-bold text-white outline-hidden"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-white/5 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-purple-400" />
                    <span>Attack Damage</span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formData.attackDamage}
                    onChange={(e) => handleTextChange('attackDamage', Number(e.target.value))}
                    className="w-full p-1 bg-transparent border-b border-slate-700 text-sm font-bold text-white outline-hidden"
                  />
                </div>
              </div>

              {/* Coordinates (X, Y, Z, Yaw) */}
              <div className="p-4 rounded-xl bg-slate-950 border border-white/10 space-y-3">
                <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>Posisi & Orientasi Dunia (Workspace Coordinates)</span>
                </span>
                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400">Posisi X</label>
                    <input
                      type="number"
                      step={0.5}
                      value={formData.position.x}
                      onChange={(e) => handlePositionChange('x', parseFloat(e.target.value))}
                      className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Posisi Y (Tinggi)</label>
                    <input
                      type="number"
                      step={0.5}
                      value={formData.position.y}
                      onChange={(e) => handlePositionChange('y', parseFloat(e.target.value))}
                      className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Posisi Z</label>
                    <input
                      type="number"
                      step={0.5}
                      value={formData.position.z}
                      onChange={(e) => handlePositionChange('z', parseFloat(e.target.value))}
                      className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Rotasi (Yaw °)</label>
                    <input
                      type="number"
                      value={formData.rotation.yaw}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          rotation: { ...prev.rotation, yaw: parseFloat(e.target.value) }
                        }))
                      }
                      className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: APPEARANCE */}
          {activeTab === 'appearance' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Warna Kulit</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.appearance.skinColor}
                      onChange={(e) => handleAppearanceChange('skinColor', e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                    />
                    <span className="text-xs font-mono text-slate-400">{formData.appearance.skinColor}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Warna Baju (Torso)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.appearance.torsoColor}
                      onChange={(e) => handleAppearanceChange('torsoColor', e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                    />
                    <span className="text-xs font-mono text-slate-400">{formData.appearance.torsoColor}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Warna Celana</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.appearance.legsColor}
                      onChange={(e) => handleAppearanceChange('legsColor', e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                    />
                    <span className="text-xs font-mono text-slate-400">{formData.appearance.legsColor}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-300">Warna Rambut</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.appearance.hairColor}
                      onChange={(e) => handleAppearanceChange('hairColor', e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                    />
                    <span className="text-xs font-mono text-slate-400">{formData.appearance.hairColor}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Ekspresi Wajah (Face Decal)</label>
                  <select
                    value={formData.appearance.faceStyle}
                    onChange={(e) => handleAppearanceChange('faceStyle', e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="smile">Senyum Ramah (Classic Smile)</option>
                    <option value="guard">Penjaga Tegas (Guard Visor)</option>
                    <option value="demon">Mata Iblis Merah (Demon Fangs)</option>
                    <option value="cyborg">Cyborg Scanner</option>
                    <option value="elder">Tetua Bijak (Elder)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Model Rambut</label>
                  <select
                    value={formData.appearance.hairStyle}
                    onChange={(e) => handleAppearanceChange('hairStyle', e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="none">Botak / Polos (None)</option>
                    <option value="spiky">Spiky Anime Hair</option>
                    <option value="mohawk">Warrior Mohawk</option>
                    <option value="dreadlocks">Papuan Dreadlocks</option>
                    <option value="hood">Jubah Hoodie (Hood)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Aksesori Karakter</label>
                  <select
                    value={formData.appearance.accessory}
                    onChange={(e) => handleAppearanceChange('accessory', e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="none">Tidak Ada (None)</option>
                    <option value="merchant_backpack">Ransel Pedagang (Backpack)</option>
                    <option value="sword_back">Pedang di Punggung (Katana)</option>
                    <option value="shield_guard">Perisai Ksatria (Shield)</option>
                    <option value="crown">Mahkota Emas (Crown)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BEHAVIOR & PATHFINDING */}
          {activeTab === 'behavior' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Pola Perilaku Utama (AI State)</label>
                  <select
                    value={formData.behavior}
                    onChange={(e) => handleTextChange('behavior', e.target.value as NpcBehavior)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="idle">Diam di Tempat (Idle)</option>
                    <option value="patrol">Patroli Rute (Waypoints Patrol)</option>
                    <option value="follow">Mengikuti Pemain (Follow Player)</option>
                    <option value="guard">Menjaga Wilayah (Guard Radius)</option>
                    <option value="pathfinding">PathfindingService Cerdas (Obstacle Avoidance)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Radius Deteksi Pemain (Studs)</label>
                  <input
                    type="number"
                    value={formData.detectionRadius}
                    onChange={(e) => handleTextChange('detectionRadius', Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              {/* Waypoints List Editor */}
              <div className="p-4 rounded-xl bg-slate-950 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cyan-300">
                    Daftar Titik Rute Patroli ({(formData.waypoints || []).length} Waypoints)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddWaypoint}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Waypoint</span>
                  </button>
                </div>

                {(!formData.waypoints || formData.waypoints.length === 0) ? (
                  <p className="text-xs text-slate-500 italic py-2">
                    Belum ada titik waypoint. Klik tombol di atas untuk menambahkan rute patroli.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(formData.waypoints || []).map((wp, idx) => (
                      <div
                        key={wp.id}
                        className="flex items-center gap-2 p-2 rounded-lg bg-slate-900 border border-white/5 text-xs"
                      >
                        <span className="font-mono text-cyan-400 font-bold w-6">#{idx + 1}</span>
                        <div className="grid grid-cols-4 gap-2 flex-1">
                          <input
                            type="number"
                            placeholder="X"
                            value={wp.x}
                            onChange={(e) => handleWaypointChange(wp.id, 'x', parseFloat(e.target.value))}
                            className="p-1 rounded bg-slate-950 border border-slate-700 text-center text-white"
                          />
                          <input
                            type="number"
                            placeholder="Y"
                            value={wp.y}
                            onChange={(e) => handleWaypointChange(wp.id, 'y', parseFloat(e.target.value))}
                            className="p-1 rounded bg-slate-950 border border-slate-700 text-center text-white"
                          />
                          <input
                            type="number"
                            placeholder="Z"
                            value={wp.z}
                            onChange={(e) => handleWaypointChange(wp.id, 'z', parseFloat(e.target.value))}
                            className="p-1 rounded bg-slate-950 border border-slate-700 text-center text-white"
                          />
                          <input
                            type="number"
                            placeholder="Tunggu (s)"
                            value={wp.waitTime}
                            onChange={(e) => handleWaypointChange(wp.id, 'waitTime', parseFloat(e.target.value))}
                            className="p-1 rounded bg-slate-950 border border-slate-700 text-center text-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveWaypoint(wp.id)}
                          className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PROXIMITY PROMPT */}
          {activeTab === 'proximity' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-white/10">
                <input
                  type="checkbox"
                  id="proxEnabled"
                  checked={formData.proximityPrompt.enabled}
                  onChange={(e) => handleProximityChange('enabled', e.target.checked)}
                  className="w-4 h-4 accent-cyan-400"
                />
                <label htmlFor="proxEnabled" className="text-xs font-semibold text-white cursor-pointer">
                  Aktifkan ProximityPrompt (Interaksi Tombol [E] Pemain)
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Teks Aksi (ActionText)</label>
                  <input
                    type="text"
                    value={formData.proximityPrompt.actionText}
                    onChange={(e) => handleProximityChange('actionText', e.target.value)}
                    placeholder="Contoh: Buka Toko / Bicara"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Nama Objek (ObjectText)</label>
                  <input
                    type="text"
                    value={formData.proximityPrompt.objectText}
                    onChange={(e) => handleProximityChange('objectText', e.target.value)}
                    placeholder="Nama NPC yang tampil di tombol"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Durasi Tahan Tombol (Detik)</label>
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={5}
                    value={formData.proximityPrompt.holdDuration}
                    onChange={(e) => handleProximityChange('holdDuration', parseFloat(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Jarak Maksimal Interaksi (Studs)</label>
                  <input
                    type="number"
                    min={4}
                    max={50}
                    value={formData.proximityPrompt.maxActivationDistance}
                    onChange={(e) => handleProximityChange('maxActivationDistance', parseFloat(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DIALOGUE TREE & QUEST */}
          {activeTab === 'dialogue' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-950 border border-white/10 space-y-3">
                <span className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" />
                  <span>Struktur Pohon Dialog Interaktif</span>
                </span>
                {(!formData.dialogueTree || formData.dialogueTree.length === 0) ? (
                  <p className="text-xs text-slate-500 italic">NPC ini belum memiliki dialog.</p>
                ) : (
                  (formData.dialogueTree || []).map((node) => (
                    <div key={node.id} className="p-3 rounded-lg bg-slate-900 border border-white/5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-cyan-400">Node: {node.id}</span>
                        <span className="text-slate-400">Speaker: {node.speaker}</span>
                      </div>
                      <textarea
                        value={node.message || node.text || ''}
                        onChange={(e) => {
                          const updated = (formData.dialogueTree || []).map((d) =>
                            d.id === node.id ? { ...d, message: e.target.value } : d
                          );
                          setFormData((prev) => ({ ...prev, dialogueTree: updated }));
                        }}
                        rows={2}
                        className="w-full p-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white resize-none"
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-slate-950 font-bold text-xs tracking-wide shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
