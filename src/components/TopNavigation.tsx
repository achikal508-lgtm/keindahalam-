import React from 'react';
import { Scene, TourMode, Language } from '../types/tour';
import { Volume2, VolumeX, Glasses, Compass, Globe, Sparkles, User as UserIcon, Cloud, ShieldCheck, Smartphone, Palette, Box } from 'lucide-react';
import { User } from 'firebase/auth';

interface TopNavigationProps {
  scenes: Scene[];
  activeSceneId: string;
  tourMode: TourMode;
  language: Language;
  isMuted: boolean;
  currentUser: User | null;
  completedMissionsCount: number;
  totalMissionsCount?: number;
  onSelectScene: (sceneId: string) => void;
  onToggleTourMode: () => void;
  onToggleVRMode: () => void;
  onToggleMute: () => void;
  onToggleLanguage: () => void;
  onOpenPledge: () => void;
  onOpenAuth: () => void;
  onOpenMissions: () => void;
  onOpenPrivacy?: () => void;
  onOpenPlayStoreKit?: () => void;
  onOpenLoadingScreen?: () => void;
  onOpenVisualStudio?: () => void;
  onOpenNusantaraCraft?: () => void;
  onOpenNusantaraRealistic?: () => void;
}

export const TopNavigation: React.FC<TopNavigationProps> = ({
  scenes,
  activeSceneId,
  tourMode,
  language,
  isMuted,
  currentUser,
  completedMissionsCount,
  totalMissionsCount = 13,
  onSelectScene,
  onToggleTourMode,
  onToggleVRMode,
  onToggleMute,
  onToggleLanguage,
  onOpenPledge,
  onOpenAuth,
  onOpenMissions,
  onOpenPrivacy,
  onOpenPlayStoreKit,
  onOpenLoadingScreen,
  onOpenVisualStudio,
  onOpenNusantaraCraft,
  onOpenNusantaraRealistic
}) => {
  return (
    <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-8 px-6 py-4 bg-gradient-to-b from-slate-950/85 via-slate-950/50 to-transparent backdrop-blur-xs border-b border-white/10 text-white">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSelectScene(scenes[0].id);
          }}
          className="text-lg font-bold tracking-tight text-white hover:text-cyan-300 transition-colors whitespace-nowrap flex items-center gap-2"
        >
          <span>Raja Ampat 360° VR</span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-950/80 border border-cyan-400/40 text-cyan-300 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>8K HD</span>
          </span>
        </a>
      </div>

      {/* Zone 2: 4-5 clean single-line chapter links */}
      <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-300">
        {scenes.map((scene, idx) => {
          const isActive = scene.id === activeSceneId;
          const chapterNumber = `0${idx + 1}`;
          return (
            <button
              key={scene.id}
              onClick={() => onSelectScene(scene.id)}
              className={`transition-colors whitespace-nowrap shrink-0 hover:text-white cursor-pointer ${
                isActive
                  ? 'text-cyan-300 font-semibold border-b border-cyan-400 pb-0.5'
                  : 'text-slate-300'
              }`}
            >
              <span>{chapterNumber}. {scene.title[language]}</span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary Action & Quick Tool Affordances */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Language switch */}
        <button
          onClick={onToggleLanguage}
          title={language === 'id' ? 'Ganti ke Bahasa Inggris' : 'Switch to Indonesian'}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-white/10 hover:bg-white/20 border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-slate-300" />
          <span className="uppercase tracking-wider">{language === 'id' ? 'ID' : 'EN'}</span>
        </button>

        {/* Audio Ambient Mute Toggle */}
        <button
          onClick={onToggleMute}
          title={isMuted ? 'Nyalakan Suara Alam' : 'Matikan Suara'}
          className="p-2 text-slate-300 hover:text-white rounded-md bg-white/10 hover:bg-white/20 border border-white/10 transition-colors cursor-pointer"
          aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
        </button>

        {/* Stereo VR Mode Button */}
        <button
          onClick={onToggleVRMode}
          title="Mode Kacamata VR (Cardboard / Side-by-Side)"
          className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
            tourMode === 'stereo_vr'
              ? 'bg-cyan-500 text-slate-950 font-semibold border-cyan-400'
              : 'bg-white/10 hover:bg-white/20 text-white border-white/10'
          }`}
        >
          <Glasses className="w-4 h-4" />
          <span>{tourMode === 'stereo_vr' ? 'Keluar VR' : 'VR Headset'}</span>
        </button>

        {/* Ikrar Lestari CTA */}
        <button
          onClick={onOpenPledge}
          className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40 rounded-md transition-colors whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{language === 'id' ? 'Ikrar Lestari' : 'Ocean Pledge'}</span>
        </button>

        {/* Misi Berwisata Quest Button */}
        <button
          onClick={onOpenMissions}
          title={language === 'id' ? 'Jurnal Misi Berwisata & Lencana Konservasi' : 'Eco-Tourism Missions & Badges'}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md bg-gradient-to-r from-cyan-950/80 to-slate-900/90 hover:from-cyan-900/90 hover:to-slate-800/90 border border-cyan-400/50 text-cyan-200 transition-all whitespace-nowrap cursor-pointer shadow-sm hover:scale-102"
        >
          <Compass className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">{language === 'id' ? 'Misi Wisata' : 'Quests'}</span>
          <span className="px-1.5 py-0.2 rounded-full bg-cyan-400 text-slate-950 font-black text-[10px]">
            {completedMissionsCount}/{totalMissionsCount}
          </span>
        </button>

        {/* Play Store Cover & Media Kit CTA */}
        {onOpenPlayStoreKit && (
          <button
            onClick={onOpenPlayStoreKit}
            title={language === 'id' ? 'Cover & Aset Google Play Store' : 'Google Play Store Media Kit & Cover'}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:text-white bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-400/40 rounded-md transition-all shadow-xs whitespace-nowrap cursor-pointer hover:shadow-emerald-500/20"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">{language === 'id' ? 'Play Store Cover' : 'Play Store Kit'}</span>
          </button>
        )}

        {/* Nusantara 3D Realistic Game CTA */}
        {onOpenNusantaraRealistic && (
          <button
            onClick={onOpenNusantaraRealistic}
            title="Kembali ke Game Jelajahi Nusantara 3D"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-md transition-all whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Nusantara 3D</span>
          </button>
        )}

        {/* Nusantara Craft Voxel Game CTA */}
        {onOpenNusantaraCraft && (
          <button
            onClick={onOpenNusantaraCraft}
            title="Mainkan Game Voxel 3D: Nusantara Craft"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-all whitespace-nowrap cursor-pointer"
          >
            <Box className="w-3.5 h-3.5" />
            <span>Nusantara Craft</span>
          </button>
        )}

        {/* Loading Screen Preview CTA */}
        {onOpenLoadingScreen && (
          <button
            onClick={onOpenLoadingScreen}
            title={language === 'id' ? 'Tampilkan Layar Pemuatan (Loading Screen)' : 'Preview Loading Screen'}
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 hover:text-white bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-400/40 rounded-md transition-all shadow-xs whitespace-nowrap cursor-pointer hover:shadow-cyan-500/20"
          >
            <Compass className="w-3.5 h-3.5 text-cyan-400 animate-spin-slow" />
            <span>{language === 'id' ? 'Loading Screen' : 'Loading Screen'}</span>
          </button>
        )}

        {/* Visual Art Direction & VFX Studio CTA */}
        {onOpenVisualStudio && (
          <button
            onClick={onOpenVisualStudio}
            title={language === 'id' ? 'Studio Gaya Visual, Palet Warna & Efek VFX' : 'Visual Art & VFX Studio'}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:text-white bg-amber-950/60 hover:bg-amber-900/80 border border-amber-400/50 rounded-md transition-all shadow-xs whitespace-nowrap cursor-pointer hover:shadow-amber-500/20"
          >
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">{language === 'id' ? 'Gaya Visual & VFX' : 'Art Studio'}</span>
          </button>
        )}

        {/* Kebijakan Privasi CTA */}
        {onOpenPrivacy && (
          <button
            onClick={onOpenPrivacy}
            title={language === 'id' ? 'Kebijakan Privasi & Perlindungan Data' : 'Privacy Policy & Data Protection'}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">{language === 'id' ? 'Privasi' : 'Privacy'}</span>
          </button>
        )}

        {/* Firebase Cloud Account & Sync */}
        <button
          onClick={onOpenAuth}
          title={currentUser ? (language === 'id' ? 'Profil Cloud Anda' : 'Your Cloud Profile') : (language === 'id' ? 'Masuk ke Firebase' : 'Sign In')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-all whitespace-nowrap cursor-pointer ${
            currentUser
              ? 'bg-cyan-950/80 hover:bg-cyan-900 border-cyan-400/50 text-cyan-200'
              : 'bg-white/10 hover:bg-white/20 border-white/10 text-white'
          }`}
        >
          {currentUser ? (
            <>
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || 'User'}
                  className="w-4 h-4 rounded-full object-cover border border-cyan-300"
                />
              ) : (
                <div className="w-4 h-4 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center font-bold text-[10px]">
                  {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <span className="max-w-[80px] sm:max-w-[110px] truncate font-semibold">
                {currentUser.displayName?.split(' ')[0] || 'Akun'}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </>
          ) : (
            <>
              <UserIcon className="w-3.5 h-3.5 text-cyan-300" />
              <span>{language === 'id' ? 'Masuk / Akun' : 'Sign In'}</span>
            </>
          )}
        </button>

        {/* Mode Switcher: 3D Free Roam vs 360 Panorama */}
        <button
          onClick={onToggleTourMode}
          className={`px-4 py-2 text-xs font-semibold rounded-lg shadow-md transition-all whitespace-nowrap cursor-pointer ${
            tourMode === 'free_roam'
              ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 hover:brightness-110'
              : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
          }`}
        >
          {tourMode === 'free_roam'
            ? language === 'id'
              ? 'Mode Panorama 360°'
              : '360° Panorama Mode'
            : language === 'id'
              ? 'Mode Jelajah Bebas 3D'
              : 'Free-Roam 3D Mode'}
        </button>
      </div>
    </header>
  );
};
