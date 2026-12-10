import React, { useMemo, useState } from 'react';
import { Box, CheckCircle2, FolderOpen, Layers, X } from 'lucide-react';
import {
  getLocalAssetSlotsSummary,
  LocalAssetSlotSpec
} from './localModelAssets';

interface LocalAssetsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LocalAssetsModal: React.FC<LocalAssetsModalProps> = ({ isOpen, onClose }) => {
  const [filter, setFilter] = useState<'all' | 'wildlife' | 'building'>('all');

  const summary = useMemo(() => getLocalAssetSlotsSummary(), []);

  if (!isOpen) return null;

  const allSlots: LocalAssetSlotSpec[] = [...summary.wildlife, ...summary.buildings];
  const filteredSlots =
    filter === 'all'
      ? allSlots
      : allSlots.filter((slot) => slot.category === filter);

  const bundledCount = allSlots.filter((s) => !!s.resolvedUrl).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 font-sans">
      <div className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-amber-100">
              Aset Model 3D Lokal (.GLB / .GLTF)
            </h2>
            <p className="text-xs text-slate-400">
              <span className="font-mono tabular-nums text-emerald-300 font-semibold">
                {bundledCount}/{allSlots.length}
              </span>{' '}
              slot memakai file lokal · Mode offline PWA aktif tanpa database
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel aset lokal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3.5 bg-slate-900/70 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-slate-300">
            <FolderOpen className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              Taruh berkas <code className="text-emerald-300">.glb</code> atau{' '}
              <code className="text-emerald-300">.gltf</code> ke folder{' '}
              <code className="text-amber-200">src/assets/models/wildlife/</code> atau{' '}
              <code className="text-amber-200">src/assets/models/buildings/</code> dengan nama file di bawah agar otomatis dibundel ke aplikasi utama.
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                filter === 'all'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Semua ({allSlots.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('wildlife')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                filter === 'wildlife'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Satwa ({summary.wildlife.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('building')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                filter === 'building'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Bangunan ({summary.buildings.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-slate-800/80">
          {filteredSlots.map((slot) => {
            const isLocalBundled = !!slot.resolvedUrl;
            return (
              <div
                key={`${slot.category}_${slot.id}`}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    {isLocalBundled ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : slot.category === 'wildlife' ? (
                      <Box className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <Layers className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>{slot.label}</span>
                  </div>
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-6">
                    <span>{slot.category === 'wildlife' ? 'Satwa' : 'Bangunan'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{slot.region}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Tinggi {slot.targetHeightMeters.toFixed(1)} m
                    </span>
                  </div>
                </div>

                <div className="pl-6 sm:pl-0 sm:text-right space-y-0.5 shrink-0">
                  <div
                    className={`text-xs font-semibold ${
                      isLocalBundled ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {isLocalBundled
                      ? `Bundel Lokal (${slot.matchedFileName})`
                      : 'Model Bawaan 3D Aktif'}
                  </div>
                  <div className="text-[11px] font-mono text-amber-200/85">
                    {slot.acceptedNames.map((n) => `${n}.glb`).join(' / ')}
                  </div>
                </div>
              </div>
            );
          })}

          {summary.extraUnmatchedFiles.length > 0 && (
            <div className="pt-4 text-xs text-amber-200/90">
              Berkas tambahan di folder aset yang belum cocok dengan nama slot:{' '}
              <span className="font-mono">{summary.extraUnmatchedFiles.join(', ')}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
