import React, { useState } from 'react';
import { Scene, Language } from '../types/tour';
import { MapPin, Navigation, ChevronDown, ChevronUp } from 'lucide-react';

interface MinimapProps {
  scenes: Scene[];
  activeSceneId: string;
  headingDegrees: number;
  language: Language;
  onSelectScene: (sceneId: string) => void;
}

export const Minimap: React.FC<MinimapProps> = ({
  scenes,
  activeSceneId,
  headingDegrees,
  language,
  onSelectScene
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // Approximate relative coordinates on stylized radar
  const waypointPositions: Record<string, { x: number; y: number; label: string }> = {
    'scene-boat-approach': { x: 38, y: 55, label: '01. Perahu' },
    'scene-pianemo-overview': { x: 48, y: 44, label: '02. Pianemo' },
    'scene-coral-garden': { x: 58, y: 58, label: '03. Karang' },
    'scene-manta-sanctuary': { x: 72, y: 48, label: '04. Manta' },
    'scene-sunset-finale': { x: 50, y: 68, label: '05. Senja' }
  };

  return (
    <div className="absolute top-20 right-6 z-20 flex flex-col items-end pointer-events-auto">
      <div className="bg-slate-950/85 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-xl text-white transition-all w-48">
        {/* Toggle header */}
        <div
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center justify-between px-3 py-2 bg-slate-900/60 hover:bg-slate-800/80 cursor-pointer border-b border-white/5 text-xs font-semibold"
        >
          <div className="flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-200">{language === 'id' ? 'Radar Bahari' : 'Marine Radar'}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-mono text-cyan-300">
            <span>{headingDegrees}°</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </div>
        </div>

        {isExpanded && (
          <div className="p-3">
            {/* Radar Viewport with archipelago outline */}
            <div className="relative w-full h-32 rounded-lg bg-sky-950/40 border border-cyan-500/20 overflow-hidden flex items-center justify-center">
              {/* Radar Rings */}
              <div className="absolute w-24 h-24 rounded-full border border-cyan-500/20 pointer-events-none" />
              <div className="absolute w-14 h-14 rounded-full border border-cyan-500/15 pointer-events-none" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-full h-px bg-cyan-500/10" />
                <div className="h-full w-px bg-cyan-500/10" />
              </div>

              {/* Stylized Island Landmass Silhouettes (Waigeo, Gam, Pianemo) */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40" viewBox="0 0 100 100">
                {/* Waigeo North */}
                <path d="M 15 10 Q 30 8 45 15 Q 55 25 70 20 Q 85 25 90 40 Q 75 45 60 38 Z" fill="#047857" />
                {/* Batanta South */}
                <path d="M 20 85 Q 40 80 65 82 Q 75 90 50 95 Z" fill="#047857" />
                {/* Pianemo Clusters */}
                <circle cx="48" cy="48" r="4" fill="#059669" />
                <circle cx="53" cy="52" r="3" fill="#059669" />
                <circle cx="42" cy="54" r="3" fill="#059669" />
              </svg>

              {/* Real-time FOV Cone following current heading */}
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                style={{ transform: `rotate(${headingDegrees}deg)` }}
              >
                <div
                  className="w-0 h-0 border-l-[18px] border-l-transparent border-r-[18px] border-r-transparent border-t-[38px] border-t-cyan-400/30 opacity-70 origin-bottom"
                  style={{ transform: 'translateY(-19px)' }}
                />
              </div>

              {/* Waypoints */}
              {scenes.map((scene) => {
                const pos = waypointPositions[scene.id];
                if (!pos) return null;
                const isActive = scene.id === activeSceneId;

                return (
                  <button
                    key={scene.id}
                    onClick={() => onSelectScene(scene.id)}
                    title={scene.title[language]}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 p-1 rounded-full transition-transform cursor-pointer ${
                      isActive
                        ? 'bg-cyan-400 text-slate-950 scale-125 ring-2 ring-cyan-300 ring-offset-1 ring-offset-slate-900 z-10'
                        : 'bg-slate-700/80 hover:bg-slate-600 text-white scale-100 hover:scale-110'
                    }`}
                  >
                    <span className="block w-2 h-2 rounded-full bg-current" />
                  </button>
                );
              })}
            </div>

            <div className="mt-2 text-[10px] text-slate-400 flex items-center justify-between">
              <span>0.56° S, 130.65° E</span>
              <span className="text-cyan-300 font-medium">Papua Barat Daya</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
