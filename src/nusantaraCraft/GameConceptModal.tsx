import React, { useState, useEffect } from 'react';
import { X, Layers, Compass, Target, Code2, Image as ImageIcon, Download, Camera } from 'lucide-react';
import voxelSceneArtwork from '../assets/images/nusantara_craft_voxel_scene_1794882303463.jpg';
import ue5PovArtwork from '../assets/images/nusantara_pov_real_fruit_1796008009524.jpg';
import ue5ConceptArtwork from '../assets/images/nusantara_concept_real_fruit_1796008008755.jpg';
import cocosPalmArtwork from '../assets/images/cocos_nucifera_palm_1794885082828.jpg';
import palmBarkPbrArtwork from '../assets/images/palm_bark_pbr_set_1794885225473.jpg';
import palmBeachClusterArtwork from '../assets/images/palm_beach_cluster_1794885226072.jpg';

interface GameConceptModalProps {
  isOpen: boolean;
  initialTab?: 'ue5_pov' | 'poster' | 'konsep' | 'bioma' | 'misi' | 'kode';
  onClose: () => void;
}

export const GameConceptModal: React.FC<GameConceptModalProps> = ({
  isOpen,
  initialTab = 'ue5_pov',
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'ue5_pov' | 'poster' | 'konsep' | 'bioma' | 'misi' | 'kode'>(initialTab);
  const [ue5Variant, setUe5Variant] = useState<'concept' | 'gameplay' | 'palm' | 'pbr_palm' | 'beach_cluster'>('concept');
  const [imgError, setImgError] = useState(false);
  const [ue5ImgError, setUe5ImgError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
      <div className="max-w-4xl w-full max-h-[88vh] flex flex-col rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">
          <div>
            <h2 className="text-lg font-bold text-amber-300">Nusantara Craft — Galeri Visual, Konsep & Kode Dasar</h2>
            <p className="text-xs text-slate-400">
              Screenshot POV Unreal Engine 5 (8K Ray-Tracing), poster voxel 16:9 & arsitektur engine Three.js
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 py-2.5 border-b border-slate-800 bg-slate-950/40 overflow-x-auto">
          {(
            [
              { id: 'ue5_pov', label: 'POV Unreal Engine 5', icon: Camera },
              { id: 'poster', label: 'Poster Voxel 16:9', icon: ImageIcon },
              { id: 'konsep', label: '1. Mekanika & Visual', icon: Layers },
              { id: 'bioma', label: '2. Empat Bioma', icon: Compass },
              { id: 'misi', label: '3. Misi & Garuda', icon: Target },
              { id: 'kode', label: '4. Kode Dasar', icon: Code2 }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm leading-relaxed text-slate-300">
          {activeTab === 'ue5_pov' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setUe5Variant('concept');
                    setUe5ImgError(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    ue5Variant === 'concept'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Concept Art UE5
                </button>
                <button
                  onClick={() => {
                    setUe5Variant('gameplay');
                    setUe5ImgError(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    ue5Variant === 'gameplay'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Screenshot POV UE5
                </button>
                <button
                  onClick={() => {
                    setUe5Variant('palm');
                    setUe5ImgError(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    ue5Variant === 'palm'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Cocos Nucifera 8K
                </button>
                <button
                  onClick={() => {
                    setUe5Variant('pbr_palm');
                    setUe5ImgError(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    ue5Variant === 'pbr_palm'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Set PBR Batang Palem
                </button>
                <button
                  onClick={() => {
                    setUe5Variant('beach_cluster');
                    setUe5ImgError(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    ue5Variant === 'beach_cluster'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Kelapa Pantai Octane 8K
                </button>
              </div>

              <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950 aspect-video">
                {!ue5ImgError ? (
                  <img
                    src={
                      ue5Variant === 'concept'
                        ? ue5ConceptArtwork
                        : ue5Variant === 'palm'
                          ? cocosPalmArtwork
                          : ue5Variant === 'pbr_palm'
                            ? palmBarkPbrArtwork
                            : ue5Variant === 'beach_cluster'
                              ? palmBeachClusterArtwork
                              : ue5PovArtwork
                    }
                    alt={
                      ue5Variant === 'concept'
                        ? 'Concept art POV Unreal Engine 5 open-world Nusantara adventure with glowing Javanese Kris, fruit basket, Candi Bentar, Tegallalang terraces, Raja Ampat karsts and smoking Mount Bromo'
                        : ue5Variant === 'palm'
                          ? '8K Unreal Engine 5 render of Cocos Nucifera coconut palm tree with rough ringed bark, wind-swept fronds, coconut clusters and golden hour volumetric rays'
                          : ue5Variant === 'pbr_palm'
                            ? 'Seamless 2x2 PBR texture sheet for Cocos nucifera palm trunk featuring Albedo, Tangent Normal, Roughness, and Ambient Occlusion maps'
                            : ue5Variant === 'beach_cluster'
                              ? 'Photorealistic 8K Octane render cluster of Indonesian coconut palm trees on sandy beach beside turquoise ocean with fallen dried fronds and coconuts'
                              : 'First-person POV Unreal Engine 5 screenshot of Indonesian adventure game with Kris dagger, woven fruit basket, Candi Bentar, Tegallalang terraces, Raja Ampat karsts and Mount Bromo'
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setUe5ImgError(true)}
                    className={`w-full h-full ${ue5Variant === 'pbr_palm' ? 'object-contain bg-slate-950' : 'object-cover'}`}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-950 via-slate-900 to-cyan-950 p-6 text-center">
                    <Camera className="w-10 h-10 text-amber-300 mb-2" />
                    <p className="text-sm font-semibold text-white">Nusantara Adventure UE5 Showcase</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400 max-w-xl">
                  {ue5Variant === 'concept'
                    ? 'Concept Art POV Unreal Engine 5 (8K Ray-Tracing): tangan kiri memegang Keris Jawa mistis bercahaya biru, tangan kanan membawa keranjang rotan penuh buah tropis, jalan batu menuju Candi Bentar ukiran Bali, terasering Tegallalang di kiri, laut pirus Raja Ampat + perahu Jukung di kanan, serta Gunung Bromo berasap di atas lautan awan.'
                    : ue5Variant === 'palm'
                      ? 'Studi Aset Hero UE5 Pohon Kelapa (Cocos Nucifera): batang cincin berserat kasar (PBR rough bark), helai pelepah menyirip tertiup angin dengan bayangan lembut, gugus buah kelapa alami di bawah tajuk, serta sinar volumetrik Golden Hour.'
                      : ue5Variant === 'pbr_palm'
                        ? 'Seamless PBR Texture Set Batang Pohon Palem: 4 peta lengkap (Albedo warna cokelat organik lapuk, Tangent Normal untuk celah serat & cincin dalam, Roughness anti-plastik, dan Ambient Occlusion untuk bayangan celah).'
                        : ue5Variant === 'beach_cluster'
                          ? 'Octane Render 8K Kluster Kelapa Pantai Indonesia: jajaran pohon kelapa berbatang ramping bertekstur di tepi pasir putih & laut pirus jernih, lengkap dengan guguran pelepah kering dan kelapa jatuh di atas pasir.'
                          : 'Perspektif orang pertama (POV) Unreal Engine 5 saat golden hour: tangan kiri menggenggam Keris Jawa bercahaya mistis biru-putih, tangan kanan membawa keranjang rotan berisi buah tropis, menghadap jalan batu menuju Candi Bentar Bali, terasering Tegallalang di kiri, laut pirus & perahu Jukung Raja Ampat di kanan, serta Gunung Bromo di atas lautan awan dengan UI Quest Nusantara.'}
                </p>
                <a
                  href={
                    ue5Variant === 'concept'
                      ? ue5ConceptArtwork
                      : ue5Variant === 'palm'
                        ? cocosPalmArtwork
                        : ue5Variant === 'pbr_palm'
                          ? palmBarkPbrArtwork
                          : ue5Variant === 'beach_cluster'
                            ? palmBeachClusterArtwork
                            : ue5PovArtwork
                  }
                  download={
                    ue5Variant === 'concept'
                      ? 'nusantara-concept-art-ue5-pov.jpg'
                      : ue5Variant === 'palm'
                        ? 'cocos-nucifera-palm-ue5-8k.jpg'
                        : ue5Variant === 'pbr_palm'
                          ? 'palm-bark-pbr-texture-set.jpg'
                          : ue5Variant === 'beach_cluster'
                            ? 'indonesian-coconut-palms-beach-octane-8k.jpg'
                            : 'nusantara-adventure-ue5-pov.jpg'
                  }
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Gambar</span>
                </a>
              </div>
            </div>
          )}

          {activeTab === 'poster' && (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950 aspect-video">
                {!imgError ? (
                  <img
                    src={voxelSceneArtwork}
                    alt="Nusantara Craft 3D Voxel Art Scene: Candi Bentar, Bali Terraces, Raja Ampat Karst & Mount Bromo Sunrise"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-950 via-slate-900 to-cyan-950 p-6 text-center">
                    <ImageIcon className="w-10 h-10 text-amber-300 mb-2" />
                    <p className="text-sm font-semibold text-white">Nusantara Craft Voxel Key Art</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400 max-w-xl">
                  Adegan utama Nusantara Craft: Gerbang Candi Bentar Bali di tengah, terasering hijau dan aliran irigasi di kiri, perairan pirus Raja Ampat dengan pulau karst & perahu kayu di kanan, serta Gunung Bromo berasap di bawah langit matahari terbit.
                </p>
                <a
                  href={voxelSceneArtwork}
                  download="nusantara-craft-voxel-scene.jpg"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Gambar (16:9)</span>
                </a>
              </div>
            </div>
          )}

          {activeTab === 'konsep' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white">Estetika Voxel Nusantara & Mekanika Inti</h3>
              <p>
                <strong>Nusantara Craft</strong> memadukan estetika blok 3D bergaya Minecraft yang cerah dan tajam dengan kekayaan lanskap serta arsitektur tradisional Indonesia.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <h4 className="font-semibold text-amber-300">Pencahayaan & Shader Air Jernih</h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs">
                    <li>Tekstur piksel 16×16 prosedural (<code className="text-cyan-300">NearestFilter</code>, ruang warna sRGB) untuk rumput terasering, pasir Bromo, kayu ulin, bambu anyam, dan batu candi.</li>
                    <li>Shader GLSL air tropis dengan refleksi Fresnel langit, riak sinus animasi, pola kaustik dasar laut, dan kilau sinar matahari pagi.</li>
                    <li>Pencahayaan 3-titik: <code className="text-cyan-300">DirectionalLight</code> sinar pagi hangat + <code className="text-cyan-300">HemisphereLight</code> + kabut atmosfer adaptif tiap bioma.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <h4 className="font-semibold text-emerald-300">Kontrol & Pembangunan Tradisional</h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs">
                    <li><strong>Lokomosi AABB Voxel</strong>: Berjalan (WASD), lari cepat (Shift), melompat (Space), melangkah otomatis 1 blok, dan berenang/menyelam 6-arah di air.</li>
                    <li><strong>Menambang & Memasang</strong>: Raycasting instan langsung ke <code className="text-cyan-300">InstancedMesh</code> untuk menambang blok atau menyusun struktur baru.</li>
                    <li><strong>Blueprint Budaya</strong>: Sekali klik untuk mendirikan <em>Jembatan Bambu</em>, <em>Rumah Adat Panggung</em>, <em>Api Unggun</em>, hingga <em>Perahu Klotok</em>.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bioma' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <h4 className="font-bold text-orange-300">1. Gunung Bromo (Barat Laut)</h4>
                <p className="text-xs text-slate-400">Lautan Pasir Vulkanik & Kawah Aktif</p>
                <p className="text-xs">
                  Badai pasir periodik menurunkan jarak pandang dan suhu malam turun drastis hingga -14°C. Pemain harus mengumpulkan kayu ulin dari lereng untuk menyalakan <strong>Api Unggun</strong> atau mendirikan <strong>Rumah Adat</strong> demi meraih Kristal Api.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <h4 className="font-bold text-cyan-300">2. Kepulauan Raja Ampat (Timur Laut)</h4>
                <p className="text-xs text-slate-400">Lautan Pirus & Pulau Karst Zamrud</p>
                <p className="text-xs">
                  Arus laut mendorong perenang ke arah timur sementara oksigen berkurang saat menyelam. Pemain harus mengumpulkan 3 <strong>Mutiara Kuno</strong> di antara terumbu karang sambil menghindari patroli <strong>Hiu & Ubur-ubur Voxel</strong> untuk merebut Kristal Samudera.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <h4 className="font-bold text-emerald-300">3. Sawah Terasering Bali (Barat Daya)</h4>
                <p className="text-xs text-slate-400">Lembah Subak & Gerbang Candi Bentar</p>
                <p className="text-xs">
                  Teka-teki lingkungan dua tahap: tambang sumbatan lumpur pada saluran irigasi <strong>Subak</strong> agar air mengalir, lalu susun blok <strong>Batu Candi</strong> ke atas dua altar untuk membuka segel energi <strong>Candi Bentar</strong> menuju Kristal Harmoni.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <h4 className="font-bold text-lime-300">4. Hutan Tropis Kalimantan (Tenggara)</h4>
                <p className="text-xs text-slate-400">Rimba Pohon Raksasa & Sungai Lebat</p>
                <p className="text-xs">
                  Kabut rimba tebal dan sungai lebar memisahkan pulau suci. Tebang kayu ulin untuk merakit <strong>Perahu Klotok</strong> agar dapat melaju cepat di atas sungai serta waspadai hewan buas hutan yang jauh lebih agresif di malam hari.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'misi' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white">Sistem Misi & Pembukaan Monumen Garuda</h3>
              <p>
                Setiap bioma menyimpan satu <strong>Kristal Nusantara</strong>. Saat pemain kembali ke Alun-Alun Pusat Peta dan mendekati <strong>Monumen Garuda Nusantara</strong>, kristal otomatis terpasang pada 4 pilar altar yang bersinar.
              </p>
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs">
                <p><strong>Indikator Survival di Layar (HUD):</strong></p>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>Bar Kesehatan (HP)</strong>: Berkurang jika kehabisan napas, membeku di malam Bromo, atau diserang satwa bahari/rimba; pulih otomatis saat kenyang & hangat.</li>
                  <li><strong>Bar Lapar & Stamina</strong>: Stamina berkurang saat berlari cepat dan pulih saat diam; menyantap Bekal Nusantara memulihkan Lapar & HP.</li>
                  <li><strong>Indikator Suhu (°C) & Oksigen (O₂)</strong>: Aktif menyesuaikan lingkungan ekstrem (kaldera malam & penyelaman bawah laut).</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'kode' && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-white">Struktur Modul Kode Dasar (TypeScript + Three.js)</h3>
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-200 overflow-x-auto leading-relaxed">
{`src/nusantaraCraft/
├── types.ts                // Definisi 20 BlockType, SurvivalStats, CraftRecipe & Misi
├── voxelTextures.ts        // CanvasTexture 16x16 sRGB + GLSL Tropical Water Shader
├── worldGenerator.ts       // Generator 4 bioma terhubung + Blueprint Rumah Adat/Jembatan
├── voxelModels.ts          // Model komposit Garuda, Kristal, Api Unggun, Klotok, Satwa
├── NusantaraCraftCanvas.tsx// Engine Three.js: InstancedMesh, Raycasting, Fisika AABB, AI
├── NusantaraCraftHUD.tsx   // Indikator HP/Lapar/Suhu/O2, Misi Bioma & Hotbar Kerajinan
└── GameConceptModal.tsx    // Dokumentasi konsep & cetak biru arsitektur kode dasar`}
              </pre>
              <p className="text-xs text-slate-400">
                Engine ini menggunakan <code className="text-amber-300">THREE.InstancedMesh</code> per jenis blok dengan <em>occlusion culling</em> 6-sisi sehingga belasan ribu blok voxel berjalan ringan di browser maupun perangkat dengan akselerasi perangkat lunak.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
