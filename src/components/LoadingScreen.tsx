import React, { useState, useEffect } from 'react';
import { Language } from '../types/tour';
import {
  Waves,
  Sparkles,
  Compass,
  ArrowRight,
  Volume2,
  VolumeX,
  Globe,
  MapPin,
  ChevronLeft,
  ChevronRight,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { soundEngine } from '../services/soundEngine';
import loadingKeindahanAlam from '../assets/images/loading_keindahan_alam_indonesia.jpg';
import playstoreCoverBanner from '../assets/images/playstore_cover_banner_1793851842043.jpg';
import ue5PovArtwork from '../assets/images/nusantara_pov_real_fruit_1796008009524.jpg';

interface LoadingScreenProps {
  isLoading: boolean;
  language: Language;
  onFinishedLoading: () => void;
  onToggleLanguage?: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  isLoading,
  language,
  onFinishedLoading,
  onToggleLanguage
}) => {
  const [progress, setProgress] = useState(0);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [isAudioPreviewPlaying, setIsAudioPreviewPlaying] = useState(false);
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [bgTheme, setBgTheme] = useState<'keindahan_alam' | 'ue5_pov' | 'raja_ampat'>('keindahan_alam');

  const destinationHighlights = [
    {
      titleId: 'Gugusan Karst Raja Ampat',
      titleEn: 'Raja Ampat Karst Archipelago',
      location: 'Papua Barat Daya',
      descId: 'Kepulauan pulau karang zamrud di atas air laut toska kristal, episentrum keanekaragaman hayati laut dunia.',
      descEn: 'Emerald karst island pinnacles floating over turquoise seas, the global epicenter of marine biodiversity.'
    },
    {
      titleId: 'Kaldera Bromo & Puncak Semeru',
      titleEn: 'Mount Bromo & Semeru Volcano',
      location: 'Jawa Timur',
      descId: 'Lautan pasir vulkanik purba yang berselimut kabut pagi dengan latar belakang kawah Bromo dan puncak Semeru.',
      descEn: 'Ancient sea of volcanic sands veiled in dawn mist, framed by Bromo’s crater and Semeru’s majestic summit.'
    },
    {
      titleId: 'Terasering Sawah Jatiluwih',
      titleEn: 'Jatiluwih Rice Terraces',
      location: 'Bali',
      descId: 'Hamparan sawah berundak hijau subur dengan sistem irigasi Subak tradisional warisan budaya dunia UNESCO.',
      descEn: 'Lush green stepped rice terraces governed by Bali’s UNESCO-recognized ancestral Subak irrigation.'
    },
    {
      titleId: 'Gapura Candi Bentar & Budaya',
      titleEn: 'Candi Bentar Gate & Heritage',
      location: 'Nusantara',
      descId: 'Simbol gerbang terbelah arsitektur luhur nusantara yang melambangkan keharmonisan manusia dan alam semesta.',
      descEn: 'Iconic split-gateway architecture symbolizing spiritual balance between humanity and the natural cosmos.'
    }
  ];

  const loadingStages = [
    {
      percent: 22,
      labelId: 'Menyiapkan Keindahan Alam Nusantara...',
      labelEn: 'Preparing Archipelago Natural Wonders...'
    },
    {
      percent: 48,
      labelId: 'Memuat Gugusan Karst Raja Ampat, Bromo & Terasering...',
      labelEn: 'Loading Raja Ampat Karsts, Bromo & Rice Terraces...'
    },
    {
      percent: 74,
      labelId: 'Menghidupkan Ekosistem Hayati, Keris Pusaka & Candi Bentar...',
      labelEn: 'Spawning Wildlife Biosphere, Sacred Keris & Candi Bentar...'
    },
    {
      percent: 92,
      labelId: 'Menyelaraskan Suara Spasial Ombak & Shader PBR...',
      labelEn: 'Harmonizing Spatial Waves & PBR Shaders...'
    },
    {
      percent: 100,
      labelId: 'Keindahan Alam Indonesia Siap Dijelajahi!',
      labelEn: 'Indonesian Natural Wonders Ready to Explore!'
    }
  ];

  // Rotate destination insights
  useEffect(() => {
    const tipInterval = setInterval(() => {
      setCurrentTipIndex((prev) => (prev + 1) % destinationHighlights.length);
    }, 4500);
    return () => clearInterval(tipInterval);
  }, [destinationHighlights.length]);

  // Smooth loading progression
  useEffect(() => {
    if (!isLoading) {
      setProgress(100);
      setActiveStageIndex(loadingStages.length - 1);
      return;
    }

    let currentVal = 0;
    const interval = setInterval(() => {
      const increment = Math.max(2, Math.floor(Math.random() * 5) + 3);
      currentVal = Math.min(100, currentVal + increment);
      setProgress(currentVal);

      if (currentVal < 25) {
        setActiveStageIndex(0);
      } else if (currentVal < 50) {
        setActiveStageIndex(1);
      } else if (currentVal < 75) {
        setActiveStageIndex(2);
      } else if (currentVal < 95) {
        setActiveStageIndex(3);
      } else {
        setActiveStageIndex(4);
      }

      if (currentVal >= 100) {
        clearInterval(interval);
      }
    }, 55);

    return () => clearInterval(interval);
  }, [isLoading]);

  const handleToggleSoundPreview = () => {
    if (!isAudioPreviewPlaying) {
      soundEngine.startAudio();
      if (soundEngine.getMuted()) {
        soundEngine.toggleMute();
      }
      setIsAudioPreviewPlaying(true);
    } else {
      soundEngine.toggleMute();
      setIsAudioPreviewPlaying(!soundEngine.getMuted());
    }
  };

  const handleEnterExperience = () => {
    soundEngine.playClickSound();
    soundEngine.startAudio();
    onFinishedLoading();
  };

  const currentStage = loadingStages[activeStageIndex] || loadingStages[0];
  const currentHighlight = destinationHighlights[currentTipIndex];
  const bgSrc =
    bgTheme === 'keindahan_alam'
      ? loadingKeindahanAlam
      : bgTheme === 'ue5_pov'
        ? ue5PovArtwork
        : playstoreCoverBanner;

  const cycleTheme = () => {
    setBgTheme((prev) =>
      prev === 'keindahan_alam' ? 'ue5_pov' : prev === 'ue5_pov' ? 'raja_ampat' : 'keindahan_alam'
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 text-white overflow-hidden select-none animate-in fade-in duration-300">
      
      {/* FULLSCREEN BACKGROUND */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={bgSrc}
          alt={bgTheme === 'keindahan_alam' ? 'Keindahan Alam Indonesia Loading Screen' : bgTheme === 'ue5_pov' ? 'Nusantara Adventure UE5 POV' : 'Raja Ampat 360 Loading Screen'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center filter brightness-[0.98] contrast-105 saturate-110 transition-opacity duration-500"
        />

        {/* Subtle Edge Vignette */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/35" />
      </div>

      {/* TOP HEADER CONTROLS */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/75 border border-white/15 text-xs text-white/90 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-semibold tracking-wide hidden sm:inline">
              {bgTheme === 'keindahan_alam'
                ? 'Keindahan Nusantara'
                : bgTheme === 'ue5_pov'
                  ? 'Nusantara Realistis UE5'
                  : 'Raja Ampat 360°'}
            </span>
            <span className="text-[11px] text-emerald-300 font-mono">3D / VR</span>
          </div>

          <button
            onClick={cycleTheme}
            title={language === 'id' ? 'Ganti Latar Visual' : 'Toggle Background Visual'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-white/15 text-[11px] font-medium text-slate-200 hover:text-white transition-all cursor-pointer shadow-lg"
          >
            <ImageIcon className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden md:inline">Ganti Latar</span>
          </button>
        </div>

        {/* Right: Audio, Language & Quick Enter Controls */}
        <div className="flex items-center gap-2">
          {/* Sound Toggle */}
          <button
            onClick={handleToggleSoundPreview}
            title={isAudioPreviewPlaying ? 'Heningkan Suara' : 'Uji Audio Alam'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-xs font-medium text-slate-200 hover:text-white transition-colors cursor-pointer shadow-lg"
          >
            {isAudioPreviewPlaying ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300 hidden sm:inline">Audio Aktif</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-300" />
                <span className="hidden sm:inline">Suara Alam</span>
              </>
            )}
          </button>

          {/* Language Toggle */}
          {onToggleLanguage && (
            <button
              onClick={onToggleLanguage}
              title="Ganti Bahasa (ID / EN)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer shadow-lg"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-300" />
              <span>{language === 'id' ? 'ID' : 'EN'}</span>
            </button>
          )}

          {/* Close / Skip button */}
          <button
            onClick={handleEnterExperience}
            title={language === 'id' ? 'Tutup / Langsung Masuk ke Game' : 'Close / Enter Game Directly'}
            className="p-1.5 rounded-lg bg-slate-950/85 hover:bg-rose-950/80 hover:border-rose-500/50 border border-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer shadow-lg"
            aria-label="Tutup Layar Pemuatan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* LOWER-THIRD INTERACTIVE SECTION (ALIGNED DIRECTLY WITH THE IMAGE'S PROGRESS BAR AREA) */}
      <div className="relative z-20 w-full max-w-xl mx-auto px-4 sm:px-6 pb-6 sm:pb-8 flex flex-col items-center text-center space-y-3">
        
        {/* Dynamic Interactive Loading Bar Overlay */}
        <div className="w-full max-w-md sm:max-w-lg">
          {progress >= 100 ? (
            /* Button CTA when 100% complete */
            <button
              onClick={handleEnterExperience}
              className="w-full py-3.5 sm:py-4 px-6 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-400 text-slate-950 font-black text-sm sm:text-base tracking-wider shadow-2xl shadow-emerald-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2.5 border-2 border-emerald-200"
            >
              <Sparkles className="w-4 h-4 fill-current" />
              <span>
                {language === 'id'
                  ? 'KLIK UNTUK JELAJAHI KEINDAHAN ALAM'
                  : 'CLICK TO EXPLORE INDONESIAN NATURE'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            /* Live Progress Bar */
            <div className="relative w-full rounded-xl p-1 bg-slate-950/85 border-2 border-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.45)] overflow-hidden">
              
              {/* Dynamic green fill */}
              <div
                className="h-9 sm:h-10 rounded-lg bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 transition-all duration-150 relative overflow-hidden flex items-center justify-center shadow-inner"
                style={{ width: `${Math.max(6, progress)}%` }}
              >
                {/* Subtle light sweep */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-shimmer" />
              </div>

              {/* Centered Typography: "MEMUAT... {progress}%" */}
              <div className="absolute inset-0 flex items-center justify-center gap-2 pointer-events-none text-xs sm:text-sm font-black tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                <Compass className="w-4 h-4 text-emerald-300" />
                <span>
                  {language === 'id' ? 'MEMUAT...' : 'LOADING...'} {progress}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Subtitle Stage Description */}
        <p className="text-xs sm:text-sm font-medium text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] transition-all">
          {language === 'id' ? currentStage.labelId : currentStage.labelEn}
        </p>

        {/* Minimalist Rotating Destination Highlights */}
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-950/85 border border-white/15 text-[11px] text-slate-200 shadow-md max-w-md">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-bold text-amber-300 truncate">
            {language === 'id' ? currentHighlight.titleId : currentHighlight.titleEn}:
          </span>
          <span className="text-slate-300 truncate">
            {currentHighlight.location}
          </span>
          <div className="flex items-center gap-1 shrink-0 ml-auto">
            <button
              onClick={() => setCurrentTipIndex((prev) => (prev - 1 + destinationHighlights.length) % destinationHighlights.length)}
              className="p-0.5 hover:text-white text-slate-400 cursor-pointer"
              aria-label="Previous Highlight"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <button
              onClick={() => setCurrentTipIndex((prev) => (prev + 1) % destinationHighlights.length)}
              className="p-0.5 hover:text-white text-slate-400 cursor-pointer"
              aria-label="Next Highlight"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
