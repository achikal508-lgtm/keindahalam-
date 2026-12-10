import React, { useMemo } from 'react';
import {
  Compass,
  Navigation,
  MapPin,
  Plane,
  Ship,
  CheckCircle2,
  Lock,
  Sparkles,
  CloudSun,
  X
} from 'lucide-react';
import {
  IslandZoneId,
  NUSANTARA_DESTINATIONS,
  NusantaraDestinationDef,
  RealisticBiomeId,
  DestinationDistanceInfo,
  getDestinationById
} from './types';
import {
  buildIndonesiaSvgPaths,
  geoToMapSvg,
  worldToMapSvg
} from './indonesiaGeo';

interface JourneyMapModalProps {
  isOpen: boolean;
  playerX: number;
  playerZ: number;
  horseX: number;
  horseZ: number;
  boatX: number;
  boatZ: number;
  planeX: number;
  planeZ: number;
  currentBiome: RealisticBiomeId;
  activeZone: IslandZoneId;
  activeDestinationId: IslandZoneId | null;
  completedMissions: string[];
  kerisUnlocked: boolean;
  distances: DestinationDistanceInfo[];
  onSelectRoute: (island: IslandZoneId) => void;
  onFastTravelBoat: (island: IslandZoneId) => void;
  onFastTravelPlane: (island: IslandZoneId) => void;
  onClose: () => void;
}

const SVG_W = 320;
const SVG_H = 140;
const PAD_X = 8;
const PAD_Y = 10;

export const JourneyMapModal: React.FC<JourneyMapModalProps> = ({
  isOpen,
  playerX,
  playerZ,
  horseX,
  horseZ,
  boatX,
  boatZ,
  planeX,
  planeZ,
  currentBiome,
  activeZone,
  activeDestinationId,
  completedMissions,
  kerisUnlocked,
  distances,
  onSelectRoute,
  onFastTravelBoat,
  onFastTravelPlane,
  onClose
}) => {
  const coastlinePath = useMemo(
    () => buildIndonesiaSvgPaths(SVG_W, SVG_H, PAD_X, PAD_Y),
    []
  );

  if (!isOpen) return null;

  const toSvgWorld = (x: number, z: number): [number, number] => {
    const [sx, sy] = worldToMapSvg(x, z, SVG_W, SVG_H, PAD_X, PAD_Y);
    return [
      Math.max(4, Math.min(SVG_W - 4, sx)),
      Math.max(4, Math.min(SVG_H - 4, sy))
    ];
  };

  const [plX, plY] = toSvgWorld(playerX, playerZ);
  const [hsX, hsY] = toSvgWorld(horseX, horseZ);
  const [btX, btY] = toSvgWorld(boatX, boatZ);
  const [apX, apY] = toSvgWorld(planeX, planeZ);

  const [rajaX, rajaY] = geoToMapSvg(130.6, -0.5, SVG_W, SVG_H, PAD_X, PAD_Y);
  const [jayaX, jayaY] = geoToMapSvg(137.18, -4.08, SVG_W, SVG_H, PAD_X, PAD_Y);

  const getDistance = (id: IslandZoneId) =>
    distances.find((d) => d.id === id)?.distanceMeters ?? 0;
  const getBearing = (id: IslandZoneId) =>
    distances.find((d) => d.id === id)?.bearingLabel ?? 'U';

  const activeDest = getDestinationById(activeZone);
  const activeZoneLabel =
    currentBiome === 'laut_nusantara'
      ? `Lautan Nusantara (Dekat ${activeDest.shortName})`
      : activeDest.name;

  const completedCount = NUSANTARA_DESTINATIONS.filter((d) =>
    completedMissions.includes(d.missionId)
  ).length;

  const selectedTarget = activeDestinationId
    ? getDestinationById(activeDestinationId)
    : null;
  const targetSvg = selectedTarget
    ? geoToMapSvg(selectedTarget.lon, selectedTarget.lat, SVG_W, SVG_H, PAD_X, PAD_Y)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/88">
      <div className="relative w-full max-w-6xl rounded-2xl border border-amber-400/30 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-amber-100">
                Peta Geografis Kepulauan Nusantara (Sabang – Merauke)
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                  kerisUnlocked
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                {kerisUnlocked ? (
                  <>
                    <Sparkles className="w-3 h-3" />
                    <span>Keris Pusaka Terbuka!</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3" />
                    <span>Keris Pusaka ({completedCount}/9 Misi)</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Garis pantai asli Indonesia dari Sumatra hingga Papua. Klik pin lokasi untuk menavigasi atau pindah pulau lewat Kapal Pinisi & Pesawat Perintis.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Tutup Peta Nusantara"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 overflow-y-auto">
          {/* Left: Real Natural Earth Coastline SVG Map */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="relative aspect-[16/9] w-full rounded-xl border border-slate-700/80 bg-slate-950 overflow-hidden">
              <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full h-full">
                {/* Deep Tropical Sea & Subtle Bathymetry */}
                <rect width={SVG_W} height={SVG_H} fill="#06223a" />
                <ellipse cx={SVG_W / 2} cy={SVG_H * 0.54} rx={152} ry={62} fill="#082f4e" opacity="0.55" />

                {/* Lat/Lon Nautical Grid */}
                <g stroke="#0e4268" strokeWidth="0.35" opacity="0.7">
                  <line x1="0" y1="35" x2={SVG_W} y2="35" />
                  <line x1="0" y1="70" x2={SVG_W} y2="70" />
                  <line x1="0" y1="105" x2={SVG_W} y2="105" />
                  <line x1="64" y1="0" x2="64" y2={SVG_H} />
                  <line x1="128" y1="0" x2="128" y2={SVG_H} />
                  <line x1="192" y1="0" x2="192" y2={SVG_H} />
                  <line x1="256" y1="0" x2="256" y2={SVG_H} />
                </g>

                {/* Natural Earth Real Indonesia Coastline MultiPolygon */}
                <path
                  d={coastlinePath}
                  fill="#1a4d2e"
                  stroke="#34d399"
                  strokeWidth="0.55"
                  strokeLinejoin="round"
                />

                {/* Inter-Island Route Line from Player to Selected Destination */}
                {targetSvg && (
                  <line
                    x1={plX}
                    y1={plY}
                    x2={targetSvg[0]}
                    y2={targetSvg[1]}
                    stroke="#38bdf8"
                    strokeWidth="1.15"
                    strokeDasharray="3 2.5"
                    opacity="0.9"
                  />
                )}

                {/* Papua Sub-Markers: Raja Ampat & Puncak Jaya */}
                <g opacity="0.85">
                  <circle cx={rajaX} cy={rajaY} r="1.7" fill="#67e8f9" />
                  <text x={rajaX - 2} y={rajaY - 3} textAnchor="end" fill="#67e8f9" fontSize="3.4" fontWeight="600">
                    Raja Ampat
                  </text>
                  <circle cx={jayaX} cy={jayaY} r="1.7" fill="#f8fafc" />
                  <text x={jayaX + 3} y={jayaY + 1.5} textAnchor="start" fill="#f8fafc" fontSize="3.4" fontWeight="600">
                    Puncak Jaya
                  </text>
                </g>

                {/* Active Destination Pulse Ring */}
                {targetSvg && (
                  <circle
                    cx={targetSvg[0]}
                    cy={targetSvg[1]}
                    r="6.2"
                    fill="none"
                    stroke="#fde047"
                    strokeWidth="1.1"
                  />
                )}

                {/* 9 Clickable Location Pins */}
                {NUSANTARA_DESTINATIONS.map((dest) => {
                  const [dx, dy] = geoToMapSvg(dest.lon, dest.lat, SVG_W, SVG_H, PAD_X, PAD_Y);
                  const isSelected = activeDestinationId === dest.id;
                  const isDone = completedMissions.includes(dest.missionId);
                  return (
                    <g
                      key={dest.id}
                      transform={`translate(${dx}, ${dy})`}
                      onClick={() => onSelectRoute(dest.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        r={isSelected ? 4.0 : 3.1}
                        fill={isDone ? '#10b981' : dest.accentColor}
                        stroke="#020617"
                        strokeWidth="0.9"
                      />
                      <text
                        x={0}
                        y={dest.id === 'jawa_timur' || dest.id === 'ntt' ? 8.2 : -5.4}
                        textAnchor="middle"
                        fill={isSelected ? '#fde047' : '#e2e8f0'}
                        fontSize="4.1"
                        fontWeight="700"
                        paintOrder="stroke"
                        stroke="#020617"
                        strokeWidth="1.1"
                      >
                        {dest.shortName}
                      </text>
                    </g>
                  );
                })}

                {/* Horse Marker */}
                <circle cx={hsX} cy={hsY} r="2.2" fill="#f59e0b" stroke="#020617" strokeWidth="0.7" />

                {/* Kapal Pinisi Diamond */}
                <g transform={`translate(${btX}, ${btY})`}>
                  <polygon points="0,-3.2 2.9,0 0,3.2 -2.9,0" fill="#22d3ee" stroke="#020617" strokeWidth="0.7" />
                </g>

                {/* Pesawat Perintis Triangle */}
                <g transform={`translate(${apX}, ${apY})`}>
                  <polygon points="0,-3.6 3.1,2.6 0,1.2 -3.1,2.6" fill="#f43f5e" stroke="#ffffff" strokeWidth="0.6" />
                </g>

                {/* Player Marker */}
                <circle cx={plX} cy={plY} r="3.0" fill="#ffffff" stroke="#020617" strokeWidth="1.0" />
              </svg>

              {/* Map Legend */}
              <div className="absolute bottom-2 left-2 right-2 rounded-lg bg-slate-950/92 border border-slate-800 px-3 py-1.5 text-[11px] text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                <span>Putih: Anda</span>
                <span className="text-cyan-300">Sian: Kapal Pinisi</span>
                <span className="text-rose-300">Merah: Pesawat Perintis</span>
                <span className="text-amber-300">Oranye: Kuda</span>
                <span className="text-emerald-300">Hijau: Misi Selesai</span>
              </div>
            </div>

            {/* Active Location Geo-Cultural Card */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs text-slate-300 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-amber-200">{activeZoneLabel}</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-sky-300">
                  <CloudSun className="w-3.5 h-3.5" />
                  <span>{activeDest.weatherLabel}</span>
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">{activeDest.geographyInfo}</p>
              <p className="text-slate-400 leading-relaxed">{activeDest.cultureInfo}</p>
              <div className="pt-1 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                <span className="text-slate-400">
                  Posisi: {Math.round(playerX)}, {Math.round(playerZ)}
                </span>
                <span className="text-cyan-300">
                  Pinisi: {Math.round(boatX)}, {Math.round(boatZ)}
                </span>
                <span className="text-rose-300">
                  Pesawat: {Math.round(planeX)}, {Math.round(planeZ)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: 9 Indonesian Locations + Travel & Info Cards */}
          <div className="lg:col-span-6 space-y-2.5 max-h-[70vh] overflow-y-auto pr-1">
            {NUSANTARA_DESTINATIONS.map((dest: NusantaraDestinationDef) => {
              const dist = getDistance(dest.id);
              const bearing = getBearing(dest.id);
              const isHere = activeZone === dest.id && currentBiome !== 'laut_nusantara';
              const isTracked = activeDestinationId === dest.id;
              const isDone = completedMissions.includes(dest.missionId);
              return (
                <div
                  key={dest.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isTracked
                      ? 'border-amber-400/60 bg-slate-800/85'
                      : 'border-slate-800 bg-slate-950/75 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 shrink-0" style={{ color: dest.accentColor }} />
                        <h3 className="text-sm font-bold text-white truncate">{dest.name}</h3>
                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="text-slate-300 font-medium">{dest.regionLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-amber-300">
                          {dist.toLocaleString('id-ID')} m ({bearing})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-sky-300">{dest.weatherLabel}</span>
                        {isHere && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-300 font-semibold">Lokasi Aktif</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => {
                          onSelectRoute(dest.id);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-amber-200 cursor-pointer whitespace-nowrap"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>{isTracked ? 'Rute Aktif' : 'Pandu'}</span>
                      </button>
                      <button
                        onClick={() => {
                          onFastTravelBoat(dest.id);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Ship className="w-3 h-3" />
                        <span>Perahu</span>
                      </button>
                      <button
                        onClick={() => {
                          onFastTravelPlane(dest.id);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Plane className="w-3 h-3" />
                        <span>Pesawat</span>
                      </button>
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {dest.geographyInfo}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                    <span className="text-amber-300/90 font-semibold">Misi:</span> {dest.missionHint}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
