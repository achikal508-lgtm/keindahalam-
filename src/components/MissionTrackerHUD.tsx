import React, { useState } from 'react';
import { TourismMission, UserMissionState, Language } from '../types/tour';
import { RAJA_AMPAT_MISSIONS, calculateExplorerLevel } from '../data/missionsData';
import { Compass, CheckCircle2, Award, ChevronRight, Sparkles, X, Target, Navigation } from 'lucide-react';

interface MissionTrackerHUDProps {
  userMissions: { [missionId: string]: UserMissionState };
  language: Language;
  trackedMissionId?: string | null;
  playerPosition?: [number, number, number] | null;
  onOpenMissionsModal: () => void;
  recentCompletedMission: TourismMission | null;
  onDismissToast: () => void;
  onQuickTravel?: (coords: [number, number, number]) => void;
}

export const MissionTrackerHUD: React.FC<MissionTrackerHUDProps> = ({
  userMissions,
  language,
  trackedMissionId,
  playerPosition,
  onOpenMissionsModal,
  recentCompletedMission,
  onDismissToast,
  onQuickTravel
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Find targeted/active mission
  const activeMission =
    (trackedMissionId && RAJA_AMPAT_MISSIONS.find((m) => m.id === trackedMissionId)) ||
    RAJA_AMPAT_MISSIONS.find((m) => !userMissions[m.id]?.isCompleted) ||
    RAJA_AMPAT_MISSIONS[0];

  const activeProgress = userMissions[activeMission.id];
  const isAllCompleted = RAJA_AMPAT_MISSIONS.every((m) => userMissions[m.id]?.isCompleted);
  const completedCount = RAJA_AMPAT_MISSIONS.filter((m) => userMissions[m.id]?.isCompleted).length;

  // Real-time Distance to Target Location
  let distanceMeters: number | null = null;
  if (playerPosition && activeMission.targetLocation.coords) {
    const dx = playerPosition[0] - activeMission.targetLocation.coords[0];
    const dy = playerPosition[1] - activeMission.targetLocation.coords[1];
    const dz = playerPosition[2] - activeMission.targetLocation.coords[2];
    distanceMeters = Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz));
  }

  // Total XP
  const totalXp = RAJA_AMPAT_MISSIONS.reduce((acc, m) => {
    return userMissions[m.id]?.isCompleted ? acc + m.xpReward : acc;
  }, 0);
  const explorerRank = calculateExplorerLevel(totalXp);

  return (
    <>
      {/* 1. Completion Celebration Toast */}
      {recentCompletedMission && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-11/12 animate-in fade-in slide-in-from-top-6 duration-300">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/95 via-teal-950/95 to-slate-900/95 border-2 border-emerald-400 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-3">
              <div className="text-3xl p-2 rounded-xl bg-emerald-500/20 ring-1 ring-emerald-400/40">
                {recentCompletedMission.badgeIcon}
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Misi Wisata Berhasil!' : 'Quest Completed!'}</span>
                </div>
                <h4 className="text-sm font-bold text-white">
                  {recentCompletedMission.title[language]}
                </h4>
                <p className="text-xs text-emerald-300 font-semibold mt-0.5">
                  +{recentCompletedMission.xpReward} XP · {recentCompletedMission.badgeName[language]}
                </p>
              </div>
            </div>

            <button
              onClick={onDismissToast}
              className="p-1 text-slate-400 hover:text-white rounded-lg bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Floating Quest Tracker HUD (Left-hand screen widget) */}
      <div className="absolute top-24 left-5 z-20 pointer-events-auto select-none max-w-[280px] sm:max-w-[330px]">
        <div className="rounded-2xl bg-slate-950/85 backdrop-blur-md border border-cyan-500/35 shadow-2xl overflow-hidden transition-all duration-200">
          {/* Header Bar */}
          <div
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="px-3.5 py-2.5 bg-gradient-to-r from-cyan-950/80 to-slate-900/90 border-b border-white/10 flex items-center justify-between cursor-pointer hover:bg-cyan-900/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-cyan-400 animate-spin-slow" />
              <span className="text-xs font-bold text-white tracking-wide">
                {language === 'id' ? 'Misi Wisata' : 'Eco-Quests'}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-bold">
                {completedCount}/{RAJA_AMPAT_MISSIONS.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-cyan-300 hover:text-cyan-200 font-medium">
              <span className="font-semibold">{explorerRank.rankTitle[language].split(' ')[0]}</span>
              <span className="text-[10px] text-slate-400">{isCollapsed ? '▼' : '▲'}</span>
            </div>
          </div>

          {/* Body Content */}
          {!isCollapsed && (
            <div className="p-3.5 space-y-3">
              {isAllCompleted ? (
                <div className="text-center py-2 space-y-1">
                  <div className="inline-flex p-2 rounded-full bg-emerald-500/20 text-emerald-300">
                    <Award className="w-6 h-6" />
                  </div>
                  <h5 className="text-xs font-bold text-white">
                    {language === 'id' ? 'Semua Misi Tuntas!' : 'All Quests Mastered!'}
                  </h5>
                  <p className="text-[11px] text-slate-400">
                    {language === 'id'
                      ? 'Anda adalah Duta Kehormatan Raja Ampat resmi!'
                      : 'You are an official Grand Raja Ampat Ambassador!'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <span className="text-2xl shrink-0 p-1.5 rounded-xl bg-white/5 border border-white/10">
                      {activeMission.badgeIcon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                          <Target className="w-3 h-3" />
                          <span>{language === 'id' ? 'Misi Berjalan' : 'Tracked Quest'}</span>
                        </div>
                        {distanceMeters !== null && (
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md ${
                            distanceMeters < 12
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 animate-pulse'
                              : 'bg-white/5 text-cyan-300'
                          }`}>
                            {distanceMeters < 12
                              ? (language === 'id' ? '🎯 Di Lokasi' : '🎯 At Target')
                              : `${distanceMeters}m`}
                          </span>
                        )}
                      </div>

                      <h5 className="text-xs font-bold text-white truncate mt-0.5">
                        {activeMission.title[language]}
                      </h5>

                      <p className="text-[11px] text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                        {activeMission.objectiveHint[language]}
                      </p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>{language === 'id' ? 'Status' : 'Status'}</span>
                      <span className="font-mono text-cyan-300">
                        {activeProgress?.isCompleted ? '1 / 1 (Tuntas)' : '0 / 1 (Menjelajah)'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 rounded-full transition-all duration-300"
                        style={{ width: activeProgress?.isCompleted ? '100%' : '25%' }}
                      />
                    </div>
                  </div>

                  {/* Fast travel hint if coordinates exist */}
                  {activeMission.targetLocation.coords && onQuickTravel && (
                    <button
                      onClick={() => onQuickTravel(activeMission.targetLocation.coords!)}
                      className="w-full py-1.5 px-2 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/60 text-[11px] text-cyan-300 font-semibold border border-cyan-500/30 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Navigation className="w-3 h-3 text-cyan-400" />
                      <span>{language === 'id' ? 'Teleport / Menuju Lokasi' : 'Travel to Coordinates'}</span>
                    </button>
                  )}
                </div>
              )}

              {/* View all missions trigger */}
              <button
                onClick={onOpenMissionsModal}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500/20 to-teal-500/20 hover:from-cyan-500/30 hover:to-teal-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold flex items-center justify-between transition-all cursor-pointer"
              >
                <span>{language === 'id' ? 'Buka Jurnal & Paspor Wisata' : 'Open Quests & Passport'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
