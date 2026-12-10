import React, { useState, useEffect } from 'react';
import {
  Heart,
  Flame,
  Wind,
  Sun,
  Moon,
  Compass,
  Hammer,
  Box,
  Ship,
  Home,
  BookOpen,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  Utensils,
  Award,
  Glasses,
  Image as ImageIcon,
  Hand,
  Cpu
} from 'lucide-react';
import {
  BiomeId,
  BlockType,
  BLOCK_DEFINITIONS,
  SurvivalStats,
  InventoryCounts,
  BiomeMissionState
} from './types';
import { NusantaraCraftAction } from './NusantaraCraftCanvas';

interface NusantaraCraftHUDProps {
  stats: SurvivalStats;
  currentBiome: BiomeId;
  inventory: InventoryCounts;
  selectedBlock: BlockType;
  missions: BiomeMissionState[];
  garudaUnlocked: boolean;
  timeOfDay: 'morning' | 'night';
  targetBlockInfo: { blockType: BlockType; name: string } | null;
  toastMessage: { text: string; tone: 'info' | 'success' | 'warn' } | null;
  onSelectBlock: (block: BlockType) => void;
  onToggleTimeOfDay: () => void;
  onTeleportBiome: (biome: BiomeId) => void;
  onPerformCraft: (type: NusantaraCraftAction['type']) => void;
  onMine: () => void;
  onPlace: () => void;
  onJump: () => void;
  onInteract: () => void;
  onOpenPosterModal: () => void;
  onOpenConceptModal: () => void;
  onOpenVRTechModal: () => void;
  onSwitchToVRTour: () => void;
  onSwitchToRealistic?: () => void;
}

const HOTBAR_SLOTS: BlockType[] = [
  'wood_ulin',
  'bamboo',
  'candi_stone',
  'thatch_roof',
  'stone',
  'sand_bromo',
  'grass_bali',
  'gold_garuda'
];

const BIOME_META: Record<BiomeId, { title: string; subtitle: string; accent: string }> = {
  garuda_center: {
    title: 'Alun-Alun Monumen Garuda',
    subtitle: 'Pusat Peta Nusantara',
    accent: 'text-amber-300'
  },
  bromo: {
    title: 'Gunung Bromo',
    subtitle: 'Lautan Pasir & Kawah Aktif',
    accent: 'text-orange-300'
  },
  raja_ampat: {
    title: 'Kepulauan Raja Ampat',
    subtitle: 'Laut Jernih & Pulau Karst',
    accent: 'text-cyan-300'
  },
  bali: {
    title: 'Sawah Terasering Bali',
    subtitle: 'Irigasi Subak & Candi Bentar',
    accent: 'text-emerald-300'
  },
  kalimantan: {
    title: 'Hutan Tropis Kalimantan',
    subtitle: 'Rimba Lebat & Sungai Klotok',
    accent: 'text-lime-300'
  }
};

export const NusantaraCraftHUD: React.FC<NusantaraCraftHUDProps> = ({
  stats,
  currentBiome,
  inventory,
  selectedBlock,
  missions,
  garudaUnlocked,
  timeOfDay,
  targetBlockInfo,
  toastMessage,
  onSelectBlock,
  onToggleTimeOfDay,
  onTeleportBiome,
  onPerformCraft,
  onMine,
  onPlace,
  onJump,
  onInteract,
  onOpenPosterModal,
  onOpenConceptModal,
  onOpenVRTechModal,
  onSwitchToVRTour,
  onSwitchToRealistic
}) => {
  const [isMissionsExpanded, setIsMissionsExpanded] = useState(true);
  const [isDockExpanded, setIsDockExpanded] = useState(true);
  const [victoryDismissed, setVictoryDismissed] = useState(false);

  // Hotbar keyboard shortcuts (1-8)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < HOTBAR_SLOTS.length) {
        onSelectBlock(HOTBAR_SLOTS[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelectBlock]);

  const biomeMeta = BIOME_META[currentBiome];
  const collectedCount = missions.filter((m) => m.crystalCollected).length;
  const placedCount = missions.filter((m) => m.crystalPlacedOnGaruda).length;
  const activeBiomeMission = missions.find((m) => m.biomeId === currentBiome);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 text-slate-100">
      {/* Top Bar Area: Survival Stats (Left) & Biome/Missions/Tools (Right) */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Survival Status Panel */}
        <div className="pointer-events-auto w-72 rounded-xl border border-slate-700/80 bg-slate-950/90 p-3.5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5">
            <div>
              <h1 className="text-sm font-bold tracking-tight text-amber-300">Nusantara Craft</h1>
              <p className="text-[11px] text-slate-400">Petualangan Voxel 3D Indonesia</p>
            </div>
            <span className="text-xs font-mono font-semibold tabular-nums text-amber-200">
              {placedCount}/4 Kristal
            </span>
          </div>

          <div className="space-y-2 text-xs tabular-nums">
            {/* Health Bar */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="flex items-center gap-1.5 text-rose-300 font-medium">
                  <Heart className="w-3.5 h-3.5" /> Kesehatan
                </span>
                <span className="font-mono text-slate-200">{Math.round(stats.health)}/100</span>
              </div>
              <div className="h-2 w-full rounded-sm bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, stats.health))}%` }}
                />
              </div>
            </div>

            {/* Hunger & Stamina Bar */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1 text-amber-300 font-medium">
                    <Utensils className="w-3 h-3" /> Lapar
                  </span>
                  <span className="font-mono text-[11px] text-slate-300">{Math.round(stats.hunger)}%</span>
                </div>
                <div className="h-1.5 w-full rounded-sm bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-150"
                    style={{ width: `${Math.max(0, Math.min(100, stats.hunger))}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1 text-emerald-300 font-medium">
                    <Wind className="w-3 h-3" /> Stamina
                  </span>
                  <span className="font-mono text-[11px] text-slate-300">{Math.round(stats.stamina)}%</span>
                </div>
                <div className="h-1.5 w-full rounded-sm bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-150"
                    style={{ width: `${Math.max(0, Math.min(100, stats.stamina))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Temperature & Contextual Oxygen */}
            <div className="flex items-center justify-between pt-1 text-[11px] text-slate-300 border-t border-slate-800/80">
              <span className="flex items-center gap-1.5">
                <Flame className={`w-3.5 h-3.5 ${stats.temperature < 8 ? 'text-cyan-300' : 'text-orange-400'}`} />
                Suhu: <strong className="font-mono">{Math.round(stats.temperature)}°C</strong>
                {stats.isNearCampfire && <span className="text-orange-300">(Hangat)</span>}
                {stats.temperature < 5 && <span className="text-rose-300">(Beku!)</span>}
              </span>

              {(stats.isInWater || stats.oxygen < 99) && (
                <span className="flex items-center gap-1 text-cyan-300 font-mono">
                  O₂ {Math.round(stats.oxygen)}%
                </span>
              )}
            </div>

            {/* Environmental Alerts */}
            {stats.isSandstormActive && (
              <div className="rounded-md bg-orange-950/90 border border-orange-500/40 px-2.5 py-1.5 text-[11px] text-orange-200">
                Badai Pasir Bromo aktif — dirikan Api Unggun / Rumah Adat!
              </div>
            )}
            {stats.isOnBoat && (
              <div className="rounded-md bg-teal-950/90 border border-teal-500/40 px-2.5 py-1.5 text-[11px] text-teal-200">
                Berlayar dengan Perahu Klotok Kalimantan
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Biome Navigation, Day/Night & Mission Tracker */}
        <div className="pointer-events-auto flex flex-col items-end gap-2.5 max-w-sm">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/90 p-1.5 shadow-xl">
            <button
              onClick={onToggleTimeOfDay}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
              title="Ubah Waktu (Pagi Cerah / Malam)"
            >
              {timeOfDay === 'morning' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span>Pagi</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-300" />
                  <span>Malam</span>
                </>
              )}
            </button>

            <button
              onClick={onOpenPosterModal}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Galeri Visual</span>
            </button>

            <button
              onClick={onOpenConceptModal}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Konsep & Kode</span>
            </button>

            <button
              onClick={onOpenVRTechModal}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-400 hover:bg-cyan-300 text-slate-950 transition-colors cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Optimasi VR/AR</span>
            </button>

            {onSwitchToRealistic && (
              <button
                onClick={onSwitchToRealistic}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-300 hover:bg-amber-200 text-slate-950 transition-colors cursor-pointer"
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Mode Realistis</span>
              </button>
            )}

            <button
              onClick={onSwitchToVRTour}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-cyan-300 transition-colors cursor-pointer"
            >
              <Glasses className="w-3.5 h-3.5" />
              <span>Raja Ampat VR</span>
            </button>
          </div>

          {/* Active Biome & Mission List Panel */}
          <div className="w-80 rounded-xl border border-slate-700/80 bg-slate-950/90 p-3 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className={`text-xs font-bold ${biomeMeta.accent}`}>{biomeMeta.title}</p>
                <p className="text-[11px] text-slate-400">{biomeMeta.subtitle}</p>
              </div>
              <button
                onClick={() => setIsMissionsExpanded((v) => !v)}
                className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Toggle Daftar Misi"
              >
                {isMissionsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {/* Quick Biome Warp Strip */}
            <div className="mt-2.5 grid grid-cols-5 gap-1">
              {(
                [
                  { id: 'garuda_center', label: 'Garuda' },
                  { id: 'bromo', label: 'Bromo' },
                  { id: 'raja_ampat', label: 'R.Ampat' },
                  { id: 'bali', label: 'Bali' },
                  { id: 'kalimantan', label: 'Borneo' }
                ] as Array<{ id: BiomeId; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => onTeleportBiome(item.id)}
                  className={`py-1 px-1 rounded text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    currentBiome === item.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {isMissionsExpanded && (
              <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-2 max-h-56 overflow-y-auto pr-1">
                <div className="flex items-center justify-between text-[11px] text-slate-300 font-semibold">
                  <span>Misi Nusantara ({collectedCount}/4 Kristal)</span>
                  <span className="text-amber-300 font-mono">{placedCount}/4 Monumen</span>
                </div>

                {(activeBiomeMission ? [activeBiomeMission, ...missions.filter((m) => m.biomeId !== currentBiome)] : missions).map(
                  (m) => (
                    <div
                      key={m.biomeId}
                      className={`rounded-lg p-2 border text-[11px] ${
                        m.biomeId === currentBiome
                          ? 'bg-slate-900 border-amber-500/40'
                          : 'bg-slate-900/50 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold mb-1">
                        <span className={m.crystalCollected ? 'text-emerald-300' : 'text-slate-100'}>
                          {m.title}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {m.crystalPlacedOnGaruda
                            ? 'Terpasang'
                            : m.crystalCollected
                              ? 'Kristal Diraih'
                              : 'Aktif'}
                        </span>
                      </div>
                      <ul className="space-y-1 text-slate-300">
                        {m.steps.map((st) => (
                          <li key={st.id} className="flex items-start gap-1.5">
                            {st.done ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                            )}
                            <span className={st.done ? 'line-through text-slate-500' : ''}>{st.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Center Crosshair & Target Block Readout */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
        <div className="relative w-5 h-5 flex items-center justify-center">
          <div className="w-4 h-0.5 bg-white/90 shadow" />
          <div className="absolute h-4 w-0.5 bg-white/90 shadow" />
        </div>
        {targetBlockInfo && (
          <span className="mt-2 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700 text-[11px] text-slate-100 whitespace-nowrap">
            {targetBlockInfo.name} · Klik Kiri: Tambang · Klik Kanan: Pasang
          </span>
        )}
      </div>

      {/* Floating Event Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 pointer-events-none">
          <div
            className={`px-4 py-2 rounded-lg border text-xs font-medium shadow-xl ${
              toastMessage.tone === 'success'
                ? 'bg-emerald-950/95 border-emerald-400/60 text-emerald-100'
                : toastMessage.tone === 'warn'
                  ? 'bg-rose-950/95 border-rose-400/60 text-rose-100'
                  : 'bg-slate-950/95 border-slate-600 text-slate-100'
            }`}
          >
            {toastMessage.text}
          </div>
        </div>
      )}

      {/* Bottom Center Unified Control & Craft Dock */}
      <div className="pointer-events-auto mx-auto flex flex-col items-center gap-1.5 max-w-4xl w-full">
        <button
          onClick={() => setIsDockExpanded((v) => !v)}
          className="px-3 py-1 rounded-t-lg bg-slate-950/90 border border-b-0 border-slate-700 text-[11px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
        >
          {isDockExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{isDockExpanded ? 'Sembunyikan Panel Bawah' : 'Tampilkan Hotbar & Kerajinan'}</span>
        </button>

        {isDockExpanded && (
          <div className="w-full rounded-xl border border-slate-700/80 bg-slate-950/92 p-2.5 shadow-2xl space-y-2">
            {/* Row 1: Crafting & Blueprint Actions + Quick Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => onPerformCraft('craft_campfire')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-orange-950/90 hover:bg-orange-900 border border-orange-500/40 text-xs text-orange-100 cursor-pointer"
                  title="Butuh 3 Kayu Ulin"
                >
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  <span>Api Unggun (3 Kayu)</span>
                </button>

                <button
                  onClick={() => onPerformCraft('craft_boat')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-950/90 hover:bg-teal-900 border border-teal-500/40 text-xs text-teal-100 cursor-pointer"
                  title="Butuh 4 Kayu Ulin"
                >
                  <Ship className="w-3.5 h-3.5 text-teal-300" />
                  <span>Perahu Klotok (4 Kayu)</span>
                </button>

                <button
                  onClick={() => onPerformCraft('build_bamboo_bridge')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-lime-950/90 hover:bg-lime-900 border border-lime-500/40 text-xs text-lime-100 cursor-pointer"
                  title="Butuh 4 Bambu + 2 Kayu"
                >
                  <Compass className="w-3.5 h-3.5 text-lime-300" />
                  <span>Jembatan Bambu</span>
                </button>

                <button
                  onClick={() => onPerformCraft('build_rumah_adat')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/90 hover:bg-amber-900 border border-amber-500/40 text-xs text-amber-100 cursor-pointer"
                  title="Butuh 6 Kayu + 4 Bambu"
                >
                  <Home className="w-3.5 h-3.5 text-amber-300" />
                  <span>Rumah Adat</span>
                </button>

                <button
                  onClick={() => onPerformCraft('eat_food')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs text-slate-200 cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5 text-amber-300" />
                  <span>Bekal</span>
                </button>
              </div>

              {/* Direct Mine / Place / Jump Triggers */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onMine}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Hammer className="w-3.5 h-3.5" />
                  <span>Tambang</span>
                </button>
                <button
                  onClick={onPlace}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Pasang</span>
                </button>
                <button
                  onClick={onInteract}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
                  title="Sentuh Air, Tanaman atau Petik Buah Tropis (E)"
                >
                  <Hand className="w-3.5 h-3.5" />
                  <span>Sentuh / Petik (E)</span>
                </button>
                <button
                  onClick={onJump}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
                >
                  Lompat (Space)
                </button>
              </div>
            </div>

            {/* Row 2: 8-Slot Voxel Block Hotbar + Controls Hint */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {HOTBAR_SLOTS.map((bId, index) => {
                  const def = BLOCK_DEFINITIONS[bId];
                  const count = inventory[bId] || 0;
                  const isActive = selectedBlock === bId;
                  const hexColor = `#${def.color.toString(16).padStart(6, '0')}`;

                  return (
                    <button
                      key={bId}
                      onClick={() => onSelectBlock(bId)}
                      className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="text-[10px] font-mono text-slate-400">{index + 1}</span>
                      <span
                        className="w-4 h-4 rounded-xs border border-black/40 shrink-0"
                        style={{ backgroundColor: hexColor }}
                      />
                      <div className="leading-tight">
                        <span className="block text-[11px] font-medium whitespace-nowrap">{def.name.split(' ')[0]}</span>
                        <span className="block text-[10px] font-mono tabular-nums text-amber-300">x{count}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <span className="hidden lg:block text-[11px] text-slate-400">
                WASD: Jalan · Seret Mouse: Kamera · Klik Kiri/Kanan: Tambang/Pasang
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Victory Overlay when all 4 Crystals unlock Garuda Monument */}
      {garudaUnlocked && !victoryDismissed && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="max-w-md w-full rounded-2xl border border-amber-400/60 bg-slate-900 p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-amber-500/20 border border-amber-400 flex items-center justify-center">
              <Award className="w-8 h-8 text-amber-300" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-amber-300">Monumen Garuda Bersinar Penuh!</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Anda berhasil menaklukkan Gunung Bromo, menyelami Raja Ampat, membuka Candi Bentar Bali, dan menyeberangi Sungai Kalimantan untuk menyatukan ke-4 Kristal Nusantara!
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setVictoryDismissed(true)}
                className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold cursor-pointer"
              >
                Lanjutkan Jelajah Bebas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
