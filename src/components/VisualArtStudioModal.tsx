import React, { useState } from 'react';
import {
  X,
  Palette,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  User,
  Trees,
  Check,
  Eye,
  Sliders,
  Layers,
  Zap,
  Waves,
  ShieldCheck,
  Compass,
  ArrowRight
} from 'lucide-react';
import { Language } from '../types/tour';
import {
  VisualStylePreset,
  TimeOfDayPreset,
  VFXSettings,
  CURATED_PALETTES,
  ICONIC_CHARACTERS,
  INTERACTIVE_ENVIRONMENT_FEATURES
} from '../types/visualArt';

interface VisualArtStudioModalProps {
  isOpen: boolean;
  language: Language;
  vfxSettings: VFXSettings;
  onUpdateVFXSettings: (settings: VFXSettings) => void;
  onClose: () => void;
}

export const VisualArtStudioModal: React.FC<VisualArtStudioModalProps> = ({
  isOpen,
  language,
  vfxSettings,
  onUpdateVFXSettings,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'style' | 'palette' | 'characters' | 'environment' | 'vfx'>('style');
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>(ICONIC_CHARACTERS[0].id);

  if (!isOpen) return null;

  const handleStyleChange = (style: VisualStylePreset) => {
    onUpdateVFXSettings({
      ...vfxSettings,
      visualStyle: style
    });
  };

  const handleTimeOfDayChange = (time: TimeOfDayPreset) => {
    onUpdateVFXSettings({
      ...vfxSettings,
      timeOfDay: time
    });
  };

  const handlePaletteChange = (paletteId: string) => {
    onUpdateVFXSettings({
      ...vfxSettings,
      activePaletteId: paletteId
    });
  };

  const handleToggleVFX = (key: keyof VFXSettings) => {
    onUpdateVFXSettings({
      ...vfxSettings,
      [key]: !vfxSettings[key]
    });
  };

  const selectedCharacter = ICONIC_CHARACTERS.find((c) => c.id === selectedCharacterId) || ICONIC_CHARACTERS[0];
  const activePalette = CURATED_PALETTES.find((p) => p.id === vfxSettings.activePaletteId) || CURATED_PALETTES[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-cyan-500/30 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b border-white/10 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-teal-500 to-emerald-400 p-0.5 shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center text-cyan-300">
                <Palette className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  {language === 'id' ? 'Studio Arah Seni & Visual (Art Direction)' : 'Visual Art & VFX Studio'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
                  5 Pilar Desain
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {language === 'id'
                  ? 'Gaya Visual · Palet Warna · Desain Karakter · Desain Lingkungan · Efek Visual Dinamis'
                  : 'Visual Style · Color Palette · Character Design · Environment Design · Dynamic VFX'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (5 Core Pillars) */}
        <div className="flex items-center gap-2 px-5 sm:px-8 pt-3 pb-2 border-b border-white/5 bg-slate-950/40 overflow-x-auto text-xs font-medium scrollbar-none">
          <button
            onClick={() => setActiveTab('style')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'style'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '1. Gaya Visual' : '1. Visual Style'}</span>
          </button>

          <button
            onClick={() => setActiveTab('palette')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'palette'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '2. Palet Warna' : '2. Color Palette'}</span>
          </button>

          <button
            onClick={() => setActiveTab('characters')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'characters'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '3. Desain Karakter' : '3. Characters'}</span>
          </button>

          <button
            onClick={() => setActiveTab('environment')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'environment'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Trees className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '4. Lingkungan' : '4. Environment'}</span>
          </button>

          <button
            onClick={() => setActiveTab('vfx')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'vfx'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '5. Efek Visual (VFX)' : '5. Dynamic VFX'}</span>
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
          
          {/* TAB 1: GAYA VISUAL (VISUAL STYLE) */}
          {activeTab === 'style' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-400/20 text-xs text-cyan-200 leading-relaxed">
                <span className="font-bold text-white block mb-1">
                  {language === 'id' ? '🎯 Filosofi Gaya Visual Raja Ampat 360°' : '🎯 Visual Style Philosophy'}
                </span>
                {language === 'id'
                  ? 'Kami menetapkan gaya utama "Realistis Sinematik Bahari (Photorealistic Ocean Expedition)" untuk menghormati keaslian alam Raja Ampat. Setiap sudut tebing karst, kejernihan air laguna, dan gerakan pari manta dibuat akurat secara biologis dan visual agar memberikan rasa kehadiran nyata (sense of presence).'
                  : 'We adopt "Cinematic Photorealistic Ocean Expedition" as our primary visual identity to respect Raja Ampat’s natural authenticity. Karst pinnacles, turquoise water caustics, and manta physics are biologically and visually faithful to invoke genuine VR presence.'}
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  {language === 'id' ? 'Pilih Preset Gaya Visual Aktif:' : 'Choose Active Visual Style Preset:'}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Preset 1: Realistic Cinematic (Default) */}
                  <div
                    onClick={() => handleStyleChange('realistic_cinematic')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                      vfxSettings.visualStyle === 'realistic_cinematic'
                        ? 'bg-cyan-950/70 border-cyan-400 shadow-xl shadow-cyan-500/15'
                        : 'bg-slate-950/60 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
                        <Waves className="w-5 h-5" />
                      </div>
                      {vfxSettings.visualStyle === 'realistic_cinematic' && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded-full border border-cyan-400/40">
                          <Check className="w-3 h-3 text-cyan-400" />
                          <span>Aktif</span>
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Realistis Sinematik</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Tekstur dome 8K fotorealistik, pencahayaan matahari PBR lembut, kabut kedalaman laut (depth fog), dan simulasi gelombang air presisi.
                      </p>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center gap-1 text-[10px] font-mono text-cyan-400">
                      <Zap className="w-3 h-3" />
                      <span>ACES Filmic Tone Mapping</span>
                    </div>
                  </div>

                  {/* Preset 2: Stylized Neo-Tropis */}
                  <div
                    onClick={() => handleStyleChange('stylized_celshade')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                      vfxSettings.visualStyle === 'stylized_celshade'
                        ? 'bg-emerald-950/70 border-emerald-400 shadow-xl shadow-emerald-500/15'
                        : 'bg-slate-950/60 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      {vfxSettings.visualStyle === 'stylized_celshade' && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-400/40">
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Aktif</span>
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Stylized Neo-Tropis</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Warna cerah kartun modern (*vibrant cel-shading*), kontras siluet tajam, air pirus berkilau pendar, dan kesan petualangan tropis hangat.
                      </p>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center gap-1 text-[10px] font-mono text-emerald-400">
                      <Zap className="w-3 h-3" />
                      <span>High Saturation & Clarity</span>
                    </div>
                  </div>

                  {/* Preset 3: Retro Arcade Diver 90s */}
                  <div
                    onClick={() => handleStyleChange('retro_arcade')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                      vfxSettings.visualStyle === 'retro_arcade'
                        ? 'bg-purple-950/70 border-purple-400 shadow-xl shadow-purple-500/15'
                        : 'bg-slate-950/60 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
                        <Compass className="w-5 h-5" />
                      </div>
                      {vfxSettings.visualStyle === 'retro_arcade' && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-purple-300 bg-purple-950 px-2 py-0.5 rounded-full border border-purple-400/40">
                          <Check className="w-3 h-3 text-purple-400" />
                          <span>Aktif</span>
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Retro 90s Arcade Diver</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Gaya nostaljik arcade simulator tahun 90-an dengan scanline lembut, dither grid, dan pendaran warna CRT monitor kapal selam.
                      </p>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center gap-1 text-[10px] font-mono text-purple-400">
                      <Zap className="w-3 h-3" />
                      <span>CRT Scanlines & Dither</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Consistency Guidelines Table */}
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/10 space-y-2">
                <span className="text-xs font-bold text-white block">Aturan Konsistensi Seni:</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-300">
                  <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
                    <span className="text-cyan-300 font-semibold block">1. Skala Biologis Nyata</span>
                    <p className="text-slate-400">Pari manta 6m, kima 1.5m, dermaga 2.2m tinggi agar rasio kedalaman VR konsisten.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
                    <span className="text-emerald-300 font-semibold block">2. Pencahayaan Sinkron</span>
                    <p className="text-slate-400">Arah bayangan karst di darat selaras dengan arah sinar *god rays* di bawah air.</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
                    <span className="text-amber-300 font-semibold block">3. Zero Visual Clutter</span>
                    <p className="text-slate-400">HUD minimalis transparan tanpa elemen yang menghalangi pandangan 360° pengguna.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PALET WARNA (COLOR PALETTE) */}
          {activeTab === 'palette' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {language === 'id' ? 'Palet Warna Harmonis Terkurasi' : 'Curated Harmonious Color Palettes'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === 'id'
                      ? 'Prinsip 60-30-10: 60% warna dasar samudera/karst, 30% warna terumbu/vegetasi, 10% aksen pendaran emas/neon.'
                      : '60-30-10 rule: 60% base ocean/karst, 30% reef/flora, 10% vibrant interactive accents.'}
                  </p>
                </div>
              </div>

              {/* Palette Selection Grid */}
              <div className="space-y-4">
                {CURATED_PALETTES.map((pal) => {
                  const isSelected = vfxSettings.activePaletteId === pal.id;
                  return (
                    <div
                      key={pal.id}
                      onClick={() => handlePaletteChange(pal.id)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                        isSelected
                          ? 'bg-slate-900 border-cyan-400 shadow-xl shadow-cyan-500/10'
                          : 'bg-slate-950/50 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-white">{pal.name[language]}</h4>
                            {isSelected && (
                              <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded-full border border-cyan-400/40">
                                Palet Aktif
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{pal.description[language]}</p>
                        </div>
                      </div>

                      {/* Swatches Visual Bar */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                        {pal.swatches.map((swatch, sIdx) => (
                          <div key={sIdx} className="space-y-1.5 p-2 rounded-xl bg-slate-950/80 border border-white/5">
                            <div
                              className="h-9 rounded-lg shadow-inner border border-white/15"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <div className="flex justify-between items-center text-[10px] font-mono">
                              <span className="font-bold text-white truncate">{swatch.name}</span>
                              <span className="text-slate-400">{swatch.hex}</span>
                            </div>
                            <span className="text-[9px] text-slate-500 block truncate">{swatch.role}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: DESAIN KARAKTER (CHARACTER DESIGN) */}
          {activeTab === 'characters' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-400/20 text-xs text-cyan-200 leading-relaxed">
                <span className="font-bold text-white block mb-1">
                  {language === 'id' ? '👤 Prinsip Desain Karakter Unik & Berjiwa' : '👤 Character Design Principles'}
                </span>
                {language === 'id'
                  ? 'Setiap karakter mewakili pilar penting ekosistem Raja Ampat: Tetua adat bahari penjaga Sasi, ilmuwan biologi manta, ranger polisi patroli suaka, dan fotografer konservasi. Mereka memiliki siluet visual kontras, palet warna kostum khas, dan dialog berkarakter.'
                  : 'Every character embodies a vital pillar of Raja Ampat’s sanctuary: indigenous elders guarding Sasi customs, manta scientists, marine patrol rangers, and eco-photojournalists. Distinct silhouettes, tailored signature gear, and rich personality voices.'}
              </div>

              {/* Character Selector Chips */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ICONIC_CHARACTERS.map((char) => {
                  const isSelected = selectedCharacterId === char.id;
                  return (
                    <button
                      key={char.id}
                      onClick={() => setSelectedCharacterId(char.id)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-950/80 border-cyan-400 shadow-lg shadow-cyan-500/20'
                          : 'bg-slate-950/60 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="text-2xl mb-1">{char.avatarEmoji}</div>
                      <div className="text-xs font-bold text-white truncate">{char.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{char.role[language]}</div>
                    </button>
                  );
                })}
              </div>

              {/* Detailed Character Card */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-cyan-400/40 flex items-center justify-center text-3xl shadow-lg">
                      {selectedCharacter.avatarEmoji}
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-white">{selectedCharacter.name}</h4>
                      <p className="text-xs font-medium text-cyan-300">{selectedCharacter.role[language]}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {selectedCharacter.colorSignatures.map((c, idx) => (
                      <div
                        key={idx}
                        className="w-5 h-5 rounded-full border border-white/20 shadow-xs"
                        style={{ backgroundColor: c }}
                        title={`Signature Color ${c}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="font-bold text-emerald-400 block">Kepribadian & Watak:</span>
                    <p className="text-slate-300 leading-relaxed">{selectedCharacter.personality[language]}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="font-bold text-cyan-400 block">Siluet Visual & Desain Kostum:</span>
                    <p className="text-slate-300 leading-relaxed">{selectedCharacter.visualSilhouette[language]}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="font-bold text-amber-400 block">Perlengkapan Ikonik:</span>
                    <p className="text-slate-300 leading-relaxed">{selectedCharacter.signatureGear[language]}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/60 border border-white/5 space-y-1">
                    <span className="font-bold text-purple-400 block">Gaya Nada Bicara:</span>
                    <p className="text-slate-300 leading-relaxed">{selectedCharacter.voiceTone[language]}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DESAIN LINGKUNGAN INTERAKTIF (ENVIRONMENT DESIGN) */}
          {activeTab === 'environment' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-400/20 text-xs text-cyan-200 leading-relaxed">
                <span className="font-bold text-white block mb-1">
                  {language === 'id' ? '🏝️ Desain Lingkungan Detail & Elemen Interaktif' : '🏝️ Interactive Environment Architecture'}
                </span>
                {language === 'id'
                  ? 'Lingkungan 3D Raja Ampat dirancang dengan prinsip eksplorasi multi-lapisan: dermaga kayu ulin tradisional, pantai pasir putih halus, formasi tebing karst purba dengan 320 anak tangga, hingga taman karang kedalaman 14 meter yang dipenuhi satwa hidup.'
                  : 'Multi-tiered 3D environment architecture: salt-weathered ironwood jetty, powder white sands, prehistoric karst cliffs with 320 eco-timber steps, down to 14m deep coral amphitheaters populated by living wildlife.'}
              </div>

              {/* Interactive Features List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {INTERACTIVE_ENVIRONMENT_FEATURES.map((feat) => (
                  <div
                    key={feat.id}
                    className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3 hover:border-cyan-400/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                        <span>{feat.title[language]}</span>
                      </h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-white/5">
                        {feat.location}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-400/20 text-cyan-200">
                        <span className="font-semibold text-white block text-[11px] mb-0.5">🎮 Mekanik Interaktif:</span>
                        <p className="text-[11px] text-slate-300 leading-relaxed">{feat.interactivity[language]}</p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-900/60 border border-white/5">
                        <span className="font-semibold text-slate-300 block text-[11px] mb-0.5">🎨 Detail Visual Imersif:</span>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{feat.visualDetail[language]}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: EFEK VISUAL & PENCAHAYAAN DINAMIS (DYNAMIC VFX) */}
          {activeTab === 'vfx' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Dynamic Time of Day / Lighting Selector */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>{language === 'id' ? 'Pencahayaan Dinamis & Waktu Hari:' : 'Dynamic Lighting & Time of Day:'}</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Noon */}
                  <button
                    onClick={() => handleTimeOfDayChange('bright_noon')}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      vfxSettings.timeOfDay === 'bright_noon'
                        ? 'bg-amber-950/60 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                        : 'bg-slate-950/50 border-white/10 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
                      <Sun className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">Siang Tropis Cerah</div>
                      <div className="text-[10px] text-slate-400">Air toska kristal & visibilitas 8K</div>
                    </div>
                  </button>

                  {/* Sunset */}
                  <button
                    onClick={() => handleTimeOfDayChange('golden_sunset')}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      vfxSettings.timeOfDay === 'golden_sunset'
                        ? 'bg-rose-950/60 border-rose-400 text-white shadow-lg shadow-rose-500/10'
                        : 'bg-slate-950/50 border-white/10 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-rose-500/20 text-rose-300">
                      <Sunset className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">Senja Emas Arborek</div>
                      <div className="text-[10px] text-slate-400">Pendaran tembaga & bayangan panjang</div>
                    </div>
                  </button>

                  {/* Bioluminescent Night */}
                  <button
                    onClick={() => handleTimeOfDayChange('bioluminescent_night')}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      vfxSettings.timeOfDay === 'bioluminescent_night'
                        ? 'bg-cyan-950/80 border-cyan-400 text-white shadow-lg shadow-cyan-500/20'
                        : 'bg-slate-950/50 border-white/10 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
                      <Moon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">Malam Bioluminescent</div>
                      <div className="text-[10px] text-slate-400">Pendaran neon plankton bawah air</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Dynamic Particle & Shading VFX Switches */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>{language === 'id' ? 'Sakelar Efek Visual Partikel & Shaders:' : 'VFX Particle & Shading Toggles:'}</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  
                  {/* God Rays */}
                  <div
                    onClick={() => handleToggleVFX('enableGodRays')}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10 hover:border-white/20 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        <span>Sinar Matahari Tembus Air (God Rays)</span>
                      </span>
                      <p className="text-[11px] text-slate-400">Berkas cahaya volumetrik tembus ke dasar karang</p>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        vfxSettings.enableGodRays ? 'bg-cyan-500 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-slate-950 shadow-md" />
                    </div>
                  </div>

                  {/* Underwater Caustics */}
                  <div
                    onClick={() => handleToggleVFX('enableUnderwaterCaustics')}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10 hover:border-white/20 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Waves className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Kaustik Air Laut (Caustic Shimmer)</span>
                      </span>
                      <p className="text-[11px] text-slate-400">Riak cahaya bergelombang di pasir dan karang</p>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        vfxSettings.enableUnderwaterCaustics ? 'bg-cyan-500 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-slate-950 shadow-md" />
                    </div>
                  </div>

                  {/* Plankton Particles */}
                  <div
                    onClick={() => handleToggleVFX('enablePlanktonParticles')}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10 hover:border-white/20 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                        <span>Partikel Plankton Mengambang</span>
                      </span>
                      <p className="text-[11px] text-slate-400">600+ partikel organik melayang di kedalaman 6-DOF</p>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        vfxSettings.enablePlanktonParticles ? 'bg-cyan-500 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-slate-950 shadow-md" />
                    </div>
                  </div>

                  {/* Scuba Bubble Bursts */}
                  <div
                    onClick={() => handleToggleVFX('enableScubaBubbles')}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10 hover:border-white/20 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Waves className="w-3.5 h-3.5 text-blue-400" />
                        <span>Jejak Gelembung Selam (Scuba Bubbles)</span>
                      </span>
                      <p className="text-[11px] text-slate-400">Efek gelembung udara naik saat menyelam dengan masker</p>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        vfxSettings.enableScubaBubbles ? 'bg-cyan-500 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-slate-950 shadow-md" />
                    </div>
                  </div>

                  {/* Bioluminescence */}
                  <div
                    onClick={() => handleToggleVFX('enableBioluminescence')}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10 hover:border-white/20 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Pendaran Cahaya Malam (Bioluminescence)</span>
                      </span>
                      <p className="text-[11px] text-slate-400">Pendaran neon pada kima raksasa dan ubur-ubur</p>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        vfxSettings.enableBioluminescence ? 'bg-cyan-500 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-slate-950 shadow-md" />
                    </div>
                  </div>

                  {/* Bloom Glow */}
                  <div
                    onClick={() => handleToggleVFX('enableBloomGlow')}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10 hover:border-white/20 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-purple-400" />
                        <span>Atmospheric Bloom & Vignette</span>
                      </span>
                      <p className="text-[11px] text-slate-400">Gradasi pendaran lembut dan vignetting pencegah mabuk VR</p>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        vfxSettings.enableBloomGlow ? 'bg-cyan-500 justify-end' : 'bg-slate-800 justify-start'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-slate-950 shadow-md" />
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-8 py-3.5 border-t border-white/10 bg-slate-950/90 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {language === 'id'
                ? 'Pengaturan visual diterapkan langsung secara real-time pada engine 3D.'
                : 'Visual direction settings applied in real-time to the 3D engine.'}
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 font-bold transition-all shadow-md shadow-cyan-500/20 cursor-pointer"
          >
            {language === 'id' ? 'Terapkan & Tutup' : 'Apply & Close'}
          </button>
        </div>

      </div>
    </div>
  );
};
