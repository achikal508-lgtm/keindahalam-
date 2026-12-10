import React from 'react';
import { InspectableEntity, Language } from '../types/tour';
import { X, Shield, Fish, Mountain, Sparkles, AlertTriangle, Volume2, Sparkle } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';

interface EntityInspectModalProps {
  entity: InspectableEntity | null;
  language: Language;
  onClose: () => void;
}

export const EntityInspectModal: React.FC<EntityInspectModalProps> = ({
  entity,
  language,
  onClose
}) => {
  if (!entity) return null;

  const handlePlayChime = () => {
    soundEngine.playChime();
  };

  const getCategoryColor = () => {
    switch (entity.category) {
      case 'biodiversity':
        return {
          icon: <Fish className="w-4 h-4 text-sky-400" />,
          label: language === 'id' ? 'Satwa & Hayati Bahari' : 'Marine Wildlife',
          badgeBg: 'bg-sky-500/10 text-sky-300 border-sky-500/30'
        };
      case 'conservation':
        return {
          icon: <Shield className="w-4 h-4 text-emerald-400" />,
          label: language === 'id' ? 'Kawasan Konservasi' : 'Conservation Landmark',
          badgeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
        };
      case 'geology':
        return {
          icon: <Mountain className="w-4 h-4 text-amber-400" />,
          label: language === 'id' ? 'Geologi & Formasi Karst' : 'Geological Landmark',
          badgeBg: 'bg-amber-500/10 text-amber-300 border-amber-500/30'
        };
      case 'culture':
        return {
          icon: <Sparkles className="w-4 h-4 text-rose-400" />,
          label: language === 'id' ? 'Kearifan Budaya Papua' : 'Indigenous Papuan Heritage',
          badgeBg: 'bg-rose-500/10 text-rose-300 border-rose-500/30'
        };
    }
  };

  const meta = getCategoryColor();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto bg-slate-900/95 border border-white/15 rounded-2xl shadow-2xl p-6 md:p-7 text-white space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${meta.badgeBg}`}>
                {meta.icon}
                <span>{meta.label}</span>
              </span>
              {entity.iucnStatus && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                  <AlertTriangle className="w-3 h-3" />
                  <span>IUCN: {entity.iucnStatus}</span>
                </span>
              )}
            </div>

            <h3 className="text-xl md:text-2xl font-bold tracking-tight text-white pt-1">
              {entity.name[language]}
            </h3>

            {entity.scientificName && (
              <p className="text-xs italic text-cyan-300 font-mono">
                {entity.scientificName}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            aria-label="Close inspection card"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Narrative Description */}
        <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/40 p-3.5 rounded-xl border border-white/5">
          {entity.description[language]}
        </p>

        {/* Fun Fact */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Sparkle className="w-3.5 h-3.5 text-amber-400" />
            <span>{language === 'id' ? 'Tahukah Anda?' : 'Did You Know?'}</span>
          </span>
          <p className="text-xs text-amber-100/90 leading-relaxed">
            {entity.funFact[language]}
          </p>
        </div>

        {/* Conservation & Cultural Note */}
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>{language === 'id' ? 'Catatan Konservasi & Adat' : 'Conservation & Customary Role'}</span>
          </span>
          <p className="text-xs text-emerald-100/90 leading-relaxed">
            {entity.conservationNote[language]}
          </p>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
          <button
            onClick={handlePlayChime}
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-cyan-400" />
            <span>{language === 'id' ? 'Dengarkan Lonceng' : 'Play Ambient Bell'}</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
          >
            {language === 'id' ? 'Lanjutkan Eksplorasi' : 'Continue Roaming'}
          </button>
        </div>
      </div>
    </div>
  );
};
