import React, { useEffect, useState } from 'react';
import { Waves, ArrowDown, ArrowUp } from 'lucide-react';
import { Language } from '../types/tour';

interface DiveTransitionProps {
  isActive: boolean;
  type: 'dive' | 'surface';
  language: Language;
  onTransitionComplete: () => void;
}

export const DiveTransition: React.FC<DiveTransitionProps> = ({
  isActive,
  type,
  language,
  onTransitionComplete
}) => {
  const [depth, setDepth] = useState<number>(0);

  useEffect(() => {
    if (!isActive) return;

    let current = type === 'dive' ? 0 : 14;
    const target = type === 'dive' ? 14 : 0;
    const step = type === 'dive' ? 1 : -1;

    const interval = setInterval(() => {
      current += step;
      setDepth(current);

      if ((type === 'dive' && current >= target) || (type === 'surface' && current <= target)) {
        clearInterval(interval);
        setTimeout(() => {
          onTransitionComplete();
        }, 300);
      }
    }, 70);

    return () => clearInterval(interval);
  }, [isActive, type, onTransitionComplete]);

  if (!isActive) return null;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center bg-sky-950/90 backdrop-blur-md animate-in fade-in duration-300">
      {/* Animated Water Bubble Swarm */}
      <div className="absolute inset-0 overflow-hidden opacity-75">
        {[...Array(24)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-cyan-200/30 border border-cyan-100/50 animate-bounce"
            style={{
              width: `${Math.random() * 28 + 12}px`,
              height: `${Math.random() * 28 + 12}px`,
              left: `${Math.random() * 95}%`,
              top: `${Math.random() * 95}%`,
              animationDuration: `${Math.random() * 1.5 + 0.8}s`
            }}
          />
        ))}
      </div>

      {/* Center Cinematic Depth Badge */}
      <div className="relative z-10 flex flex-col items-center gap-3 text-center px-6 py-5 rounded-2xl bg-slate-900/80 border border-cyan-400/30 shadow-2xl backdrop-blur-xl">
        <div className="p-3 rounded-full bg-cyan-500/20 text-cyan-300 animate-pulse">
          {type === 'dive' ? <ArrowDown className="w-8 h-8" /> : <ArrowUp className="w-8 h-8" />}
        </div>

        <div className="space-y-1">
          <p className="text-xs uppercase tracking-widest text-cyan-300 font-semibold">
            {type === 'dive'
              ? language === 'id' ? 'Menyelam ke Bawah Laut' : 'Descending Below Surface'
              : language === 'id' ? 'Naik ke Permukaan Laut' : 'Ascending to Surface'}
          </p>
          <div className="text-3xl font-extrabold font-mono text-white tracking-tight">
            {depth} <span className="text-lg font-normal text-cyan-200">Meter</span>
          </div>
          <p className="text-xs text-slate-400">
            {type === 'dive'
              ? language === 'id' ? 'Memasuki zona terumbu karang kaya cahaya...' : 'Entering sunlight coral euphotic zone...'
              : language === 'id' ? 'Menyambut hangatnya cahaya senja...' : 'Welcoming the warm twilight glow...'}
          </p>
        </div>
      </div>
    </div>
  );
};
