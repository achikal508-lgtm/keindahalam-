import React, { useState } from 'react';
import robloxVRImg from '../assets/images/roblox_vr_beach_split_1791881390514.jpg';
import { X, Download, Sparkles, Eye, Info, Smartphone } from 'lucide-react';
import { Language } from '../types/tour';
import { soundEngine } from '../services/soundEngine';

interface RobloxVRModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
}

export const RobloxVRModal: React.FC<RobloxVRModalProps> = ({
  isOpen,
  language,
  onClose
}) => {
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownload = () => {
    soundEngine.playCameraShutter();
    const link = document.createElement('a');
    link.href = robloxVRImg;
    link.download = 'Roblox_VR_RajaAmpat_Beach_4K.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hotspots = [
    {
      id: 'characters',
      x: '50%',
      y: '55%',
      title: {
        id: 'Karakter Roblox Ekowisatawan',
        en: 'Roblox Eco-Tourist Avatars'
      },
      desc: {
        id: 'Karakter blocky Roblox ekspresif mengenakan kacamata renang, masker snorkel, rompi pelampung safety, dan headset VR nirkabel berwisata di perairan dangkal Raja Ampat.',
        en: 'Expressive blocky Roblox avatars wearing swimming goggles, snorkel masks, safety life vests, and wireless VR headsets vacationing in Raja Ampat shallows.'
      }
    },
    {
      id: 'dolphins',
      x: '85%',
      y: '31%',
      title: {
        id: 'Lumba-Lumba Paruh Panjang (Spinner Dolphins)',
        en: 'Spinner Dolphins (Stenella longirostris)'
      },
      desc: {
        id: 'Kawanan lumba-lumba melompat gembira di teluk pulau karst, menemani para wisatawan menikmati keindahan bahari tropis.',
        en: 'Playful pods of spinner dolphins leaping across the turquoise karst bay, accompanying travelers on their tropical expedition.'
      }
    },
    {
      id: 'corals',
      x: '75%',
      y: '68%',
      title: {
        id: 'Taman Karang Fotorealistis',
        en: 'Photorealistic Coral Gardens'
      },
      desc: {
        id: 'Kombinasi karang meja ungu, anemon laut, dan ikan kepe-kepe yang hidup sehat di bawah permukaan air jernih.',
        en: 'A vibrant combination of purple table corals, sea anemones, and butterflyfish thriving beneath crystalline waters.'
      }
    },
    {
      id: 'vr_headset',
      x: '48%',
      y: '90%',
      title: {
        id: 'Perspektif Kacamata VR Imersif',
        en: 'Immersive First-Person VR View'
      },
      desc: {
        id: 'Sudut pandang orang pertama dengan bingkai lensa VR, kontroler haptic di tangan, dan transisi garis air 50-50 (split-level water).',
        en: 'First-person viewpoint complete with VR optical lens frame, handheld haptic controllers, and 50-50 split-level waterline immersion.'
      }
    }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg md:max-w-xl h-[94vh] max-h-[850px] bg-slate-900 border border-cyan-400/30 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-slate-950/90 via-slate-950/60 to-transparent backdrop-blur-xs border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300">
              <Smartphone className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
                <span>Roblox VR Beach 9:16</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-400/20 text-cyan-300">4K Ultra HD</span>
              </h3>
              <p className="text-[10px] text-slate-300">
                {language === 'id' ? 'Format Sinematik Layar Ponsel Android' : 'Android Phone Vertical Composition'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Unduh 4K' : 'Download 4K'}</span>
            </button>

            <button
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 9:16 Vertical Image Container */}
        <div className="relative flex-1 w-full h-full overflow-hidden bg-slate-950 flex items-center justify-center">
          <img
            src={robloxVRImg}
            alt="Roblox VR Beach Scene 4K Ultra HD"
            className="w-full h-full object-cover sm:object-contain select-none pointer-events-auto"
          />

          {/* Interactive Visual Hotspot Markers */}
          {hotspots.map((hs) => (
            <button
              key={hs.id}
              onClick={() => {
                soundEngine.playClickSound();
                setActiveHotspot(activeHotspot === hs.id ? null : hs.id);
              }}
              style={{ left: hs.x, top: hs.y }}
              aria-label={hs.title[language]}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 group p-1.5 rounded-full backdrop-blur-md transition-all cursor-pointer ${
                activeHotspot === hs.id
                  ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-300/50 scale-125'
                  : 'bg-slate-950/70 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 ring-2 ring-white/40 scale-100 hover:scale-110'
              }`}
            >
              <span className="w-2.5 h-2.5 block rounded-full bg-current animate-ping opacity-75 absolute inset-1.5" />
              <Info className="w-3.5 h-3.5 relative" />
            </button>
          ))}

          {/* Active Hotspot Info Card */}
          {activeHotspot && (
            <div className="absolute bottom-6 left-4 right-4 z-20 p-4 rounded-2xl bg-slate-950/90 border border-cyan-400/40 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{hotspots.find((h) => h.id === activeHotspot)?.title[language]}</span>
                </span>
                <button
                  onClick={() => setActiveHotspot(null)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {hotspots.find((h) => h.id === activeHotspot)?.desc[language]}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Helper Bar */}
        <div className="px-4 py-2.5 bg-slate-950/90 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span>💡 {language === 'id' ? 'Klik titik info pada gambar untuk menjelajah detail' : 'Click info pins on the scene to explore details'}</span>
          </div>
          <button
            onClick={handleDownload}
            className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer underline flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            <span>Wallpaper 9:16</span>
          </button>
        </div>
      </div>
    </div>
  );
};
