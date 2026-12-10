import React, { useState } from 'react';
import { TourismMission, UserMissionState, Language, MissionCategory } from '../types/tour';
import { RAJA_AMPAT_MISSIONS, calculateExplorerLevel } from '../data/missionsData';
import {
  X,
  Compass,
  CheckCircle2,
  Award,
  Sparkles,
  MapPin,
  Shield,
  Camera,
  Fish,
  Mountain,
  Check,
  Cloud,
  ChevronRight,
  BookOpen,
  Navigation,
  Printer,
  CheckSquare
} from 'lucide-react';
import { User } from 'firebase/auth';
import { soundEngine } from '../services/soundEngine';

interface MissionsModalProps {
  isOpen: boolean;
  userMissions: { [missionId: string]: UserMissionState };
  language: Language;
  currentUser: User | null;
  activeTrackedMissionId?: string | null;
  onClose: () => void;
  onSelectTrackedMission?: (missionId: string) => void;
  onQuickTravel?: (coords: [number, number, number]) => void;
  onOpenPledge?: () => void;
  onOpenAuth?: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  isOpen,
  userMissions,
  language,
  currentUser,
  activeTrackedMissionId,
  onClose,
  onSelectTrackedMission,
  onQuickTravel,
  onOpenPledge,
  onOpenAuth
}) => {
  const [activeTab, setActiveTab] = useState<'quests' | 'passport'>('quests');
  const [selectedCategory, setSelectedCategory] = useState<MissionCategory | 'all'>('all');

  if (!isOpen) return null;

  // Total XP
  const totalXp = RAJA_AMPAT_MISSIONS.reduce((acc, m) => {
    return userMissions[m.id]?.isCompleted ? acc + m.xpReward : acc;
  }, 0);

  const explorerRank = calculateExplorerLevel(totalXp);
  const completedMissions = RAJA_AMPAT_MISSIONS.filter((m) => userMissions[m.id]?.isCompleted);
  const completedCount = completedMissions.length;

  const filteredMissions = RAJA_AMPAT_MISSIONS.filter((m) => {
    if (selectedCategory === 'all') return true;
    return m.category === selectedCategory;
  });

  const categories: { id: MissionCategory | 'all'; label: { id: string; en: string }; icon: any }[] = [
    { id: 'all', label: { id: 'Semua Misi', en: 'All Quests' }, icon: Compass },
    { id: 'wildlife', label: { id: 'Satwa Bahari', en: 'Marine Wildlife' }, icon: Fish },
    { id: 'exploration', label: { id: 'Eksplorasi', en: 'Exploration' }, icon: Mountain },
    { id: 'conservation', label: { id: 'Konservasi', en: 'Conservation' }, icon: Shield },
    { id: 'culture', label: { id: 'Budaya Papua', en: 'Culture' }, icon: Sparkles }
  ];

  const handlePrintPassport = () => {
    soundEngine.playStampSound();
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-slate-900 border border-cyan-500/30 rounded-3xl shadow-2xl p-5 sm:p-7 md:p-8 text-white space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header & Navigation Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
              <Compass className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl md:text-2xl font-extrabold tracking-tight text-white">
                  {language === 'id' ? 'Misi Berwisata Raja Ampat' : 'Raja Ampat Tourism Quests'}
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/30 text-cyan-300">
                  {completedCount}/{RAJA_AMPAT_MISSIONS.length} {language === 'id' ? 'Tuntas' : 'Completed'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'id'
                  ? 'Panduan petualangan wisata edukatif, konservasi bahari, dan paspor cap wisatawan.'
                  : 'Educational adventure guide, marine conservation quests, and traveler stamp passport.'}
              </p>
            </div>
          </div>

          {/* Mode Switch Tabs: Misi vs Paspor Wisatawan */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-950/80 border border-white/10 self-start sm:self-auto">
            <button
              onClick={() => {
                soundEngine.playClickSound();
                setActiveTab('quests');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'quests'
                  ? 'bg-cyan-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Daftar Misi' : 'Quests List'}</span>
            </button>

            <button
              onClick={() => {
                soundEngine.playStampSound();
                setActiveTab('passport');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'passport'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Buku Paspor' : 'Travel Passport'}</span>
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: QUESTS & MISSIONS LIST */}
        {/* ======================================================== */}
        {activeTab === 'quests' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Explorer Rank & Level Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-cyan-950/50 to-slate-950 border border-cyan-500/30 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 font-black text-xl flex items-center justify-center shadow-lg">
                    {explorerRank.level}
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-cyan-400 font-bold block">
                      {language === 'id' ? 'Tingkat Penjelajah Wisata' : 'Explorer Rank'}
                    </span>
                    <h4 className="text-base font-bold text-white">
                      {explorerRank.rankTitle[language]}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <div className="px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-right">
                    <span className="text-[10px] text-slate-400 block">{language === 'id' ? 'Total Poin XP' : 'Total XP'}</span>
                    <span className="text-sm font-extrabold text-cyan-300 font-mono">
                      {totalXp} XP
                    </span>
                  </div>
                </div>
              </div>

              {/* Level Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{language === 'id' ? 'Progres ke Pangkat Berikutnya' : 'Progress to Next Rank'}</span>
                  <span className="font-mono text-cyan-300">{Math.round(explorerRank.progressPercent)}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 border border-white/5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${explorerRank.progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Cloud Sync Status */}
              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 border-t border-white/5">
                <span className="flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {currentUser
                      ? language === 'id'
                        ? 'Progres tersinkronisasi otomatis dengan akun Cloud Firestore Anda'
                        : 'Progress synchronized automatically with your Cloud Firestore account'
                      : language === 'id'
                      ? 'Mode Tamu (Masuk untuk menyimpan capaian secara permanen di Cloud)'
                      : 'Guest Mode (Sign in to permanently sync progress to Cloud)'}
                  </span>
                </span>
                {!currentUser && onOpenAuth && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenAuth();
                    }}
                    className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer underline text-[11px]"
                  >
                    {language === 'id' ? 'Masuk Akun' : 'Sign In'}
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label[language]}</span>
                  </button>
                );
              })}
            </div>

            {/* Mission Cards Grid */}
            <div className="space-y-3.5">
              {filteredMissions.map((mission) => {
                const userState = userMissions[mission.id];
                const isDone = userState?.isCompleted;
                const isTracked = activeTrackedMissionId === mission.id;

                return (
                  <div
                    key={mission.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isDone
                        ? 'bg-emerald-950/20 border-emerald-500/40 shadow-lg shadow-emerald-950/10'
                        : isTracked
                        ? 'bg-cyan-950/40 border-cyan-400 ring-1 ring-cyan-400/50 shadow-lg'
                        : 'bg-slate-950/60 border-white/10 hover:border-cyan-500/40'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div className="text-3xl p-2 rounded-2xl bg-white/5 shrink-0 select-none border border-white/10">
                          {mission.badgeIcon}
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm md:text-base font-bold text-white">
                              {mission.title[language]}
                            </h4>
                            {isDone ? (
                              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/40">
                                <Check className="w-3 h-3" />
                                <span>{language === 'id' ? 'Tuntas & Terstempel' : 'Completed & Stamped'}</span>
                              </span>
                            ) : isTracked ? (
                              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-400/40">
                                <Navigation className="w-3 h-3" />
                                <span>{language === 'id' ? 'Sedang Dilacak di 3D' : 'Tracked in 3D'}</span>
                              </span>
                            ) : null}
                          </div>

                          <p className="text-xs text-slate-300 leading-relaxed">
                            {mission.description[language]}
                          </p>

                          <div className="flex items-center gap-1.5 text-xs text-amber-200/90 font-medium pt-0.5">
                            <span className="text-[11px] uppercase tracking-wide px-1.5 py-0.2 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300">
                              {language === 'id' ? 'Petunjuk' : 'Hint'}
                            </span>
                            <span>{mission.objectiveHint[language]}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1 text-cyan-300">
                              <MapPin className="w-3 h-3 text-cyan-400" />
                              <span>{mission.targetLocation.name[language]}</span>
                            </span>
                            <span className="text-amber-300 font-semibold">
                              +{mission.xpReward} XP
                            </span>
                            <span className="text-emerald-300 font-medium">
                              {language === 'id' ? 'Lencana:' : 'Badge:'} {mission.badgeName[language]}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center sm:flex-col justify-end gap-2 shrink-0 pt-2 sm:pt-0">
                        {isDone ? (
                          <div className="flex items-center gap-1 text-emerald-400 text-xs font-bold py-1">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{language === 'id' ? 'Tercapai' : 'Achieved'}</span>
                          </div>
                        ) : (
                          <>
                            {onSelectTrackedMission && (
                              <button
                                onClick={() => {
                                  soundEngine.playClickSound();
                                  onSelectTrackedMission(mission.id);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                  isTracked
                                    ? 'bg-cyan-500 text-slate-950 font-black'
                                    : 'bg-white/10 hover:bg-white/20 text-cyan-300 border border-cyan-500/30'
                                }`}
                              >
                                <Navigation className="w-3 h-3" />
                                <span>{isTracked ? (language === 'id' ? 'Sedang Dilacak' : 'Tracking') : (language === 'id' ? 'Lacak Misi' : 'Track Quest')}</span>
                              </button>
                            )}

                            {mission.triggerType === 'sign_pledge' && onOpenPledge ? (
                              <button
                                onClick={() => {
                                  onClose();
                                  onOpenPledge();
                                }}
                                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold text-xs hover:brightness-110 shadow-md cursor-pointer transition-all"
                              >
                                {language === 'id' ? 'Ikrar Sekarang' : 'Sign Pledge'}
                              </button>
                            ) : mission.targetLocation.coords && onQuickTravel ? (
                              <button
                                onClick={() => {
                                  onClose();
                                  onQuickTravel(mission.targetLocation.coords!);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md cursor-pointer transition-all flex items-center gap-1"
                              >
                                <MapPin className="w-3.5 h-3.5" />
                                <span>{language === 'id' ? 'Menuju Lokasi' : 'Travel'}</span>
                              </button>
                            ) : null}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: PASPOR WISATAWAN & CAP STEMPEL KOLEKSI */}
        {/* ======================================================== */}
        {activeTab === 'passport' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Passport Booklet Card Container */}
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border-2 border-emerald-400/40 shadow-2xl p-6 sm:p-8 space-y-6">
              {/* Gold Official Watermark Header */}
              <div className="text-center space-y-1.5 border-b border-emerald-500/20 pb-5">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xl font-serif">
                  🇮🇩
                </div>
                <h3 className="text-xs uppercase tracking-widest text-emerald-400 font-mono font-bold">
                  REPUBLIK INDONESIA · KEMENTERIAN PARIWISATA & EKONOMI KREATIF
                </h3>
                <h2 className="text-xl sm:text-2xl font-serif font-black tracking-wider text-amber-200">
                  PASPOR WISATAWAN EKOWISATA RAJA AMPAT
                </h2>
                <p className="text-[11px] text-slate-300 font-mono">
                  OFFICIAL REGENERATIVE MARINE TRAVEL PASSPORT & CONSERVATION VISAS
                </p>
              </div>

              {/* Traveler Biodata Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-white/10 font-mono text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase text-slate-400 block">NAMA WISATAWAN / TRAVELER</span>
                  <p className="font-bold text-white text-sm">
                    {currentUser?.displayName || (currentUser?.email ? currentUser.email.split('@')[0] : 'Wisatawan Bahari (Tamu)')}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase text-slate-400 block">NOMOR PASPOR WISATAWAN</span>
                  <p className="font-bold text-cyan-300">
                    RA-{currentUser ? currentUser.uid.substring(0, 8).toUpperCase() : 'GUEST-2026'}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase text-slate-400 block">STATUS GELAR PENJELAJAH</span>
                  <p className="font-bold text-emerald-300">
                    Lv.{explorerRank.level} · {explorerRank.rankTitle[language]}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase text-slate-400 block">TOTAL AKUMULASI XP</span>
                  <p className="font-bold text-amber-300">
                    {totalXp} XP (Poin Lestari)
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase text-slate-400 block">CAP STEMPEL RESMI TERKUMPUL</span>
                  <p className="font-bold text-white">
                    {completedCount} dari {RAJA_AMPAT_MISSIONS.length} Cap
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase text-slate-400 block">OTORITAS PENERBIT</span>
                  <p className="font-semibold text-slate-300 text-[11px]">
                    Balai Kawasan Konservasi Perairan Kepulauan Raja Ampat
                  </p>
                </div>
              </div>

              {/* Visas & Stamps Collection Page */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5 font-mono">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>LEMBAR CAP STEMPEL EKSPEDISI WISATA (TRAVEL STAMP COLLECTION)</span>
                  </h4>
                  <span className="text-[11px] font-mono text-slate-400">
                    Halaman 1 / 1
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                  {RAJA_AMPAT_MISSIONS.map((mission, index) => {
                    const userState = userMissions[mission.id];
                    const isStamped = userState?.isCompleted;
                    const stampColor = mission.stampColor || '#10b981';
                    // Deterministic slight slant angle for stamp realism
                    const angles = [-4, 3, -2, 5, -3, 2, -5, 4, -1, 3, -4, 2, -2];
                    const rotation = angles[index % angles.length];

                    return (
                      <div
                        key={mission.id}
                        className={`relative p-3 rounded-2xl border flex flex-col items-center justify-center text-center min-h-[125px] transition-all select-none ${
                          isStamped
                            ? 'bg-slate-900/90 shadow-lg'
                            : 'bg-slate-950/40 border-dashed border-white/10 opacity-40'
                        }`}
                        style={{
                          borderColor: isStamped ? `${stampColor}88` : undefined
                        }}
                      >
                        {isStamped ? (
                          <div
                            className="space-y-1 p-2 rounded-xl transition-transform"
                            style={{
                              transform: `rotate(${rotation}deg)`,
                              color: stampColor
                            }}
                          >
                            {/* Stamp Header */}
                            <div className="text-[8px] font-mono font-black tracking-wider uppercase border-b pb-0.5" style={{ borderColor: `${stampColor}44` }}>
                              TAMAN NASIONAL RAJA AMPAT
                            </div>

                            {/* Badge icon */}
                            <div className="text-2xl py-0.5">
                              {mission.badgeIcon}
                            </div>

                            {/* Stamp Name */}
                            <div className="text-[10px] font-black font-mono leading-tight tracking-tight uppercase">
                              {mission.badgeName[language]}
                            </div>

                            {/* Date Stamped */}
                            <div className="text-[8px] font-mono font-bold opacity-80 pt-0.5">
                              ✓ {userState.completedAt ? new Date(userState.completedAt).toLocaleDateString() : 'TERVERIFIKASI'}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1 text-slate-500 text-center">
                            <div className="text-xl opacity-30">{mission.badgeIcon}</div>
                            <div className="text-[10px] font-bold text-slate-400">
                              {mission.title[language].substring(0, 18)}...
                            </div>
                            <div className="text-[9px] font-mono italic">
                              {language === 'id' ? '[Belum Terstempel]' : '[Unstamped]'}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Passport Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-emerald-500/20">
                <span className="text-[11px] text-slate-300 font-mono">
                  {completedCount === RAJA_AMPAT_MISSIONS.length
                    ? language === 'id'
                      ? '🌟 Selamat! Seluruh Cap Paspor Wisatawan telah lengkap terstempel!'
                      : '🌟 Congratulations! All travel passport stamps have been earned!'
                    : language === 'id'
                    ? `Selesaikan ${RAJA_AMPAT_MISSIONS.length - completedCount} misi lagi untuk melengkapi cap paspor Anda.`
                    : `Complete ${RAJA_AMPAT_MISSIONS.length - completedCount} more quests to complete your travel stamps.`}
                </span>

                <button
                  onClick={handlePrintPassport}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold text-xs shadow-lg hover:brightness-110 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{language === 'id' ? 'Cetak / Simpan Paspor Wisatawan' : 'Print / Save Passport'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
