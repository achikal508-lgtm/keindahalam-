import React, { useState } from 'react';
import { ROBLOX_STUDIO_FILES, INSTALLATION_STEPS, LuauFile } from '../data/luauCodeTemplates';
import {
  FolderTree,
  FileCode,
  Copy,
  Check,
  Download,
  Terminal,
  BookOpen,
  Folder,
  Layers,
  ChevronRight,
  Sparkles
} from 'lucide-react';

export const RobloxStudioExporterTab: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<LuauFile>(ROBLOX_STUDIO_FILES[0]);
  const [copied, setCopied] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'scripts' | 'guide'>('scripts');

  const handleCopyCode = () => {
    navigator.clipboard.writeText(selectedFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFile = (file: LuauFile) => {
    const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllBundle = () => {
    const bundle: Record<string, string> = {};
    ROBLOX_STUDIO_FILES.forEach((f) => {
      bundle[f.path] = f.code;
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Roblox_Admin_NPC_Suite_${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Subtab Navigation */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('scripts')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeSubTab === 'scripts'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white bg-slate-900'
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span>Koleksi Script Luau (.luau)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('guide')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeSubTab === 'guide'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                : 'text-slate-400 hover:text-white bg-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Panduan Instalasi & Pengujian Studio</span>
          </button>
        </div>

        <button
          onClick={handleDownloadAllBundle}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-cyan-300" />
          <span className="hidden sm:inline">Download Seluruh Paket</span>
        </button>
      </div>

      {activeSubTab === 'scripts' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Roblox Explorer Sidebar */}
          <div className="lg:col-span-4 p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-white border-b border-white/10 pb-3">
              <FolderTree className="w-4 h-4 text-cyan-400" />
              <span>Roblox Studio Explorer Tree</span>
            </div>

            <div className="space-y-1.5 text-xs font-mono">
              {ROBLOX_STUDIO_FILES.map((file) => {
                const isSelected = selectedFile.path === file.path;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedFile(file)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-950/80 border-cyan-400/60 text-white shadow-lg shadow-cyan-500/10'
                        : 'bg-slate-950/60 border-white/5 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <FileCode
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        file.type === 'Script'
                          ? 'text-emerald-400'
                          : file.type === 'LocalScript'
                          ? 'text-cyan-400'
                          : 'text-purple-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold truncate text-[11px]">{file.filename}</div>
                      <div className="text-[10px] text-slate-400 truncate">{file.location}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Luau Code Viewer */}
          <div className="lg:col-span-8 rounded-2xl bg-slate-950 border border-white/10 overflow-hidden shadow-2xl flex flex-col">
            {/* Code Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 border-b border-white/10 text-xs">
              <div>
                <span className="font-mono font-bold text-cyan-300">{selectedFile.filename}</span>
                <span className="text-[11px] text-slate-400 block">{selectedFile.description}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Tersalin!' : 'Salin Kode'}</span>
                </button>

                <button
                  onClick={() => handleDownloadFile(selectedFile)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  title="Unduh File Luau"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Code Editor Box */}
            <pre className="p-5 font-mono text-xs text-slate-200 overflow-x-auto overflow-y-auto max-h-[550px] leading-relaxed bg-slate-950 select-text">
              <code>{selectedFile.code}</code>
            </pre>
          </div>
        </div>
      ) : (
        /* INSTALLATION & TESTING GUIDE */
        <div className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-6">
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-purple-400" />
              <span>Langkah Pemasangan & Prosedur Pengujian di Roblox Studio</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Ikuti petunjuk di bawah ini untuk memasang seluruh sistem ModuleScript, RemoteFunction, dan PathfindingService ke dalam game Roblox Anda.
            </p>
          </div>

          <div className="space-y-4">
            {INSTALLATION_STEPS.map((step) => (
              <div
                key={step.step}
                className="p-4 rounded-xl bg-slate-950 border border-white/10 space-y-2 relative overflow-hidden"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {step.step}
                  </span>
                  <h4 className="font-bold text-white text-sm">{step.title}</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed pl-10">{step.description}</p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs text-cyan-200 space-y-2">
            <span className="font-bold block text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Prosedur Pengujian Keamanan & Pathfinding:</span>
            </span>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              <li>
                <strong>Verifikasi Izin Server:</strong> Cobalah memanggil RemoteFunction dari akun pemain biasa (bukan whitelist). Server wajib menolak dan mencatat log security breach.
              </li>
              <li>
                <strong>Verifikasi PathfindingService:</strong> Buat rintangan balok (Part solid) di antara NPC dan waypoint. NPC secara cerdas akan melompat atau memutar jalan berkat konfigurasi `AgentCanJump = true`.
              </li>
              <li>
                <strong>Verifikasi ProximityPrompt:</strong> Dekati NPC di dalam jarak 12 studs, tekan tombol [E] selama durasi hold, dan pastikan event dialog client terpanggil.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
