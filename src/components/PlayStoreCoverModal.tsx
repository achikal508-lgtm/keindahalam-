import React, { useState } from 'react';
import { X, Download, Copy, Check, ExternalLink, Image as ImageIcon, Smartphone, Info, Layers, Tag, Eye } from 'lucide-react';
import { Language } from '../types/tour';
import playstoreCoverBanner from '../assets/images/playstore_cover_banner_1793851842043.jpg';
import playstoreAppIcon from '../assets/images/playstore_app_icon_1793851841785.jpg';

interface PlayStoreCoverModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
}

export const PlayStoreCoverModal: React.FC<PlayStoreCoverModalProps> = ({
  isOpen,
  language,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'cover' | 'icon' | 'mockup' | 'metadata'>('cover');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const appMetadata = {
    title: 'Raja Ampat 360°: VR Bahari',
    shortDescription: language === 'id'
      ? 'Jelajahi keindahan karst Pianemo & surga terumbu karang Raja Ampat dalam 3D VR!'
      : 'Explore pristine Pianemo karst peaks & underwater coral wonderland in 3D VR!',
    fullDescription: language === 'id'
      ? `🌊 Selamat datang di "Raja Ampat 360°: VR Bahari" — Petualangan Virtual Reality dan Penjelajahan Samudera 3D Terbaik di Jantung Segitiga Terumbu Karang Dunia!

Nikmati sensasi menjelajahi surga bahari paling spektakuler di planet bumi, Raja Ampat (Papua Barat Daya), langsung dari genggaman ponsel Android dan headset VR Anda.

🌟 FITUR UTAMA:
• Panorama Sinematik 8K 360°: Saksikan lanskap karst Pianemo yang megah, Pasir Timbul Mansuar yang magis, dan matahari terbenam keemasan Arborek.
• Mode Bebas 3D (Free-Roam): Berjalan santai menyusuri dermaga kayu, berenang di air laut pirus, hingga menyelam bebas 6-DOF ke dasar palung karang.
• Penyelaman Bersama Satwa Langka: Berenang berdampingan dengan Pari Manta Raksasa (Manta alfredi), Penyu Sisik, hiu karang sirip hitam, dan ribuan ikan tropis warna-warni.
• 13 Misi & Lencana Ekowisata: Ikuti tantangan konservasi lingkungan, bersihkan sampah plastik laut, dan dapatkan sertifikat digital "Duta Laut Raja Ampat".
• Dukungan VR Headset Mobile: Kompatibel dengan Google Cardboard dan kacamata VR ponsel pintar untuk imersi 3D 360 derajat yang nyata.
• Suara Spasial 3D Realistis: Dengarkan gemuruh deburan ombak lembut, hembusan angin kepulauan tropis, dan senandung paus di kedalaman laut.
• Cloud Sync Firebase: Simpan lencana, progres petualangan, dan foto bawah air Anda secara aman di Cloud Firestore.

🛡️ KOMITMEN KONSERVASI & PRIVASI:
Game ini didedikasikan untuk meningkatkan kesadaran dunia akan pentingnya menjaga keanekaragaman hayati laut Indonesia. Bebas dari pelacak telemetri agresif dan aman untuk semua umur.`
      : `🌊 Welcome to "Raja Ampat 360°: Oceanic VR" — The Ultimate 3D Virtual Reality Marine Adventure in the Heart of the Global Coral Triangle!

Immerse yourself into the world's most biodiverse marine sanctuary, Raja Ampat (Southwest Papua, Indonesia), directly from your Android phone and VR headset.

🌟 KEY FEATURES:
• Cinematic 8K 360° Panoramas: Stand atop the iconic karst pinnacles of Pianemo, stroll across Mansuar Sandbank, and gaze at golden Arborek sunsets.
• 3D Free-Roam Exploration: Walk on sandy shores and wooden jetties, swim across crystal turquoise lagoons, and dive 6-DOF into vibrant coral gardens.
• Dive with Oceanic Giants: Encounter majestic Giant Oceanic Manta Rays (Manta alfredi), Hawksbill Sea Turtles, blacktip reef sharks, and exotic tropical schools.
• 13 Conservation Quests & Eco-Badges: Collect marine conservation badges, restore virtual coral reefs, and earn your "Guardian of the Sea" certificate.
• Mobile VR Headset Compatible: Full VR toggle for Google Cardboard and mobile VR headsets with intuitive gyro-headtracking.
• Immersive 3D Spatial Audio: Relax to authentic recorded ocean waves, island breezes, and soothing underwater soundscapes.
• Firebase Cloud Sync: Safely store your unlocked achievements, photos, and explorer rank across devices.

🛡️ ECO-TOURISM & ZERO-TRACKING PLEDGE:
Created to inspire global appreciation for coral reef conservation. Ad-free, no telemetry trackers, and safe for all ages.`,
    category: 'Petualangan / Simulasi / Perjalanan & Lokal',
    targetAudience: 'Semua Umur (PEGI 3 / Everyone)'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-cyan-500/30 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden text-white">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b border-white/10 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 p-0.5 shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center text-cyan-300">
                <Smartphone className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  {language === 'id' ? 'Cover & Aset Google Play Store' : 'Google Play Store Cover & Media Kit'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                  Play Store Ready
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {language === 'id'
                  ? 'Cover banner (1024x500), ikon aplikasi (512x512), dan metadata siap upload'
                  : 'Feature graphic (1024x500), app icon (512x512), and listing metadata'}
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

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 sm:px-8 pt-3 pb-2 border-b border-white/5 bg-slate-950/40 overflow-x-auto text-xs font-medium scrollbar-none">
          <button
            onClick={() => setActiveTab('cover')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'cover'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '1. Cover Banner (1024x500)' : '1. Feature Graphic'}</span>
          </button>

          <button
            onClick={() => setActiveTab('icon')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'icon'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '2. Ikon Game (512x512)' : '2. App Icon'}</span>
          </button>

          <button
            onClick={() => setActiveTab('mockup')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'mockup'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '3. Mockup Play Store' : '3. Store Preview'}</span>
          </button>

          <button
            onClick={() => setActiveTab('metadata')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'metadata'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>{language === 'id' ? '4. Metadata & ASO' : '4. Store Listing'}</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
          
          {/* TAB 1: COVER BANNER (FEATURE GRAPHIC) */}
          {activeTab === 'cover' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950/60 p-4 rounded-2xl border border-white/5">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Feature Graphic / Cover Banner Utama Play Store</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400/40 text-cyan-300">
                      1024 × 500 px (16:9)
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === 'id'
                      ? 'Tampilan panoramik split-level karst Pianemo, pari manta raksasa, terumbu karang tropis, dan penyelam 3D futuristik.'
                      : 'Split-level panoramic view of Pianemo karst pinnacles, giant manta ray, vibrant coral reefs, and futuristic 3D diver.'}
                  </p>
                </div>
                
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <a
                    href={playstoreCoverBanner}
                    download="raja_ampat_playstore_feature_graphic_1024x500.jpg"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 text-xs font-bold transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{language === 'id' ? 'Unduh Cover (1024×500)' : 'Download Cover'}</span>
                  </a>
                  <a
                    href={playstoreCoverBanner}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
                    title="Buka Ukuran Asli"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Banner Visual Preview Frame */}
              <div className="relative group rounded-2xl overflow-hidden border-2 border-cyan-500/30 shadow-2xl bg-slate-950 aspect-[16/9] sm:aspect-[1024/500]">
                <img
                  src={playstoreCoverBanner}
                  alt="Play Store Feature Graphic Banner"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.01]"
                />
                
                {/* Floating Dimension Tag */}
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 text-[11px] font-mono text-cyan-300 font-semibold shadow-lg">
                  1024 × 500 px · High-Res 8K
                </div>
              </div>

              {/* Play Store Console Requirements Guide */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/50 border border-white/5 space-y-1">
                  <span className="font-semibold text-cyan-300 block">📐 Resolusi Wajib</span>
                  <p className="text-[11px] text-slate-400">1024 piksel lebar × 500 piksel tinggi. Format JPEG atau PNG 24-bit tanpa transparansi.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/50 border border-white/5 space-y-1">
                  <span className="font-semibold text-emerald-300 block">🎯 Penempatan Play Store</span>
                  <p className="text-[11px] text-slate-400">Muncul di header halaman game, rekomendasi Google Play, dan hasil pencarian promo Android.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/50 border border-white/5 space-y-1">
                  <span className="font-semibold text-purple-300 block">💡 Daya Tarik Konversi (ASO)</span>
                  <p className="text-[11px] text-slate-400">Desain split-level atas/bawah air langsung mengomunikasikan genre petualangan alam & VR.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: APP ICON (512x512) */}
          {activeTab === 'icon' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950/60 p-4 rounded-2xl border border-white/5">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Ikon Aplikasi (App Icon) Google Play Store</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400/40 text-cyan-300">
                      512 × 512 px (1:1)
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === 'id'
                      ? 'Ikon 3D squircle modern beraksen pari manta bioluminescent, cincin kompas VR 360°, dan gelombang toska.'
                      : 'Modern 3D squircle badge featuring bioluminescent manta ray, 360° VR holographic compass, and turquoise waves.'}
                  </p>
                </div>
                
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <a
                    href={playstoreAppIcon}
                    download="raja_ampat_playstore_app_icon_512x512.jpg"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 text-xs font-bold transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{language === 'id' ? 'Unduh Ikon (512×512)' : 'Download Icon'}</span>
                  </a>
                  <a
                    href={playstoreAppIcon}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
                    title="Buka Ukuran Asli"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Icon Visual Showcase in Various Scales */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center bg-slate-950/50 p-6 rounded-2xl border border-white/5">
                {/* Large 512x512 preview */}
                <div className="flex flex-col items-center gap-3">
                  <div className="w-48 h-48 rounded-3xl overflow-hidden border-2 border-cyan-400/40 shadow-2xl shadow-cyan-500/20 bg-slate-900 group">
                    <img
                      src={playstoreAppIcon}
                      alt="Play Store App Icon Large"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <span className="text-xs font-mono text-cyan-300">512 × 512 px (Store Master)</span>
                </div>

                {/* Android Homescreen Simulation */}
                <div className="flex flex-col items-center gap-3">
                  <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 flex flex-col items-center gap-2 shadow-lg">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg border border-cyan-400/30">
                      <img src={playstoreAppIcon} alt="Homescreen App Icon" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-200">Raja Ampat 360</span>
                  </div>
                  <span className="text-xs font-mono text-slate-400">Simulasi Launcher Ponsel</span>
                </div>

                {/* Play Store Search Grid Simulation */}
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3">
                  <span className="text-xs font-bold text-white block">Standar Google Play:</span>
                  <ul className="text-xs text-slate-300 space-y-2">
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>Format 32-bit PNG / JPEG beresolusi tinggi</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>Sudut melengkung dinamis diterapkan otomatis oleh Android</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>Kontras tinggi, mudah dikenali di dark mode & light mode</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PLAY STORE STOREFRONT MOCKUP */}
          {activeTab === 'mockup' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-3 bg-cyan-950/40 border border-cyan-400/20 rounded-xl text-xs text-cyan-200 flex items-center gap-2">
                <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Berikut adalah simulasi visual tampilan game Anda ketika diunggah dan ditayangkan di Google Play Store Android:</span>
              </div>

              {/* Realistic Android Play Store Page Card */}
              <div className="rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl max-w-2xl mx-auto">
                {/* Header Feature Graphic */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                  <img
                    src={playstoreCoverBanner}
                    alt="Play Store Header Banner"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30" />
                </div>

                {/* App Listing Details */}
                <div className="p-5 sm:p-6 space-y-5 -mt-6 relative z-10">
                  <div className="flex items-start gap-4">
                    {/* App Icon */}
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 shrink-0 bg-slate-900">
                      <img src={playstoreAppIcon} alt="App Icon" className="w-full h-full object-cover" />
                    </div>

                    <div className="flex-1 space-y-1">
                      <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                        Raja Ampat 360°: VR Bahari
                      </h3>
                      <p className="text-xs font-medium text-emerald-400">
                        Nusantara VR Studio · Petualangan & Edukasi
                      </p>
                      <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-300 font-mono">
                        <span className="flex items-center gap-1 text-amber-400 font-bold">
                          ★ 4.9 <span className="text-slate-500 font-normal">(12 rb ulasan)</span>
                        </span>
                        <span>·</span>
                        <span>100 rb+ Download</span>
                        <span>·</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px]">3+</span>
                      </div>
                    </div>
                  </div>

                  {/* Play Store CTA Install Button */}
                  <div className="flex items-center gap-3">
                    <button className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/25 text-center cursor-default">
                      Pasang / Install
                    </button>
                    <button className="px-4 py-3 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/15 transition-colors cursor-default">
                      Bagikan
                    </button>
                  </div>

                  {/* Quick Features Row */}
                  <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/10 text-center text-xs">
                    <div>
                      <div className="font-bold text-white">4.9 ★</div>
                      <div className="text-[10px] text-slate-400">Rating Pengguna</div>
                    </div>
                    <div>
                      <div className="font-bold text-cyan-400">8K 360°</div>
                      <div className="text-[10px] text-slate-400">VR Ultra HD</div>
                    </div>
                    <div>
                      <div className="font-bold text-emerald-400">Semua Umur</div>
                      <div className="text-[10px] text-slate-400">Ekowisata Edukatif</div>
                    </div>
                  </div>

                  {/* Short Description */}
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {appMetadata.shortDescription}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: METADATA & ASO (APP STORE OPTIMIZATION) */}
          {activeTab === 'metadata' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-3.5 bg-slate-950/60 border border-white/5 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider text-cyan-300">
                    Metadata Siap Salin untuk Google Play Console
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Optimasi kata kunci (ASO) untuk meningkatkan peringkat penelusuran di Play Store Indonesia & Internasional.
                  </p>
                </div>
              </div>

              {/* Field 1: App Title */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Judul Aplikasi (Maks. 30 Karakter)</span>
                  <button
                    onClick={() => copyToClipboard(appMetadata.title, 'title')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    {copiedField === 'title' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'title' ? 'Tersalin!' : 'Salin Judul'}</span>
                  </button>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 font-mono text-xs text-cyan-300 border border-cyan-400/20">
                  {appMetadata.title}
                </div>
              </div>

              {/* Field 2: Short Description */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Deskripsi Singkat / Short Description (Maks. 80 Karakter)</span>
                  <button
                    onClick={() => copyToClipboard(appMetadata.shortDescription, 'shortDesc')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    {copiedField === 'shortDesc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'shortDesc' ? 'Tersalin!' : 'Salin Ringkasan'}</span>
                  </button>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 font-sans text-xs text-slate-200 border border-white/10">
                  {appMetadata.shortDescription}
                </div>
              </div>

              {/* Field 3: Full Description */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Deskripsi Lengkap (Play Store Store Listing)</span>
                  <button
                    onClick={() => copyToClipboard(appMetadata.fullDescription, 'fullDesc')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer shadow-sm"
                  >
                    {copiedField === 'fullDesc' ? <Check className="w-3.5 h-3.5 text-slate-950" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'fullDesc' ? 'Tersalin Lengkap!' : 'Salin Deskripsi Lengkap'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 font-sans text-xs text-slate-300 border border-white/10 whitespace-pre-wrap max-h-52 overflow-y-auto leading-relaxed">
                  {appMetadata.fullDescription}
                </pre>
              </div>

              {/* Field 4: Category & Tags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                  <span className="text-xs font-bold text-slate-400">Kategori Play Store:</span>
                  <p className="text-xs font-semibold text-emerald-300">{appMetadata.category}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                  <span className="text-xs font-bold text-slate-400">Target Rating Konten:</span>
                  <p className="text-xs font-semibold text-cyan-300">{appMetadata.targetAudience}</p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-8 py-3.5 border-t border-white/10 bg-slate-950/90 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Format telah disesuaikan dengan pedoman resmi Google Play Console Developer 2026.</span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors cursor-pointer"
          >
            {language === 'id' ? 'Tutup Media Kit' : 'Close Media Kit'}
          </button>
        </div>

      </div>
    </div>
  );
};
