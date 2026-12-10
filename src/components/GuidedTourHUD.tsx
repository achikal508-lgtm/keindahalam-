import React from 'react';
import { Scene, TourMode, Language } from '../types/tour';
import { Play, Pause, SkipBack, SkipForward, ArrowDown, ArrowUp, ArrowRight, RotateCcw } from 'lucide-react';

interface GuidedTourHUDProps {
  currentScene: Scene;
  tourMode: TourMode;
  language: Language;
  tourProgressPercent: number;
  isTourPaused: boolean;
  onTogglePause: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onActionPromptClick: (targetSceneId: string, actionType: 'dive' | 'surface' | 'next') => void;
  onResetView: () => void;
}

export const GuidedTourHUD: React.FC<GuidedTourHUDProps> = ({
  currentScene,
  tourMode,
  language,
  tourProgressPercent,
  isTourPaused,
  onTogglePause,
  onPrevScene,
  onNextScene,
  onActionPromptClick,
  onResetView
}) => {
  return (
    <div className="absolute bottom-6 left-6 right-6 z-20 pointer-events-none flex flex-col items-center gap-3">
      {/* Interactive Action Prompt Banner (e.g. "Menyelam ke Bawah Laut") */}
      {currentScene.actionPrompt && (
        <div className="pointer-events-auto animate-bounce">
          <button
            onClick={() =>
              currentScene.actionPrompt &&
              onActionPromptClick(
                currentScene.actionPrompt.targetSceneId,
                currentScene.actionPrompt.actionType
              )
            }
            className={`flex items-center gap-2.5 px-6 py-3 rounded-full text-sm font-bold tracking-wide shadow-2xl transition-all hover:scale-105 active:scale-95 cursor-pointer ${
              currentScene.actionPrompt.actionType === 'dive'
                ? 'bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 text-slate-950 shadow-cyan-500/30'
                : currentScene.actionPrompt.actionType === 'surface'
                  ? 'bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-slate-950 shadow-orange-500/30'
                  : 'bg-white text-slate-950 hover:bg-slate-100 shadow-white/20'
            }`}
          >
            {currentScene.actionPrompt.actionType === 'dive' ? (
              <ArrowDown className="w-5 h-5 animate-pulse" />
            ) : currentScene.actionPrompt.actionType === 'surface' ? (
              <ArrowUp className="w-5 h-5 animate-pulse" />
            ) : (
              <ArrowRight className="w-5 h-5" />
            )}
            <span>{currentScene.actionPrompt[language]}</span>
          </button>
        </div>
      )}

      {/* Main Subtitle & Playback Control Container */}
      <div className="pointer-events-auto w-full max-w-3xl bg-slate-950/85 backdrop-blur-md border border-white/10 rounded-2xl shadow-2xl p-4 md:p-5 text-white space-y-3">
        {/* Timeline bar in guided mode */}
        {tourMode === 'guided' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>{language === 'id' ? 'Kemajuan Tur Wisata 360°' : '360° Virtual Tour Progress'}</span>
              <span className="text-cyan-300 font-bold">{Math.round(tourProgressPercent)}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-teal-400 transition-all duration-300"
                style={{ width: `${tourProgressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Location & Scene Title Row */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold tracking-wider uppercase text-cyan-400">
              {currentScene.locationName[language]}
            </span>
            <h2 className="text-base md:text-lg font-bold text-white tracking-tight">
              {currentScene.title[language]}
            </h2>
          </div>

          {/* Quick Player & Navigation Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onResetView}
              title={language === 'id' ? 'Reset Sudut Pandang' : 'Reset Camera Angle'}
              className="p-2 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={onPrevScene}
              title={language === 'id' ? 'Adegan Sebelumnya' : 'Previous Scene'}
              className="p-2 text-slate-300 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            {tourMode === 'guided' && (
              <button
                onClick={onTogglePause}
                title={isTourPaused ? 'Lanjutkan Tur' : 'Jeda Tur'}
                className="p-2 text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
              >
                {isTourPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
              </button>
            )}

            <button
              onClick={onNextScene}
              title={language === 'id' ? 'Adegan Selanjutnya' : 'Next Scene'}
              className="p-2 text-slate-300 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Spoken Narration Subtitle */}
        <p className="text-xs md:text-sm text-slate-300 leading-relaxed italic border-t border-white/5 pt-2">
          "{currentScene.narration[language]}"
        </p>

        {/* Bottom Helper Instruction */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
          <div className="flex items-center gap-2">
            <span>🖱️ {language === 'id' ? 'Geser layar / mouse untuk melihat 360°' : 'Drag screen/mouse to rotate 360°'}</span>
            <span aria-hidden="true">·</span>
            <span>📍 {language === 'id' ? 'Klik titik info interaktif' : 'Click interactive hotspots'}</span>
          </div>
          <span className="text-cyan-300 font-medium">
            {language === 'id' ? 'Surga Bawah Laut Papua' : 'Papua Marine Haven'}
          </span>
        </div>
      </div>
    </div>
  );
};
