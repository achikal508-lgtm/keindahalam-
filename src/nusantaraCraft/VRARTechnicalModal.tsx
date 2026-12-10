import React, { useState } from 'react';
import { X, Cpu, Sun, Ruler, Layers, Volume2, Hand, Copy, Check, Globe, CloudFog, Sliders, Sparkles } from 'lucide-react';

interface VRARTechnicalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TechTab =
  | 'vr_render'
  | 'gi_shader'
  | 'ar_scale'
  | 'pbr_tex'
  | 'spatial_audio'
  | 'physics'
  | 'ue5_world'
  | 'ue5_atmo'
  | 'ue5_pbr'
  | 'ue5_post';

const CODE_SNIPPETS: Record<TechTab, { title: string; subtitle: string; code: string; notes: string[] }> = {
  vr_render: {
    title: '1. Optimasi Rendering VR: Stereoscopic Instanced, Eye-Buffer & Foveated Rendering',
    subtitle: 'Menjaga 90–120 FPS stabil di Meta Quest 3 & Apple Vision Pro tanpa motion sickness',
    notes: [
      'Gunakan Single-Pass Stereoscopic Instanced Rendering (gl_ViewID_OVR / Unity Multi-View) agar vertex shader hanya diproses 1x untuk kedua mata (pangkas CPU draw call hingga 48%).',
      'Atur Eye-Buffer Scale (XRWebGLLayer framebufferScaleFactor = 1.25–1.35) dikombinasikan dengan MSAA 4x untuk menghilangkan shimmering pada tepi daun dan karang Raja Ampat.',
      'Aktifkan Fixed Foveated Rendering (FFR High/Level 3 pada Quest) atau Dynamic Eye-Tracked Foveated Rendering pada Apple Vision Pro agar resolusi tepi perifer diturunkan halus tanpa terlihat mata.'
    ],
    code: `// WebXR + Three.js: Konfigurasi Eye-Buffer & Fixed Foveated Rendering
async function initOptimalVRSession(renderer: THREE.WebGLRenderer, gl: WebGL2RenderingContext) {
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');

  // 1. Naikkan ketajaman Eye-Buffer (1.25x Supersampling pada pusat pandangan)
  renderer.xr.setFramebufferScaleFactor(1.25);

  // 2. Aktifkan Fixed Foveated Rendering (0.0 = Off, 1.0 = High Foveation di tepi)
  renderer.xr.setFoveation(0.85);

  const session = await navigator.xr!.requestSession('immersive-vr', {
    requiredFeatures: ['local-floor'],
    optionalFeatures: ['hand-tracking', 'high-refresh-rate']
  });

  // 3. Kunci Refresh Rate 90Hz/120Hz untuk mencegah motion sickness
  if (session.supportedFrameRates?.includes(90)) {
    await session.updateTargetFrameRate(90);
  }
  await renderer.xr.setSession(session);
}

// Unity URP/HDRP C# — Single-Pass Instanced & Dynamic Foveation:
// XRSettings.stereoRenderingMode = XRSettings.StereoRenderingMode.SinglePassInstanced;
// XRSettings.eyeTextureResolutionScale = 1.3f;
// OVRManager.fixedFoveatedRenderingLevel = OVRManager.FixedFoveatedRenderingLevel.HighTop;`
  },
  gi_shader: {
    title: '2. Pencahayaan Real-Time GI & Shader Tropis (Subsurface Foliage + Air Laut)',
    subtitle: 'Sinar matahari menembus daun hutan Kalimantan & refleksi Fresnel laut Raja Ampat',
    notes: [
      'Subsurface Scattering (SSS) tipis pada shader daun memancarkan warna hijau zamrud hangat ketika cahaya matahari berada di belakang kanopi (Backlit Translucency).',
      'Untuk VR standalone (Quest), gunakan Light Probe Volumes + Baked Indirect GI + Fake Specular Caustics; untuk PCVR/Vision Pro gunakan Unreal Engine 5 Lumen / Unity HDRP SSGI.',
      'Shader air jernih memadukan kedalaman Beer-Lambert (absorpsi toska menuju biru tua) dan refleksi Fresnel Schlick.'
    ],
    code: `// GLSL Extension pada MeshStandardMaterial (Subsurface Scattering Daun Tropis)
leafMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.uSunDir = { value: new THREE.Vector3(0.6, 0.75, 0.35).normalize() };
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <dithering_fragment>',
    \`
    // Translucency sinar matahari menembus daun tropis Kalimantan
    vec3 viewDir = normalize(vViewPosition);
    float backScatter = pow(clamp(dot(viewDir, -uSunDir), 0.0, 1.0), 3.0);
    vec3 sssTint = vec3(0.28, 0.72, 0.18) * backScatter * 0.65;
    gl_FragColor.rgb += sssTint;
    #include <dithering_fragment>
    \`
  );
};

// Unreal Engine 5 Console Variables untuk VR Lumen tajam tanpa ghosting:
// r.Lumen.Reflections.Allow 1
// r.Lumen.ScreenProbeGather.Temporal.MaxFramesAccumulated 8 // kurangi lag/smear di VR`
  },
  ar_scale: {
    title: '3. Skala Spasial AR 1:1 & Stabilisasi Anchor Anti-Jitter',
    subtitle: 'Memastikan Monumen Garuda & lanskap Nusantara menyatu 1:1 meter dengan ruangan nyata',
    notes: [
      'Tetapkan standar sistem metrik mutlak: 1.0 unit dunia 3D = 1.0 meter dunia nyata (Monumen Garuda tinggi 2.4m di ruangan, manusia 1.7m).',
      'Jangan langsung menempelkan matriks XRHitTestResult ke objek setiap frame — lewati dulu dengan Exponential Low-Pass Filter (anti-jitter) saat melacak lantai/meja.',
      'Gunakan XRAnchor persisten agar tracking tidak bergeser saat pengguna berjalan mengelilingi objek AR.'
    ],
    code: `// WebXR AR 1:1 Metric Anchoring + Anti-Jitter Smoothing Filter
const smoothedPos = new THREE.Vector3();
const smoothedQuat = new THREE.Quaternion();
const SMOOTH_LAMBDA = 14.0; // Redam getaran kamera AR tanpa rasa lambat

function updateARMonumentAnchor(
  hitPose: XRPose,
  monumentGroup: THREE.Group,
  deltaSec: number
) {
  const { position, orientation } = hitPose.transform;
  const targetPos = new THREE.Vector3(position.x, position.y, position.z);
  const targetQuat = new THREE.Quaternion(orientation.x, orientation.y, orientation.z, orientation.w);

  // Skala 1:1 Meter Dunia Nyata (1 unit Three.js = 1 meter fisik)
  monumentGroup.scale.set(1.0, 1.0, 1.0);

  // Filter eksponensial bebas-jitter (frame-rate independent)
  const alpha = 1.0 - Math.exp(-SMOOTH_LAMBDA * deltaSec);
  smoothedPos.lerp(targetPos, alpha);
  smoothedQuat.slerp(targetQuat, alpha);

  monumentGroup.position.copy(smoothedPos);
  monumentGroup.quaternion.copy(smoothedQuat);
}`
  },
  pbr_tex: {
    title: '4. Tekstur PBR Resolusi Tinggi & Triplanar Projection Anti-Pecah',
    subtitle: 'Batu karst, pasir Bromo, dan urat daun tetap tajam pada jarak pandang 15 cm di VR',
    notes: [
      'Aktifkan Anisotropic Filtering maksimal (16x) dan Mipmaps untuk mencegah tekstur buram saat dilihat dari sudut miring (seperti lantai pasir atau tangga candi).',
      'Terapkan Detail Normal Map Blending (Detail Texture di-tiling 8x–12x di atas Albedo 4K) agar butiran pasir dan pori batu andesit tetap renyah saat didekati kepala VR.',
      'Gunakan Triplanar World-Space Mapping pada tebing curam Raja Ampat agar tekstur batu tidak tertarik/pecah (UV stretching).'
    ],
    code: `// Three.js / PBR Texture Crispness & Detail Micro-Normal Setup
function configureVRCrispTexture(
  tex: THREE.Texture,
  renderer: THREE.WebGLRenderer,
  isColorMap: boolean
) {
  tex.colorSpace = isColorMap ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // Wajib untuk ketajaman sudut miring di headset VR
  tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
}

// Triplanar UV Sampling (GLSL Fragment) untuk Tebing Karst Anti-Stretch:
// vec3 blend = abs(vWorldNormal); blend /= (blend.x + blend.y + blend.z);
// vec4 xProj = texture2D(uRockTex, vWorldPos.zy * 0.25);
// vec4 yProj = texture2D(uRockTex, vWorldPos.xz * 0.25);
// vec4 zProj = texture2D(uRockTex, vWorldPos.xy * 0.25);
// vec4 crispRock = xProj * blend.x + yProj * blend.y + zProj * blend.z;`
  },
  spatial_audio: {
    title: '5. Audio Spasial 3D (HRTF) Sesuai Rotasi Kepala VR',
    subtitle: 'Deburan ombak Raja Ampat, angin sawah Bali & hutan Kalimantan berputar alami 360°',
    notes: [
      'Gunakan HRTF (Head-Related Transfer Function) pada Web Audio PannerNode atau Meta XR Audio SDK untuk mensimulasikan pantulan daun telinga (pinna) manusia secara akurat.',
      'Sinkronkan AudioListener (position, forward, up) dengan matriks World kamera VR di setiap frame agar saat pemain menoleh ke kanan, suara ombak berpindah mulus ke telinga kiri.',
      'Aktifkan sistem ini langsung di Nusantara Craft sekarang (sudah terintegrasi pada SoundEngine!).'
    ],
    code: `// Web Audio API HRTF 3D Spatial Emitter (Sudah Aktif di src/services/soundEngine.ts)
const panner = audioCtx.createPanner();
panner.panningModel = 'HRTF';
panner.distanceModel = 'inverse';
panner.refDistance = 8;
panner.maxDistance = 85;
panner.positionX.value = 26; // Koordinat Ombak Raja Ampat
panner.positionZ.value = -26;

// Sinkronisasi Real-Time dengan Head Tracking Kamera VR:
function syncAudioListenerToVRHead(camera: THREE.Camera) {
  const pos = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, -1);
  camera.getWorldPosition(pos);
  forward.applyQuaternion(camera.quaternion);

  audioCtx.listener.positionX.value = pos.x;
  audioCtx.listener.positionY.value = pos.y;
  audioCtx.listener.positionZ.value = pos.z;
  audioCtx.listener.forwardX.value = forward.x;
  audioCtx.listener.forwardY.value = forward.y;
  audioCtx.listener.forwardZ.value = forward.z;
}`
  },
  physics: {
    title: '6. Interaksi Fisik Imersif: Sentuh Air, Tanaman & Petik Buah Tropis',
    subtitle: 'Simulasi sentuhan taktil, haptik kontroler VR & pemetikan buah di dunia 3D',
    notes: [
      'Interaksi Sentuh Air: Ketika tangan/kontroler menyilang bidang y <= waterLevel, bangkitkan Mesh Ring Ripple yang membesar, suara percikan air, dan getaran haptik lembut (intensity 0.25).',
      'Interaksi Tanaman: Terapkan simpangan pegas teredam (damped spring) saat jari mendekati rumpun padi atau daun pisang agar daun melentur menjauhi tangan lalu kembali alami.',
      'Petik Buah Tropis: Sudah dapat diuji langsung di game Nusantara Craft dengan menekan tombol E atau tombol "Sentuh / Petik" di HUD!'
    ],
    code: `// WebXR Controller Touch Water + Haptic Pulse Feedback
function handleVRHandPhysics(
  handPos: THREE.Vector3,
  waterY: number,
  inputSource: XRInputSource
) {
  // 1. Deteksi sentuhan tangan ke permukaan air jernih
  if (Math.abs(handPos.y - waterY) < 0.08) {
    spawnWaterRippleRing(handPos.x, waterY, handPos.z);
    soundEngine.playWaterTouchSound();

    // Berikan getaran haptik lembut pada kontroler Meta Quest / VR
    const actuator = inputSource.gamepad?.hapticActuators?.[0];
    actuator?.pulse(0.28, 65); // intensitas 28%, durasi 65ms
  }
}`
  },
  ue5_world: {
    title: '1. Skala Dunia & Lanskap: World Partition, Nanite Landscape & Water Ocean',
    subtitle: 'Menangani Gunung Bromo (8–16 km²), Terasering Bali & Laut Luas Raja Ampat pada 60+ FPS tanpa lag',
    notes: [
      'Aktifkan World Partition + Enable Streaming (Grid Size: 12800 cm / 128m, Loading Range: 32000–51200 cm) agar hanya sel di sekitar kamera pemain yang dimuat ke VRAM.',
      'Aktifkan Nanite pada Landscape serta seluruh tebing Karst Raja Ampat dan ukiran Candi Bentar Bali — memangkas draw call poligon jutaan segitiga secara otomatis.',
      'Gunakan HLOD (Hierarchical LOD) Build untuk gunung jauh seperti Bromo/Semeru agar tetap terlihat di cakrawala meski cell detail tidak dimuat.',
      'Pasang Water Plugin (WaterBodyOcean + WaterBodyRiver) dengan Terrain Carving agar air laut Raja Ampat dan irigasi Subak Bali memahat kontur dasar laut secara mulus.'
    ],
    code: `// DefaultEngine.ini — Konfigurasi World Partition & Nanite Landscape AAA
[/Script/Engine.RendererSettings]
r.Nanite=1
r.Nanite.AllowTessellation=1          ; Mikro-perpindahan batu candi & tanah vulkanik
r.Lumen.HardwareRayTracing=1
r.VirtualTextures=1                   ; RVT / UDIM untuk tekstur lanskap skala pulau
r.Streaming.PoolSize=4096             ; Pool VRAM tekstur 4K–8K (4 GB)

// C++ / Blueprint Helper — Atur World Partition Data Layers per Bioma Nusantara
// Layer_Bali_Tegallalang   -> Initially Loaded (Start Zone)
// Layer_RajaAmpat_Karsts   -> Streamed via Trigger/Distance (Loading Range: 450m)
// Layer_Bromo_Caldera_HLOD -> Always Loaded HLOD Proxy untuk siluet cakrawala`
  },
  ue5_atmo: {
    title: '2. Pencahayaan & Atmosfer Golden Hour: SunSky, Volumetric Cloud & Valley Fog',
    subtitle: 'Sinar matahari hangat keemasan menembus awan & kabut lembah di Bromo serta Tegallalang',
    notes: [
      'Gunakan plugin Sun Position Calculator (BP_SunSky): set Latitude = -7.94, Longitude = 112.95 (Bromo/Indonesia), Solar Time = 17.35 (Golden Hour) atau 06.15 (Sunrise) agar sudut bayangan panjang & hangat.',
      'Di DirectionalLight (Sun): Intensity = 10–12 Lux, Temperature = 4200K–5200K (Golden Hour), dan aktifkan Volumetric Scattering Intensity = 1.6–2.4 untuk menghasilkan God Rays di antara pohon palem.',
      'Di SkyAtmosphere: Rayleigh Scattering Scale = 0.033, Mie Scattering Scale = 0.008–0.015 (kabut keemasan lembut sekitar matahari), Multi-Scattering = 1.0.',
      'Di VolumetricCloud: Layer Bottom Altitude = 1.8 km (atau 0.15 km khusus lautan awan Bromo!), Layer Height = 2.5 km, Shadow Tracing Max Distance = 12 km.',
      'Di ExponentialHeightFog: aktifkan Volumetric Fog (Extinction Scale = 1.2, View Distance = 6000 cm), Fog Density = 0.018, Fog Height Falloff = 0.35 agar kabut mengendap alami di dasar lembah.'
    ],
    code: `// UE5 Blueprint / Console Variables — Golden Hour Volumetric & Fog Lembah
r.VolumetricFog=1
r.VolumetricFog.GridPixelSize=4       ; Resolusi tinggi untuk God Rays tajam di hutan
r.VolumetricFog.GridSizeZ=128
r.VolumetricCloud.Shadow.ViewSampleCountScale=1.5
r.SkyAtmosphere.AerialPerspectiveLUT.FastApplyOnOpaque=1

// Set Parameter ExponentialHeightFog untuk Efek Lautan Kabut Lembah:
// FogInscatteringColor  = (R: 0.96, G: 0.78, B: 0.56)  // Hangat keemasan
// SecondFogData.Density = 0.008, HeightOffset = -450   // Kabut lembah tipis kedua`
  },
  ue5_pbr: {
    title: '3. Material & Tekstur PBR 4K: Batu Candi, Daun Tropis & Air Raja Ampat',
    subtitle: 'Landscape Auto-Material (Slope + Height Blend), Subsurface Foliage & SingleLayerWater',
    notes: [
      'Gunakan format tekstur PBR 4K (BC7 untuk Albedo sRGB, BC5 untuk Normal Map, dan ORM packed map Linear: R=AO, G=Roughness, B=Metallic) disertai Runtime Virtual Texture (RVT) agar landscape 4K bebas stutter.',
      'Material Batu Candi & Tebing Karst: pakai WorldAlignedTexture (Triplanar Projection) + Detail Normal Map tiling 8x + Distance-Based UV Blending agar batu andesit tidak berulang dari jauh dan tajam saat dilihat dekat.',
      'Material Daun Padi & Palem: pakai Shading Model = Subsurface Foliage, Two-Sided = True, hubungkan mask hijau kekuningan ke Subsurface Color agar daun berpendar hijau zamrud saat membelakangi matahari.',
      'Material Air Laut Raja Ampat: pakai Shading Model = SingleLayerWater dengan Scattering/Absorption Coefficients (Biru Toska jernih di dangkal -> Biru Tua di dalam) + 2 layer Panner Normal Map riak ombak.'
    ],
    code: `// HLSL Custom Node / Material Expression — SingleLayerWater Raja Ampat Absorption
// Scattering & Absorption Beer-Lambert (Kedalaman dalam satuan meter):
float3 AbsorptionCoeff = float3(0.42, 0.09, 0.05); // Menyerap merah cepat, sisakan toska
float3 ScatteringCoeff = float3(0.04, 0.16, 0.20); // Hamburan cahaya biru-hijau tropis

// Landscape Auto-Blend Slope (Batu Karst Otomatis di Tebing > 38 derajat):
float SlopeMask = saturate((1.0 - WorldNormal.z) * 4.5 - 0.8);
FinalBaseColor = lerp(EmeraldGrass4K, LimestoneKarst4K, SlopeMask);`
  },
  ue5_post: {
    title: '4. Post-Processing Sinematik: Bloom, ACES Color Grading & Lumen Ambient Occlusion',
    subtitle: 'Kalibrasi akhir agar frame game setara hasil render film & foto National Geographic',
    notes: [
      'Pasang PostProcessVolume dengan Infinite Extent (Unbound) = True. Set Exposure Method = Manual atau Auto Exposure Histogram (Min EV100 = -0.5, Max EV100 = 2.5, Speed Up/Down = 1.8).',
      'Bloom: pilih Method = Convolution (atau Standard yang hemat GPU), Intensity = 0.45–0.65, Threshold = 1.15 agar hanya cahaya matahari, pantulan air, dan Keris bercahaya yang mekar lembut (tidak wash-out).',
      'Color Grading (ACES Filmic): Temperature = 6200–6600K (sedikit hangat), Global Saturation = 1.08, Contrast = 1.06, Shadows Gain = 0.94 dengan tint biru-teal tipis (Teal & Gold contrast).',
      'Ambient Occlusion & GI: aktifkan Lumen Global Illumination + Lumen Reflections (Quality = 2.0, Final Gather Quality = 1.5) serta Short-Range GTAO pada celah ukiran batu Candi Bentar.'
    ],
    code: `// UE5 PostProcessVolume & Lumen Quality Console Variables (AAA Photorealism)
r.Lumen.DiffuseIndirect.Allow=1
r.Lumen.Reflections.Allow=1
r.Lumen.ScreenProbeGather.RadianceCache=1
r.AmbientOcclusionLevels=3            ; GTAO detail pada batu & sela rumput
r.BloomQuality=5
r.Tonemapper.Sharpen=0.35             ; Pertajam mikro-detail daun & batu pasca TAA/TSR
r.AntiAliasingMethod=4                ; Temporal Super Resolution (TSR) 8K-like clarity
r.MotionBlurQuality=2                 ; Blur halus 0.18–0.25 saat menoleh cepat`
  }
};

export const VRARTechnicalModal: React.FC<VRARTechnicalModalProps> = ({ isOpen, onClose }) => {
  const [suiteMode, setSuiteMode] = useState<'ue5_aaa' | 'vr_ar'>('ue5_aaa');
  const [activeTab, setActiveTab] = useState<TechTab>('ue5_world');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const current = CODE_SNIPPETS[activeTab];

  const handleCopy = () => {
    navigator.clipboard.writeText(current.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4">
      <div className="max-w-5xl w-full max-h-[90vh] flex flex-col rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 bg-slate-950/75">
          <div>
            <h2 className="text-lg font-bold text-cyan-300">
              {suiteMode === 'ue5_aaa'
                ? 'Blueprint AAA Photorealism Unreal Engine 5 (Bromo · Bali · Raja Ampat)'
                : 'Nusantara VR/AR Technical Artist & Optimization Suite'}
            </h2>
            <p className="text-xs text-slate-400">
              {suiteMode === 'ue5_aaa'
                ? 'Panduan & kode UE5: World Partition, SunSky Golden Hour, Material PBR 4K & Post-Processing Sinematik'
                : 'Panduan & implementasi kode optimasi Quest / Apple Vision Pro, Lumen/HDRP GI, Skala AR 1:1, Audio Spasial HRTF & Interaksi Fisik'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">
              <button
                onClick={() => {
                  setSuiteMode('ue5_aaa');
                  setActiveTab('ue5_world');
                }}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  suiteMode === 'ue5_aaa' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Blueprint AAA UE5
              </button>
              <button
                onClick={() => {
                  setSuiteMode('vr_ar');
                  setActiveTab('vr_render');
                }}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  suiteMode === 'vr_ar' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Optimasi VR/AR
              </button>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 py-2.5 border-b border-slate-800 bg-slate-950/40 overflow-x-auto">
          {(suiteMode === 'ue5_aaa'
            ? ([
                { id: 'ue5_world', label: '1. World Partition & Lanskap', icon: Globe },
                { id: 'ue5_atmo', label: '2. SunSky & Volumetric', icon: CloudFog },
                { id: 'ue5_pbr', label: '3. Material PBR 4K', icon: Layers },
                { id: 'ue5_post', label: '4. Post-Processing', icon: Sliders }
              ] as const)
            : ([
                { id: 'vr_render', label: '1. Optimasi VR', icon: Cpu },
                { id: 'gi_shader', label: '2. GI & Shader Alami', icon: Sun },
                { id: 'ar_scale', label: '3. Skala AR 1:1', icon: Ruler },
                { id: 'pbr_tex', label: '4. PBR 8K & Triplanar', icon: Sparkles },
                { id: 'spatial_audio', label: '5. Audio Spasial 3D', icon: Volume2 },
                { id: 'physics', label: '6. Interaksi Fisik', icon: Hand }
              ] as const)
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? suiteMode === 'ue5_aaa'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">{current.title}</h3>
            <p className="text-xs text-cyan-300">{current.subtitle}</p>
          </div>

          <ul className="space-y-2 text-xs text-slate-300 bg-slate-950/60 border border-slate-800 rounded-xl p-4 list-disc pl-8">
            {current.notes.map((n, i) => (
              <li key={i} className="leading-relaxed">{n}</li>
            ))}
          </ul>

          <div className="relative rounded-xl border border-slate-700 bg-slate-950 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/70">
              <span className="text-[11px] font-mono text-slate-400">Implementation Code Snippet</span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
              </button>
            </div>
            <pre className="p-4 text-xs font-mono text-cyan-100 overflow-x-auto leading-relaxed">
              {current.code}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
