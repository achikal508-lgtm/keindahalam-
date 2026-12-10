import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Sun,
  Moon,
  Clock,
  Sparkles,
  Hand,
  Apple,
  ChevronDown,
  ChevronUp,
  Box,
  Image as ImageIcon,
  Cpu,
  Glasses,
  CheckCircle2,
  Circle,
  Ship,
  Plane,
  Trophy,
  LogOut,
  LogIn,
  Cloud,
  CloudOff,
  AlertTriangle,
  X,
  Map as MapIcon,
  Navigation,
  Anchor,
  Eye,
  Lock,
  Info,
  CloudSun,
  MessageCircle,
  ShoppingBag,
  Coins,
  FolderOpen
} from 'lucide-react';
import { OfflineIndicator, PWAInstallButton } from '../components/PWAInstallButton';
import {
  IslandZoneId,
  RealisticBiomeId,
  RealisticPlayerStats,
  RealisticRelicState,
  MiniMapState,
  NearbyInteractable,
  FruitBasketCounts,
  DestinationDistanceInfo,
  TimeOfDayMode,
  VillageDialogueState,
  NUSANTARA_MISSIONS,
  NUSANTARA_DESTINATIONS,
  getDestinationById
} from './types';
import {
  INDONESIA_POLYGONS,
  geoToMapSvg,
  worldToMapSvg
} from './indonesiaGeo';

interface NusantaraRealisticHUDProps {
  stats: RealisticPlayerStats;
  miniMap: MiniMapState;
  distances: DestinationDistanceInfo[];
  nearby: NearbyInteractable | null;
  basket: FruitBasketCounts;
  relics: RealisticRelicState[];
  portalAwakened: boolean;
  toast: { message: string; tone: 'info' | 'success' | 'warn' } | null;
  score: number;
  completedMissions: string[];
  collectedItems: string[];
  playerName: string;
  isAuthenticated: boolean;
  isCloudConnected: boolean;
  dbError: string | null;
  onOpenLoginModal: () => void;
  onLogout: () => void;
  onDismissDbError: () => void;
  onCycleTimeMode: () => void;
  onTeleport: (island: IslandZoneId, mode: 'boat' | 'plane') => void;
  onSelectRoute: (island: IslandZoneId) => void;
  onOpenJourneyMap: () => void;
  onInteract: () => void;
  onCallHorse: () => void;
  onCallPinisi: () => void;
  onCallPlane: () => void;
  onToggleHorseView: () => void;
  onKrisPulse: () => void;
  onEatFruit: () => void;
  onStartXR: (mode: 'vr' | 'ar') => void;
  onSwitchToVoxel: () => void;
  onSwitchToVRTour: () => void;
  onOpenGallery: () => void;
  onOpenVRTech: () => void;
  onOpenLocalAssets: () => void;
  onOpenLoadingScreen?: () => void;
  villageDialogue: VillageDialogueState | null;
  onCloseVillageDialogue: () => void;
  onBuyShopItem: (npcId: string, itemId: string) => void;
  onSellFruitToVendor: (fruitType: keyof FruitBasketCounts) => void;
}

const BIOME_LABELS: Record<RealisticBiomeId, string> = {
  bali: 'Bali · Jatiluwih, Agung & Lempuyang',
  sumatera_utara: 'Sumatera Utara · Danau Toba & Rumah Bolon',
  jawa_tengah: 'Jawa Tengah · Candi Borobudur & Merapi',
  jawa_timur: 'Jawa Timur · Gunung Bromo & Lautan Pasir',
  ntt: 'NTT · Pulau Padar & Habitat Komodo',
  kalimantan: 'Kalimantan · Sungai Kapuas & Rumah Panjang',
  sulawesi_selatan: 'Sulawesi Selatan · Tana Toraja & Tongkonan',
  maluku: 'Maluku · Banda Neira & Gunung Api',
  papua: 'Papua · Raja Ampat, Baliem & Puncak Jaya',
  laut_nusantara: 'Lautan Terbuka Kepulauan Nusantara'
};

const TIME_MODE_BADGE: Record<TimeOfDayMode, string> = {
  auto: 'Otomatis',
  pagi: 'Pagi',
  siang: 'Siang',
  sore: 'Sore',
  malam: 'Malam'
};

export const NusantaraRealisticHUD: React.FC<NusantaraRealisticHUDProps> = ({
  stats,
  miniMap,
  distances,
  nearby,
  basket,
  relics,
  portalAwakened,
  toast,
  score,
  completedMissions,
  collectedItems,
  playerName,
  isAuthenticated,
  isCloudConnected,
  dbError,
  onOpenLoginModal,
  onLogout,
  onDismissDbError,
  onCycleTimeMode,
  onTeleport,
  onSelectRoute,
  onOpenJourneyMap,
  onInteract,
  onCallHorse,
  onCallPinisi,
  onCallPlane,
  onToggleHorseView,
  onKrisPulse,
  onEatFruit,
  onStartXR,
  onSwitchToVoxel,
  onSwitchToVRTour,
  onOpenGallery,
  onOpenVRTech,
  onOpenLocalAssets,
  onOpenLoadingScreen,
  villageDialogue,
  onCloseVillageDialogue,
  onBuyShopItem,
  onSellFruitToVendor
}) => {
  const miniMapCanvasRef = useRef<HTMLCanvasElement>(null);
  const [questOpen, setQuestOpen] = useState(true);
  const [infoOpen, setInfoOpen] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);

  const collectedRelicsCount = relics.filter((r) => r.collected).length;
  const completedCount = NUSANTARA_MISSIONS.filter((m) => completedMissions.includes(m.id)).length;
  const activeDest = getDestinationById(stats.activeZone);

  // Render Real Natural Earth Archipelago Mini-Map (All 264 Islands + All 9 Location Labels)
  useEffect(() => {
    const canvas = miniMapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const padX = 5;
    const padY = 6;

    // 1. Deep Archipelago Ocean Backdrop
    ctx.fillStyle = '#06223a';
    ctx.fillRect(0, 0, w, h);

    // Subtle ocean bathymetry ellipse
    ctx.fillStyle = '#082f4e';
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w * 0.45, h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Real Natural Earth Coastline Polygons
    ctx.fillStyle = '#1b4f2f';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 0.6;
    for (let i = 0; i < INDONESIA_POLYGONS.length; i++) {
      const ring = INDONESIA_POLYGONS[i].ring;
      if (ring.length < 3) continue;
      ctx.beginPath();
      for (let j = 0; j < ring.length; j++) {
        const [px, py] = geoToMapSvg(ring[j][0], ring[j][1], w, h, padX, padY);
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 3. Active Route Line from Player to Selected Destination
    const [plX, plY] = worldToMapSvg(miniMap.playerX, miniMap.playerZ, w, h, padX, padY);
    if (miniMap.activeDestinationId) {
      const targetDest = getDestinationById(miniMap.activeDestinationId);
      const [tx, ty] = geoToMapSvg(targetDest.lon, targetDest.lat, w, h, padX, padY);
      ctx.save();
      ctx.setLineDash([3, 2]);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(plX, plY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(tx, ty, 5.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. All 9 Location Pins & Crisp Short Labels
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    for (const dest of NUSANTARA_DESTINATIONS) {
      const [dx, dy] = geoToMapSvg(dest.lon, dest.lat, w, h, padX, padY);
      const isDone = completedMissions.includes(dest.missionId);
      ctx.fillStyle = isDone ? '#10b981' : dest.accentColor;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
      ctx.fill();

      const labelY = dest.id === 'jawa_timur' || dest.id === 'ntt' ? dy + 9 : dy - 4.5;
      ctx.fillStyle = '#020617';
      ctx.fillText(dest.shortName.split('·')[0].trim(), dx + 0.6, labelY + 0.6);
      ctx.fillStyle = dest.id === miniMap.activeZone ? '#fde047' : '#e2e8f0';
      ctx.fillText(dest.shortName.split('·')[0].trim(), dx, labelY);
    }

    // 5. Kuda Nusantara Amber Dot
    const [hx, hy] = worldToMapSvg(miniMap.horseX, miniMap.horseZ, w, h, padX, padY);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(hx, hy, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // 6. Kapal Pinisi Cyan Diamond
    const [bx, by] = worldToMapSvg(miniMap.boatX, miniMap.boatZ, w, h, padX, padY);
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(bx, by - 3.0);
    ctx.lineTo(bx + 2.7, by);
    ctx.lineTo(bx, by + 3.0);
    ctx.lineTo(bx - 2.7, by);
    ctx.closePath();
    ctx.fill();

    // 7. Pesawat Perintis Crimson Triangle
    const [ax, ay] = worldToMapSvg(miniMap.planeX, miniMap.planeZ, w, h, padX, padY);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(ax, ay - 3.4);
    ctx.lineTo(ax + 2.8, ay + 2.2);
    ctx.lineTo(ax - 2.8, ay + 2.2);
    ctx.closePath();
    ctx.fill();

    // 8. Player Position Arrow
    ctx.save();
    ctx.translate(plX, plY);
    ctx.rotate(-miniMap.yawRadians);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(3.2, 3.6);
    ctx.lineTo(0, 1.5);
    ctx.lineTo(-3.2, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [miniMap, completedMissions]);

  const headingDeg = ((Math.round((-miniMap.yawRadians * 180) / Math.PI) % 360) + 360) % 360;
  const bearings = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const bearingIdx = Math.round(headingDeg / 45) % 8;
  const activeBearing = bearings[bearingIdx];
  const prevBearing = bearings[(bearingIdx + 7) % 8];
  const nextBearing = bearings[(bearingIdx + 1) % 8];

  const activeWaypointInfo = miniMap.activeDestinationId
    ? distances.find((d) => d.id === miniMap.activeDestinationId) || null
    : null;

  const hpRadius = 34;
  const hpCircum = 2 * Math.PI * hpRadius;
  const stamRadius = 25;
  const stamCircum = 2 * Math.PI * stamRadius;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 select-none font-sans">
      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Daftar 9 Misi Nusantara + Info Geografis Wilayah */}
        <div className="pointer-events-auto flex flex-col gap-2 w-72 sm:w-80">
          <div className="rounded-xl border border-amber-400/25 bg-slate-950/88 px-3.5 py-2.5 text-slate-100 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-amber-300 shrink-0" />
                  <h1 className="text-sm font-bold tracking-tight text-amber-100">
                    Misi Kepulauan ({completedCount}/{NUSANTARA_MISSIONS.length})
                  </h1>
                </div>
                <p className="mt-0.5 text-[11px] text-amber-200/80 truncate">
                  {BIOME_LABELS[stats.currentBiome]}
                </p>
              </div>
              <button
                onClick={() => setQuestOpen((v) => !v)}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
                aria-label="Toggle Misi"
              >
                {questOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {questOpen && (
              <div className="mt-2 pt-2 border-t border-slate-800 space-y-2 text-xs">
                <div className="max-h-36 overflow-y-auto pr-1 space-y-1">
                  {NUSANTARA_MISSIONS.map((mission) => {
                    const isDone = completedMissions.includes(mission.id);
                    const isHere = stats.activeZone === mission.zone;
                    return (
                      <button
                        key={mission.id}
                        onClick={() => onSelectRoute(mission.zone)}
                        className={`w-full text-left rounded-lg border px-2 py-1.5 cursor-pointer transition-colors ${
                          isDone
                            ? 'border-emerald-500/35 bg-emerald-950/40'
                            : isHere
                              ? 'border-amber-400/45 bg-amber-950/25'
                              : 'border-slate-800 bg-slate-900/65 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            )}
                            <span
                              className={`text-[11px] font-semibold truncate ${
                                isDone ? 'text-emerald-200' : 'text-slate-100'
                              }`}
                            >
                              {mission.title}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-[10px] text-amber-300 shrink-0">
                            {isDone ? 'Selesai' : `+${mission.rewardScore}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1.5 border-t border-slate-800/80 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Status Keris Pusaka</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        stats.kerisUnlocked ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {stats.kerisUnlocked ? (
                        <>
                          <Sparkles className="w-3 h-3" />
                          <span>Terbuka!</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>Terkunci ({completedCount}/9 Misi)</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Pusaka Daerah</span>
                    <span className="font-mono tabular-nums text-amber-300">
                      {collectedRelicsCount}/{NUSANTARA_DESTINATIONS.length} · {collectedItems.length} Koleksi
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2 text-slate-300">
                    <span className="shrink-0">Buah Rotan</span>
                    <span className="font-mono tabular-nums text-emerald-300 text-right leading-snug">
                      {basket.pisang} Pisang · {basket.durian} Durian · {basket.manggis} Manggis · {basket.mangga} Mangga
                    </span>
                  </div>
                </div>

                {portalAwakened && (
                  <p className="text-[11px] font-semibold text-amber-300">
                    Gerbang Candi Bentar Lempuyang telah bangkit!
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Info Geografis & Budaya Daerah Aktif */}
          <div className="hidden sm:block rounded-xl border border-cyan-400/25 bg-slate-950/88 px-3.5 py-2 text-slate-100 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Info className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span className="text-xs font-bold text-cyan-100 truncate">
                  {activeDest.shortName} · Geografi & Budaya
                </span>
              </div>
              <button
                onClick={() => setInfoOpen((v) => !v)}
                className="p-0.5 rounded hover:bg-slate-800 text-slate-400 cursor-pointer"
                aria-label="Toggle Info Wilayah"
              >
                {infoOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
            {infoOpen && (
              <div className="mt-1.5 space-y-1 text-[11px] leading-snug">
                <div className="flex items-center gap-1 text-sky-300 font-medium">
                  <CloudSun className="w-3 h-3 shrink-0" />
                  <span>{activeDest.weatherLabel}</span>
                </div>
                <p className="text-slate-300">{activeDest.geographyInfo}</p>
                <p className="text-slate-400">{activeDest.cultureInfo}</p>
              </div>
            )}
          </div>
        </div>

        {/* Top-Center Exploration Score + Directional Compass */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-amber-400/40 bg-slate-950/90 px-4 py-1.5 shadow-xl">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Skor Eksplorasi
            </span>
            <span className="font-mono tabular-nums text-sm font-extrabold text-amber-300">
              {score.toLocaleString('id-ID')}
            </span>
          </div>

          <div className="hidden md:flex flex-col items-center rounded-xl border border-amber-300/25 bg-slate-950/85 px-4 py-1 shadow-lg">
            <div className="flex items-center gap-4 text-[11px] font-mono tracking-wider text-slate-400">
              <span>{prevBearing}</span>
              <span className="text-slate-600">·</span>
              <span className="text-sm font-bold text-amber-300">{activeBearing}</span>
              <span className="text-slate-600">·</span>
              <span>{nextBearing}</span>
            </div>
            <div className="text-[10px] font-mono tabular-nums text-amber-100/80">
              {headingDeg.toString().padStart(3, '0')}°
              {activeWaypointInfo && (
                <span className="ml-2 text-cyan-300">
                  · Menuju {activeWaypointInfo.name} ({activeWaypointInfo.distanceMeters} m · {activeWaypointInfo.bearingLabel})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Top-Right: Account + Toolbar + WebXR + Real Indonesia Mini-Map */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-slate-950/90 px-3 py-1.5 shadow-lg">
            <div className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center shrink-0">
              {(playerName.trim()[0] || 'P').toUpperCase()}
            </div>
            <div className="leading-tight mr-1">
              <div className="text-xs font-bold text-amber-100 max-w-[140px] truncate">
                {playerName}
              </div>
              <div className="flex items-center gap-1 text-[10px]">
                {isCloudConnected ? (
                  <>
                    <Cloud className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-300">Cloud Firestore</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3 h-3 text-slate-400" />
                    <span className="text-slate-400">Mode Offline Lokal</span>
                  </>
                )}
              </div>
            </div>

            {!isCloudConnected && (
              <button
                onClick={onOpenLoginModal}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                title="Opsional: Hubungkan ke akun Cloud"
              >
                <LogIn className="w-3 h-3" />
                <span>Sinkron Cloud</span>
              </button>
            )}

            {isCloudConnected && isAuthenticated && (
              <button
                onClick={onLogout}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/80 border border-slate-700 text-slate-200 hover:text-white text-[11px] font-semibold cursor-pointer transition-colors"
              >
                <LogOut className="w-3 h-3" />
                <span>Logout</span>
              </button>
            )}
          </div>

          <OfflineIndicator />

          <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-md">
            <button
              onClick={onOpenJourneyMap}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Peta Nusantara [M]</span>
            </button>

            <button
              onClick={onCycleTimeMode}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-slate-700 hover:border-amber-400/50 text-xs font-medium text-amber-200 cursor-pointer whitespace-nowrap"
              title="Ganti siklus waktu pagi-siang-sore-malam atau otomatis"
            >
              {stats.timeOfDayMode === 'malam' ? (
                <Moon className="w-3.5 h-3.5 text-indigo-300" />
              ) : stats.timeOfDayMode === 'auto' ? (
                <Clock className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{TIME_MODE_BADGE[stats.timeOfDayMode]} · {stats.timeOfDayLabel}</span>
            </button>

            <button
              onClick={() => onStartXR('vr')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                stats.xrMode === 'vr'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-950/88 border-slate-700 hover:border-cyan-400 text-cyan-300'
              }`}
              title={stats.vrSupported ? 'Masuk ke sesi WebXR Virtual Reality' : 'Coba aktifkan WebXR VR'}
            >
              <Glasses className="w-3.5 h-3.5" />
              <span>{stats.xrMode === 'vr' ? 'Keluar VR' : 'Mode VR'}</span>
            </button>

            <button
              onClick={() => onStartXR('ar')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                stats.xrMode === 'ar'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-950/88 border-slate-700 hover:border-emerald-400 text-emerald-300'
              }`}
              title={stats.arSupported ? 'Masuk ke sesi WebXR Augmented Reality' : 'Coba aktifkan WebXR AR'}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{stats.xrMode === 'ar' ? 'Keluar AR' : 'Mode AR'}</span>
            </button>

            <button
              onClick={onOpenGallery}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Galeri POV</span>
            </button>

            <button
              onClick={onSwitchToVoxel}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-slate-700 hover:bg-slate-800 text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5" />
              <span>Mode Voxel</span>
            </button>

            <button
              onClick={onOpenVRTech}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-slate-700 hover:bg-slate-800 text-xs font-medium text-cyan-300 cursor-pointer whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Info WebXR</span>
            </button>

            <button
              onClick={onSwitchToVRTour}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <Glasses className="w-3.5 h-3.5" />
              <span>Raja Ampat 360°</span>
            </button>

            {onOpenLoadingScreen && (
              <button
                onClick={onOpenLoadingScreen}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-slate-700 hover:bg-slate-800 text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Layar Muat</span>
              </button>
            )}

            <button
              onClick={onOpenLocalAssets}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-amber-400/35 hover:bg-slate-800 text-xs font-medium text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-300" />
              <span>Aset 3D Lokal</span>
            </button>

            <PWAInstallButton />
          </div>

          {/* Real Natural Earth Archipelago Mini-Map */}
          <div className="rounded-xl border border-amber-300/35 bg-slate-950/92 p-2 shadow-xl w-64">
            <canvas
              ref={miniMapCanvasRef}
              width={240}
              height={110}
              className="rounded-lg block w-full"
            />
            <div className="mt-1.5 flex items-center justify-between px-0.5 text-[10px] text-slate-300">
              <span className="truncate font-semibold text-amber-200">{activeDest.shortName}</span>
              <span className="font-mono tabular-nums text-amber-300">
                {Math.round(miniMap.playerX)}, {Math.round(miniMap.playerZ)}
              </span>
            </div>

            <div className="mt-1.5 pt-1.5 border-t border-slate-800 max-h-24 overflow-y-auto space-y-0.5 text-[10px] pr-0.5">
              {distances.map((item) => {
                const isActive = miniMap.activeDestinationId === item.id;
                const isZoneHere = miniMap.activeZone === item.id && stats.currentBiome !== 'laut_nusantara';
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectRoute(item.id)}
                    className={`w-full flex items-center justify-between px-1.5 py-0.5 rounded text-left cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-amber-400/20 text-amber-200'
                        : isZoneHere
                          ? 'bg-emerald-500/15 text-emerald-200'
                          : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <span className="truncate">{item.name}</span>
                    <span className="font-mono tabular-nums text-amber-300 shrink-0 ml-1">
                      {item.distanceMeters}m · {item.bearingLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Database Connection Error Banner */}
      {dbError && (
        <div className="pointer-events-auto mx-auto max-w-xl rounded-xl border border-rose-500/45 bg-rose-950/90 px-4 py-2 text-xs text-rose-100 shadow-xl flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
          <span className="flex-1">{dbError}</span>
          <button
            onClick={onDismissDbError}
            className="p-1 rounded hover:bg-rose-900/60 text-rose-200 cursor-pointer"
            aria-label="Tutup peringatan database"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* CENTER Crosshair & Context Prompt */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center">
        <div className="w-1.5 h-1.5 rounded-full bg-white/80 shadow" />

        {nearby && (
          <div className="mt-8 rounded-lg border border-amber-300/40 bg-slate-950/88 px-3.5 py-1.5 text-xs font-medium text-amber-100 shadow-lg">
            Tekan <span className="font-mono font-bold text-amber-300">[{nearby.hintKey}]</span> {nearby.label}
          </div>
        )}

        {toast && (
          <div
            className={`mt-3 rounded-lg border px-4 py-2 text-xs font-semibold shadow-xl ${
              toast.tone === 'success'
                ? 'border-emerald-400/50 bg-slate-950/92 text-emerald-200'
                : toast.tone === 'warn'
                  ? 'border-orange-400/50 bg-slate-950/92 text-orange-200'
                  : 'border-cyan-400/40 bg-slate-950/92 text-cyan-100'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>

      {/* NPC Villager Dialogue & Warung Card */}
      {villageDialogue && (
        <div className="pointer-events-auto mx-auto mb-2 max-w-xl w-full rounded-2xl border border-amber-400/45 bg-slate-950/95 px-4 py-3 text-slate-100 shadow-2xl max-h-[54vh] overflow-y-auto">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                {villageDialogue.isVendor ? (
                  <ShoppingBag className="w-4 h-4 text-amber-300" />
                ) : (
                  <MessageCircle className="w-4 h-4 text-amber-300" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-amber-200">{villageDialogue.name}</span>
                  <span className="text-[11px] font-medium text-emerald-300">
                    · {villageDialogue.role}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">{villageDialogue.villageName}</p>
              </div>
            </div>
            <button
              onClick={onCloseVillageDialogue}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Tutup dialog warga"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-2 space-y-1.5 text-xs leading-relaxed">
            <p className="text-slate-100 font-medium">“{villageDialogue.greeting}”</p>
            <p className="text-slate-300 text-[11px]">{villageDialogue.lore}</p>
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/35 px-2.5 py-1.5 text-[11px] text-cyan-200">
              <span className="font-semibold text-cyan-300">Petunjuk Warga: </span>
              {villageDialogue.missionTip}
            </div>
          </div>

          {villageDialogue.isVendor && villageDialogue.shopItems && villageDialogue.shopItems.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{villageDialogue.shopName || 'Warung Desa Nusantara'}</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums font-bold text-amber-200">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>{score.toLocaleString('id-ID')} Poin</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {villageDialogue.shopItems.map((item) => {
                  const canAfford = score >= item.pricePoints;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">{item.name}</div>
                        <div className="text-[10px] text-slate-400 leading-snug">{item.description}</div>
                        <div className="mt-0.5 text-[10px] text-emerald-300 font-mono">
                          +{item.healAmount} HP · +{item.staminaAmount} Stamina
                          {item.rewardFruit ? ` · +1 ${item.rewardFruit}` : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => onBuyShopItem(villageDialogue.npcId, item.id)}
                        disabled={!canAfford}
                        className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold font-mono tabular-nums transition-colors ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        Beli {item.pricePoints}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-1.5 border-t border-slate-800/80">
                <div className="text-[11px] font-semibold text-emerald-300 mb-1.5">
                  Jual Buah Hutan ke Warung (+35 Poin / buah)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['pisang', 'Pisang'],
                      ['durian', 'Durian'],
                      ['nangka', 'Nangka'],
                      ['manggis', 'Manggis'],
                      ['rambutan', 'Rambutan'],
                      ['salak', 'Salak'],
                      ['mangga', 'Mangga']
                    ] as Array<[keyof FruitBasketCounts, string]>
                  ).map(([fruitKey, label]) => {
                    const qty = basket[fruitKey];
                    if (qty <= 0) return null;
                    return (
                      <button
                        key={fruitKey}
                        onClick={() => onSellFruitToVendor(fruitKey)}
                        className="px-2 py-1 rounded-lg border border-emerald-500/40 bg-emerald-950/45 hover:bg-emerald-900/60 text-emerald-200 text-[10px] font-semibold cursor-pointer transition-colors"
                      >
                        Jual {label} ({qty}) +35
                      </button>
                    );
                  })}
                  {Object.values(basket).every((count) => count <= 0) && (
                    <span className="text-[10px] text-slate-400">
                      Keranjang kosong — petik buah tropis di hutan pulau ini untuk dijual!
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM ROW */}
      <div className="flex items-end justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-950/88 px-3 py-2.5 shadow-xl">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 84 84">
              <circle cx="42" cy="42" r={hpRadius} fill="none" stroke="#1e293b" strokeWidth="6" />
              <circle cx="42" cy="42" r={stamRadius} fill="none" stroke="#1e293b" strokeWidth="5" />
              <circle
                cx="42"
                cy="42"
                r={hpRadius}
                fill="none"
                stroke="#22c55e"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={hpCircum}
                strokeDashoffset={hpCircum * (1 - stats.health / 100)}
              />
              <circle
                cx="42"
                cy="42"
                r={stamRadius}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={stamCircum}
                strokeDashoffset={stamCircum * (1 - stats.stamina / 100)}
              />
            </svg>
            <div className="absolute text-center leading-tight">
              <div className="text-xs font-bold font-mono tabular-nums text-emerald-300">{stats.health}</div>
              <div className="text-[10px] font-mono tabular-nums text-amber-300">{stats.stamina}</div>
            </div>
          </div>

          <div className="text-[11px] space-y-1 text-slate-300 pr-1">
            <div className="font-semibold text-white">Status Penjelajah</div>
            <div className="font-mono tabular-nums text-emerald-300">Kesehatan: {stats.health}%</div>
            <div className="font-mono tabular-nums text-amber-300">Stamina: {stats.stamina}%</div>
            {(stats.isInWater || stats.oxygen < 100) && (
              <div className="font-mono tabular-nums text-cyan-300">Oksigen: {stats.oxygen}%</div>
            )}
            {stats.isRidingHorse && (
              <div className="font-semibold text-amber-300 font-mono tabular-nums">
                Berkuda ({stats.horseViewMode === 'third_person' ? '3rd' : '1st'}) · {stats.speedKmh} km/j
              </div>
            )}
            {stats.isSailingBoat && (
              <div className="flex items-center gap-1 text-cyan-300 font-semibold font-mono tabular-nums">
                <Ship className="w-3 h-3" />
                <span>Pinisi · {stats.speedKmh} km/j</span>
              </div>
            )}
            {stats.isFlyingPlane && (
              <div className="flex items-center gap-1 text-rose-300 font-semibold font-mono tabular-nums">
                <Plane className="w-3 h-3" />
                <span>Terbang · {stats.speedKmh} km/j · {stats.altitudeMeters} m</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Center Collapsible Action & Travel Dock */}
        <div className="pointer-events-auto flex flex-col items-center">
          <button
            onClick={() => setDockOpen((v) => !v)}
            className="mb-1 flex items-center gap-1 rounded-t-lg border border-b-0 border-slate-700 bg-slate-950/92 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Sembunyikan Kontrol' : 'Tampilkan Kontrol'}</span>
          </button>

          {dockOpen && (
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/92 px-3 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-1.5 max-w-4xl">
              {/* Quick 9-Island Select */}
              <select
                value={stats.activeZone}
                onChange={(e) => {
                  const target = e.target.value as IslandZoneId;
                  e.currentTarget.blur();
                  onTeleport(target, 'boat');
                }}
                aria-label="Pilih lokasi cepat Nusantara"
                className="px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-200 cursor-pointer"
              >
                {NUSANTARA_DESTINATIONS.map((dest) => (
                  <option key={dest.id} value={dest.id}>
                    {dest.shortName}
                  </option>
                ))}
              </select>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteract();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Interaksi [E]</span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCallPlane();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Plane className="w-3.5 h-3.5" />
                <span>Pesawat [P]</span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCallPinisi();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Anchor className="w-3.5 h-3.5" />
                <span>Perahu [B]</span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCallHorse();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Kuda [H]</span>
              </button>

              {stats.isRidingHorse && (
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleHorseView();
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Kamera [V]</span>
                </button>
              )}

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onKrisPulse();
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  stats.kerisUnlocked
                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
              >
                {stats.kerisUnlocked ? <Sparkles className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Keris [F]</span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onEatFruit();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Apple className="w-3.5 h-3.5" />
                <span>Buah ({stats.basketTotal})</span>
              </button>

              <span className="hidden xl:inline text-[11px] text-slate-400 pl-1">
                WASD Gerak · Panah / Drag / Klik 2x Kamera 360° · Shift Turbo · M Peta
              </span>
            </div>
          )}
        </div>

        <div className="hidden lg:block w-52" />
      </div>
    </div>
  );
};
