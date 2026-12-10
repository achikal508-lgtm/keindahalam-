import React from 'react';
import { Hotspot, Language } from '../types/tour';
import { X, Shield, Fish, Mountain, Sparkles, CheckCircle2, AlertTriangle, Volume2 } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';

interface HotspotModalProps {
  hotspot: Hotspot | null;
  language: Language;
  onClose: () => void;
}

export const HotspotModal: React.FC<HotspotModalProps> = ({
  hotspot,
  language,
  onClose
}) => {
  if (!hotspot) return null;

  const handlePlayChime = () => {
    soundEngine.playChime();
  };

  const getCategoryMeta = () => {
    switch (hotspot.category) {
      case 'biodiversity':
        return {
          icon: <Fish className="w-4 h-4 text-sky-400" />,
          label: language === 'id' ? 'Keanekaragaman Hayati' : 'Marine Biodiversity',
          border: 'border-sky-500/30',
          badgeBg: 'bg-sky-500/10 text-sky-300'
        };
      case 'conservation':
        return {
          icon: <Shield className="w-4 h-4 text-emerald-400" />,
          label: language === 'id' ? 'Konservasi & Perlindungan' : 'Marine Conservation',
          border: 'border-emerald-500/30',
          badgeBg: 'bg-emerald-500/10 text-emerald-300'
        };
      case 'geology':
        return {
          icon: <Mountain className="w-4 h-4 text-amber-400" />,
          label: language === 'id' ? 'Geologi & Lanskap Karst' : 'Geological Heritage',
          border: 'border-amber-500/30',
          badgeBg: 'bg-amber-500/10 text-amber-300'
        };
      case 'culture':
        return {
          icon: <Sparkles className="w-4 h-4 text-rose-400" />,
          label: language === 'id' ? 'Budaya & Kearifan Lokal Papua' : 'Indigenous Papuan Heritage',
          border: 'border-rose-500/30',
          badgeBg: 'bg-rose-500/10 text-rose-300'
        };
    }
  };

  const categoryMeta = getCategoryMeta();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-xl max-h-[88vh] overflow-y-auto bg-slate-900/95 border ${categoryMeta.border} rounded-2xl shadow-2xl p-6 md:p-7 text-slate-100 space-y-5`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Row */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md ${categoryMeta.badgeBg}`}>
                {categoryMeta.icon}
                <span>{categoryMeta.label}</span>
              </span>
              {hotspot.iucnStatus && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-semibold">
                  <AlertTriangle className="w-3 h-3" />
                  <span>IUCN: {hotspot.iucnStatus}</span>
                </span>
              )}
            </div>

            <h3 className="text-xl md:text-2xl font-bold tracking-tight text-white pt-1">
              {hotspot.title[language]}
            </h3>

            {hotspot.scientificName && (
              <p className="text-xs italic text-cyan-300/80 font-mono">
                {hotspot.scientificName}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            aria-label="Close hotspot information"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Short Summary Kicker */}
        <p className="text-sm font-medium text-slate-300 leading-relaxed bg-slate-800/50 p-3 rounded-lg border border-white/5">
          {hotspot.shortDesc[language]}
        </p>

        {/* Deep Descriptive Content */}
        <div className="space-y-3 text-sm text-slate-300/90 leading-relaxed">
          <p>{hotspot.details[language]}</p>
        </div>

        {/* Conservation Guidelines Box */}
        {hotspot.conservationTips[language].length > 0 && (
          <div className="pt-2">
            <h4 className="text-xs uppercase tracking-wider font-semibold text-emerald-400 mb-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{language === 'id' ? 'Langkah Konkret Pelestarian' : 'Concrete Conservation Actions'}</span>
            </h4>
            <ul className="space-y-2">
              {hotspot.conservationTips[language].map((tip, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-950/40 p-2.5 rounded-lg border border-emerald-500/15"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
          <button
            onClick={handlePlayChime}
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-cyan-400" />
            <span>{language === 'id' ? 'Bunyikan Lonceng Harmoni' : 'Sound Ambient Chime'}</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
          >
            {language === 'id' ? 'Tutup Informasi' : 'Close Details'}
          </button>
        </div>
      </div>
    </div>
  );
};
