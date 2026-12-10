import React, { useState, useRef, useEffect } from 'react';
import { PlayerLocomotionState, MovementStyle, Language, FreeRoamLocation } from '../types/tour';
import { FREE_ROAM_LOCATIONS } from '../data/freeRoamData';
import {
  Compass,
  Camera,
  Glasses,
  Footprints,
  Sparkles,
  MapPin,
  Waves,
  Anchor,
  Mountain,
  Palmtree,
  Fish,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Volume2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Eye,
  Maximize2
} from 'lucide-react';
import { soundEngine } from '../services/soundEngine';

interface FreeRoamHUDProps {
  locomotionState: PlayerLocomotionState;
  currentDepth: number;
  movementStyle: MovementStyle;
  isMaskEquipped: boolean;
  isCameraActive: boolean;
  photoCount: number;
  language: Language;
  onToggleMovementStyle: () => void;
  onToggleMask: () => void;
  onToggleCamera: () => void;
  onSnapPhoto: () => void;
  onOpenGallery: () => void;
  onSelectLocation: (location: FreeRoamLocation) => void;
  onVirtualJoystickMove?: (vec: { x: number; y: number }) => void;
  onLookDelta?: (delta: { x: number; y: number }) => void;
  isPointerLocked?: boolean;
  onTogglePointerLock?: () => void;
  onOpenRobloxVR?: () => void;
}

export const FreeRoamHUD: React.FC<FreeRoamHUDProps> = ({
  locomotionState,
  currentDepth,
  movementStyle,
  isMaskEquipped,
  isCameraActive,
  photoCount,
  language,
  onToggleMovementStyle,
  onToggleMask,
  onToggleCamera,
  onSnapPhoto,
  onOpenGallery,
  onSelectLocation,
  onVirtualJoystickMove,
  onLookDelta,
  isPointerLocked = false,
  onTogglePointerLock
}) => {
  const [isLocationsOpen, setIsLocationsOpen] = useState<boolean>(false);
  const [joystickPos, setJoystickPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isJoystickDragging, setIsJoystickDragging] = useState<boolean>(false);

  // Active Look Direction button pressing state
  const lookIntervalRef = useRef<number | null>(null);

  const startContinuousLook = (dx: number, dy: number) => {
    if (onLookDelta) {
      onLookDelta({ x: dx, y: dy });
    }
    if (lookIntervalRef.current) clearInterval(lookIntervalRef.current);
    lookIntervalRef.current = window.setInterval(() => {
      if (onLookDelta) {
        onLookDelta({ x: dx, y: dy });
      }
    }, 40);
  };

  const stopContinuousLook = () => {
    if (lookIntervalRef.current) {
      clearInterval(lookIntervalRef.current);
      lookIntervalRef.current = null;
    }
    if (onLookDelta) {
      onLookDelta({ x: 0, y: 0 });
    }
  };

  useEffect(() => {
    return () => {
      if (lookIntervalRef.current) clearInterval(lookIntervalRef.current);
    };
  }, []);

  // Virtual Joystick Touch Handlers for Mobile (Left side - Movement)
  const handleJoystickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsJoystickDragging(true);
    handleJoystickTouchMove(e);
  };

  const handleJoystickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const touch = e.touches[0];
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = touch.clientX - centerX;
    const dy = touch.clientY - centerY;
    const dist = Math.min(36, Math.sqrt(dx * dx + dy * dy));
    const angle = Math.atan2(dy, dx);

    const nx = Math.cos(angle) * (dist / 36);
    const ny = Math.sin(angle) * (dist / 36);

    setJoystickPos({ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist });

    if (onVirtualJoystickMove) {
      onVirtualJoystickMove({ x: nx, y: ny });
    }
  };

  const handleJoystickTouchEnd = () => {
    setIsJoystickDragging(false);
    setJoystickPos({ x: 0, y: 0 });
    if (onVirtualJoystickMove) {
      onVirtualJoystickMove({ x: 0, y: 0 });
    }
  };

  const getLocomotionBadge = () => {
    switch (locomotionState) {
      case 'diving':
        return {
          icon: <Waves className="w-4 h-4 text-cyan-300 animate-pulse" />,
          label: language === 'id' ? `Menyelam (${Math.round(Math.abs(currentDepth))}m)` : `Diving (${Math.round(Math.abs(currentDepth))}m)`,
          bg: 'bg-teal-950/80 border-teal-400/40 text-teal-200'
        };
      case 'swimming_surface':
        return {
          icon: <Waves className="w-4 h-4 text-sky-300" />,
          label: language === 'id' ? 'Berenang di Permukaan' : 'Surface Swimming',
          bg: 'bg-sky-950/80 border-sky-400/40 text-sky-200'
        };
      case 'boating':
        return {
          icon: <Anchor className="w-4 h-4 text-amber-300" />,
          label: language === 'id' ? 'Di Atas Perahu Kayu' : 'Aboard Longboat',
          bg: 'bg-amber-950/80 border-amber-400/40 text-amber-200'
        };
      case 'walking':
      default:
        return {
          icon: <Footprints className="w-4 h-4 text-emerald-300" />,
          label: language === 'id' ? 'Berjalan di Darat' : 'Walking on Land',
          bg: 'bg-slate-900/80 border-white/20 text-slate-200'
        };
    }
  };

  const badge = getLocomotionBadge();

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-4 md:p-6">
      {/* Top Status & Fast Travel Row */}
      <div className="flex items-center justify-between gap-4 pointer-events-auto">
        {/* Left: Locomotion status & Mask indicator */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-lg text-xs font-semibold backdrop-blur-md ${badge.bg}`}>
            {badge.icon}
            <span>{badge.label}</span>
          </div>

          {isMaskEquipped && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-950/80 border border-cyan-400/30 text-cyan-200 text-xs font-medium backdrop-blur-md">
              <Glasses className="w-3.5 h-3.5 text-cyan-300" />
              <span>{language === 'id' ? 'Masker Selam Aktif' : 'Dive Mask On'}</span>
            </div>
          )}

          {/* Pointer Lock Mode Toggle Button */}
          {onTogglePointerLock && (
            <button
              onClick={onTogglePointerLock}
              className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border shadow-lg text-xs font-medium backdrop-blur-md transition-colors cursor-pointer ${
                isPointerLocked
                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-white/15'
              }`}
              title={language === 'id' ? 'Kunci kursor mouse untuk melihat sekeliling bebas (tekan Esc untuk keluar)' : 'Lock mouse cursor for free FPS look (press Esc to unlock)'}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {isPointerLocked
                  ? language === 'id' ? 'Mode Kursor Bebas (Esc)' : 'FPS Look (Esc to exit)'
                  : language === 'id' ? 'Kunci Mouse (FPS Look)' : 'Lock Mouse Look'}
              </span>
            </button>
          )}
        </div>

        {/* Right: Fast Travel Location Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsLocationsOpen(!isLocationsOpen)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-white/15 text-white text-xs font-semibold shadow-xl backdrop-blur-md transition-colors cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            <span>{language === 'id' ? 'Pilih Lokasi Tujuan' : 'Quick Travel Destination'}</span>
            {isLocationsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {isLocationsOpen && (
            <div className="absolute right-0 top-11 w-64 rounded-xl bg-slate-900/95 border border-white/15 shadow-2xl backdrop-blur-xl p-2 space-y-1 animate-in fade-in zoom-in-95">
              {FREE_ROAM_LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => {
                    onSelectLocation(loc);
                    setIsLocationsOpen(false);
                  }}
                  className="w-full flex items-start gap-2.5 p-2 rounded-lg hover:bg-white/10 text-left transition-colors cursor-pointer group"
                >
                  <span className="p-1.5 rounded-md bg-cyan-500/10 text-cyan-300 group-hover:bg-cyan-500/20 mt-0.5">
                    {loc.icon === 'Anchor' ? <Anchor className="w-3.5 h-3.5" /> :
                     loc.icon === 'Palmtree' ? <Palmtree className="w-3.5 h-3.5" /> :
                     loc.icon === 'Mountain' ? <Mountain className="w-3.5 h-3.5" /> :
                     loc.icon === 'Waves' ? <Waves className="w-3.5 h-3.5" /> :
                     <Fish className="w-3.5 h-3.5" />}
                  </span>
                  <div>
                    <h5 className="text-xs font-semibold text-white group-hover:text-cyan-300">
                      {loc.name[language]}
                    </h5>
                    <p className="text-[10px] text-slate-400 line-clamp-1">
                      {loc.description[language]}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Center Camera Shutter Bar (When in Camera Mode) */}
      {isCameraActive && (
        <div className="self-center pointer-events-auto flex items-center gap-4 bg-slate-950/85 backdrop-blur-md px-6 py-3 rounded-2xl border border-amber-400/40 shadow-2xl animate-in slide-in-from-bottom-4">
          <button
            onClick={onSnapPhoto}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Camera className="w-4 h-4 fill-current" />
            <span>{language === 'id' ? 'Ambil Foto' : 'Snap Photo'}</span>
          </button>

          <button
            onClick={onOpenGallery}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <span>{language === 'id' ? 'Album Foto' : 'Album'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-mono">
              {photoCount}
            </span>
          </button>

          <button
            onClick={onToggleCamera}
            className="text-xs text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
          >
            {language === 'id' ? 'Keluar Kamera' : 'Exit Camera'}
          </button>
        </div>
      )}

      {/* Floating On-Screen Look Around Controller (D-Pad Pandangan 360°) */}
      <div className="self-end pointer-events-auto flex flex-col items-center gap-1 bg-slate-950/80 backdrop-blur-md p-2 rounded-2xl border border-cyan-500/30 shadow-2xl mr-2 mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
          <Eye className="w-3 h-3 text-cyan-400" />
          <span>{language === 'id' ? 'Lihat Sekeliling' : 'Look Around'}</span>
        </span>

        {/* Look Up button */}
        <button
          onMouseDown={() => startContinuousLook(0, 1)}
          onMouseUp={stopContinuousLook}
          onMouseLeave={stopContinuousLook}
          onTouchStart={() => startContinuousLook(0, 1)}
          onTouchEnd={stopContinuousLook}
          title={language === 'id' ? 'Lihat ke Atas' : 'Look Up'}
          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-cyan-500 active:text-slate-950 text-white transition-colors cursor-pointer border border-white/10 shadow-sm"
        >
          <ArrowUp className="w-4 h-4" />
        </button>

        {/* Left, Center Reset, Right buttons */}
        <div className="flex items-center gap-1">
          <button
            onMouseDown={() => startContinuousLook(1, 0)}
            onMouseUp={stopContinuousLook}
            onMouseLeave={stopContinuousLook}
            onTouchStart={() => startContinuousLook(1, 0)}
            onTouchEnd={stopContinuousLook}
            title={language === 'id' ? 'Putar ke Kiri (Q / ⬅️)' : 'Turn Left (Q / ⬅️)'}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-cyan-500 active:text-slate-950 text-white transition-colors cursor-pointer border border-white/10 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              if (onLookDelta) {
                // Quick reset look angle
                onLookDelta({ x: 0, y: 0 });
              }
            }}
            title={language === 'id' ? 'Reset Pandangan Lurus' : 'Center Horizon'}
            className="p-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-cyan-300 transition-colors cursor-pointer border border-white/5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onMouseDown={() => startContinuousLook(-1, 0)}
            onMouseUp={stopContinuousLook}
            onMouseLeave={stopContinuousLook}
            onTouchStart={() => startContinuousLook(-1, 0)}
            onTouchEnd={stopContinuousLook}
            title={language === 'id' ? 'Putar ke Kanan (E / ➡️)' : 'Turn Right (E / ➡️)'}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-cyan-500 active:text-slate-950 text-white transition-colors cursor-pointer border border-white/10 shadow-sm"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Look Down button */}
        <button
          onMouseDown={() => startContinuousLook(0, -1)}
          onMouseUp={stopContinuousLook}
          onMouseLeave={stopContinuousLook}
          onTouchStart={() => startContinuousLook(0, -1)}
          onTouchEnd={stopContinuousLook}
          title={language === 'id' ? 'Lihat ke Bawah' : 'Look Down'}
          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-cyan-500 active:text-slate-950 text-white transition-colors cursor-pointer border border-white/10 shadow-sm"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom Control Affordances */}
      <div className="flex items-end justify-between gap-4 pointer-events-auto">
        {/* Mobile On-Screen Virtual Joystick (Left) */}
        <div className="sm:hidden flex flex-col items-center gap-1">
          <div
            onTouchStart={handleJoystickTouchStart}
            onTouchMove={handleJoystickTouchMove}
            onTouchEnd={handleJoystickTouchEnd}
            className="relative w-24 h-24 rounded-full bg-slate-900/60 border border-white/20 backdrop-blur-md flex items-center justify-center touch-none"
          >
            <div
              style={{
                transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)`,
                transition: isJoystickDragging ? 'none' : 'transform 0.15s ease-out'
              }}
              className="w-10 h-10 rounded-full bg-cyan-400/80 border border-cyan-200 shadow-md flex items-center justify-center text-slate-950"
            >
              <Footprints className="w-4 h-4" />
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-medium">
            {language === 'id' ? 'Joystick Gerak' : 'Move Joystick'}
          </span>
        </div>

        {/* Desktop Helper Tooltip with Full Instructions on Looking Around */}
        <div className="hidden sm:flex flex-col gap-1.5 text-[11px] text-slate-300 bg-slate-950/85 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10 shadow-xl max-w-lg">
          <div className="flex items-center gap-2">
            <span className="font-bold text-cyan-300">👀 Cara Melihat Sekeliling:</span>
            <span>Geser Mouse / Tombol Panah (⬅️ ➡️ ⬆️ ⬇️) / Tombol Q & E</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-400">
            <span className="font-semibold text-emerald-300">🚶 Berjalan: WASD</span>
            <span className="text-slate-600">·</span>
            <span className="font-semibold text-amber-300">🏃 Lari: Shift</span>
            <span className="text-slate-600">·</span>
            <span className="font-semibold text-sky-300">🤿 Renang 3D: Space / C</span>
          </div>
        </div>

        {/* Action Tool Buttons (Right) */}
        <div className="flex items-center gap-2">
          {/* Movement Mode Toggle: Smooth Walk vs Teleport */}
          <button
            onClick={onToggleMovementStyle}
            title={movementStyle === 'smooth' ? 'Mode Gerak Halus' : 'Mode Teleportasi'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-white/15 text-white text-xs font-semibold shadow-lg backdrop-blur-md transition-colors cursor-pointer"
          >
            <Footprints className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">
              {movementStyle === 'smooth'
                ? language === 'id' ? 'Gerak Halus' : 'Smooth Walk'
                : language === 'id' ? 'Teleportasi' : 'Teleport Mode'}
            </span>
          </button>

          {/* Masker Selam (Snorkel / Scuba Mask) Toggle */}
          <button
            onClick={() => {
              onToggleMask();
              soundEngine.playScubaInhaleExhale();
            }}
            title={isMaskEquipped ? 'Lepas Masker Selam' : 'Pakai Masker Selam'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border shadow-lg text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer ${
              isMaskEquipped
                ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-bold'
                : 'bg-slate-900/85 hover:bg-slate-800 text-white border-white/15'
            }`}
          >
            <Glasses className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isMaskEquipped
                ? language === 'id' ? 'Lepas Masker' : 'Unequip Mask'
                : language === 'id' ? 'Pakai Masker' : 'Wear Dive Mask'}
            </span>
          </button>

          {/* In-Game Camera Toggle */}
          <button
            onClick={onToggleCamera}
            title={isCameraActive ? 'Tutup Kamera' : 'Buka Kamera Foto'}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border shadow-lg text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer ${
              isCameraActive
                ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                : 'bg-slate-900/85 hover:bg-slate-800 text-white border-white/15'
            }`}
          >
            <Camera className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">
              {language === 'id' ? 'Kamera Foto' : 'Photo Camera'}
            </span>
          </button>

          {/* Photo Gallery Button */}
          {photoCount > 0 && !isCameraActive && (
            <button
              onClick={onOpenGallery}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-white/15 text-cyan-300 text-xs font-semibold shadow-lg backdrop-blur-md transition-colors cursor-pointer"
            >
              <span>{language === 'id' ? 'Foto' : 'Photos'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-cyan-400/20 text-[10px] text-cyan-300 font-mono">
                {photoCount}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
