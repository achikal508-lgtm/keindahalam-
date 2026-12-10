import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export type BuildingSlotId =
  | 'candi_bentar'
  | 'rumah_bolon'
  | 'candi_borobudur'
  | 'rumah_panjang'
  | 'rumah_tongkonan'
  | 'honai_papua'
  | 'rumah_desa'
  | 'warung_desa';

export type AssetCategory = 'wildlife' | 'building';

export interface LocalAssetSlotSpec {
  id: string;
  category: AssetCategory;
  label: string;
  region: string;
  targetHeightMeters: number;
  rotationYOffset?: number;
  acceptedNames: string[];
  resolvedUrl: string | null;
  matchedFileName: string | null;
}

// Auto-discovery seluruh berkas .glb / .gltf di folder lokal proyek (zero-404, dibundel oleh Vite & PWA)
const BUNDLED_MODEL_MODULES = import.meta.glob<string>(
  '/src/assets/models/**/*.{glb,gltf}',
  {
    query: '?url',
    import: 'default',
    eager: true
  }
);

function normalizeStem(filename: string): string {
  return filename
    .replace(/^.*[\\/]/, '')
    .replace(/\.(glb|gltf)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const discoveredModelsByStem = new Map<string, { url: string; fileName: string }>();
Object.entries(BUNDLED_MODEL_MODULES).forEach(([filePath, bundledUrl]) => {
  const fileName = filePath.replace(/^.*[\\/]/, '');
  const stem = normalizeStem(fileName);
  if (stem && typeof bundledUrl === 'string') {
    discoveredModelsByStem.set(stem, { url: bundledUrl, fileName });
  }
});

function resolveBundledModel(acceptedNames: string[]): { url: string | null; fileName: string | null } {
  for (const name of acceptedNames) {
    const stem = normalizeStem(name);
    const hit = discoveredModelsByStem.get(stem);
    if (hit) {
      return { url: hit.url, fileName: hit.fileName };
    }
  }
  return { url: null, fileName: null };
}

export const WILDLIFE_SLOT_DEFINITIONS: Array<{
  id: string;
  label: string;
  region: string;
  targetHeightMeters: number;
  acceptedNames: string[];
}> = [
  { id: 'orangutan', label: 'Orangutan', region: 'Sumatera & Kalimantan', targetHeightMeters: 1.45, acceptedNames: ['orangutan'] },
  { id: 'sumatran_tiger', label: 'Harimau Sumatera', region: 'Sumatera Utara', targetHeightMeters: 1.15, acceptedNames: ['sumatran_tiger', 'harimau_sumatera', 'harimau'] },
  { id: 'gajah_sumatera', label: 'Gajah Sumatera', region: 'Sumatera Utara', targetHeightMeters: 2.65, acceptedNames: ['gajah_sumatera', 'gajah'] },
  { id: 'bekantan', label: 'Bekantan', region: 'Kalimantan', targetHeightMeters: 1.05, acceptedNames: ['bekantan'] },
  { id: 'jalak_bali', label: 'Jalak Bali', region: 'Bali', targetHeightMeters: 0.42, acceptedNames: ['jalak_bali', 'jalak'] },
  { id: 'elang_jawa', label: 'Elang Jawa', region: 'Jawa Tengah & Timur', targetHeightMeters: 0.78, acceptedNames: ['elang_jawa', 'elang'] },
  { id: 'banteng_jawa', label: 'Banteng Jawa', region: 'Jawa Timur', targetHeightMeters: 1.6, acceptedNames: ['banteng_jawa', 'banteng'] },
  { id: 'anoa', label: 'Anoa Pegunungan', region: 'Sulawesi Selatan', targetHeightMeters: 1.15, acceptedNames: ['anoa'] },
  { id: 'kakatua_maluku', label: 'Kakatua Seram', region: 'Maluku', targetHeightMeters: 0.48, acceptedNames: ['kakatua_maluku', 'kakatua'] },
  { id: 'kasuari', label: 'Kasuari Gelambir', region: 'Papua', targetHeightMeters: 1.75, acceptedNames: ['kasuari'] },
  { id: 'cenderawasih', label: 'Burung Cenderawasih', region: 'Papua', targetHeightMeters: 0.55, acceptedNames: ['cenderawasih'] },
  { id: 'rangkong', label: 'Rangkong / Enggang', region: 'Sumatera & Kalimantan', targetHeightMeters: 0.85, acceptedNames: ['rangkong', 'enggang'] },
  { id: 'rusa_timor', label: 'Rusa Timor', region: 'Bali, Jawa & NTT', targetHeightMeters: 1.35, acceptedNames: ['rusa_timor', 'rusa'] },
  { id: 'komodo', label: 'Komodo', region: 'Nusa Tenggara Timur', targetHeightMeters: 0.72, acceptedNames: ['komodo'] }
];

export const BUILDING_SLOT_DEFINITIONS: Array<{
  id: BuildingSlotId;
  label: string;
  region: string;
  targetHeightMeters: number;
  acceptedNames: string[];
}> = [
  { id: 'candi_bentar', label: 'Candi Bentar Lempuyang', region: 'Bali & Jawa Timur', targetHeightMeters: 9.2, acceptedNames: ['candi_bentar', 'lempuyang'] },
  { id: 'rumah_bolon', label: 'Rumah Adat Bolon', region: 'Sumatera Utara', targetHeightMeters: 7.4, acceptedNames: ['rumah_bolon', 'bolon'] },
  { id: 'candi_borobudur', label: 'Candi Borobudur', region: 'Jawa Tengah', targetHeightMeters: 11.4, acceptedNames: ['candi_borobudur', 'borobudur'] },
  { id: 'rumah_panjang', label: 'Rumah Panjang / Betang', region: 'Kalimantan', targetHeightMeters: 7.2, acceptedNames: ['rumah_panjang', 'betang'] },
  { id: 'rumah_tongkonan', label: 'Rumah Tongkonan', region: 'Sulawesi Selatan', targetHeightMeters: 7.6, acceptedNames: ['rumah_tongkonan', 'tongkonan'] },
  { id: 'honai_papua', label: 'Rumah Honai Baliem', region: 'Papua', targetHeightMeters: 4.1, acceptedNames: ['honai_papua', 'honai'] },
  { id: 'rumah_desa', label: 'Rumah Warga Nusantara', region: 'Seluruh Pulau', targetHeightMeters: 4.4, acceptedNames: ['rumah_desa', 'rumah_warga'] },
  { id: 'warung_desa', label: 'Warung Pasar Desa', region: 'Seluruh Pulau', targetHeightMeters: 3.6, acceptedNames: ['warung_desa', 'warung'] }
];

const gltfCache = new Map<string, Promise<GLTF>>();
let sharedGltfLoader: GLTFLoader | null = null;

/**
 * Mengembalikan GLTFLoader tunggal dengan DRACOLoader lokal (`./draco/`) agar 100% offline.
 */
export function getSharedOfflineGltfLoader(): GLTFLoader {
  if (sharedGltfLoader) return sharedGltfLoader;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('./draco/');
  draco.preload();
  loader.setDRACOLoader(draco);
  sharedGltfLoader = loader;
  return loader;
}

export function loadCachedOfflineGlb(url: string): Promise<GLTF> {
  const cached = gltfCache.get(url);
  if (cached) return cached;
  const loader = getSharedOfflineGltfLoader();
  const promise = loader.loadAsync(url);
  gltfCache.set(url, promise);
  return promise;
}

export function resolveLocalWildlifeUrl(speciesId: string): string | null {
  const def = WILDLIFE_SLOT_DEFINITIONS.find((s) => s.id === speciesId);
  if (!def) return null;
  return resolveBundledModel(def.acceptedNames).url;
}

export function resolveLocalBuildingUrl(slotId: BuildingSlotId): string | null {
  const def = BUILDING_SLOT_DEFINITIONS.find((s) => s.id === slotId);
  if (!def) return null;
  return resolveBundledModel(def.acceptedNames).url;
}

/**
 * Memasang bangunan prosedural bawaan secara instan dan otomatis menggantinya dengan
 * berkas `.glb`/`.gltf` lokal jika tersedia di folder `src/assets/models/buildings/`.
 */
export function attachLocalBuildingWithFallback(
  slotId: BuildingSlotId,
  proceduralFallback: THREE.Group,
  overrideTargetHeight?: number
): THREE.Group {
  const def = BUILDING_SLOT_DEFINITIONS.find((s) => s.id === slotId);
  const bundledUrl = resolveLocalBuildingUrl(slotId);
  if (!bundledUrl || !def) {
    return proceduralFallback;
  }

  const container = new THREE.Group();
  container.add(proceduralFallback);

  void loadCachedOfflineGlb(bundledUrl)
    .then((gltf) => {
      const modelRoot = gltf.scene.clone(true);
      modelRoot.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      const box = new THREE.Box3().setFromObject(modelRoot);
      const size = new THREE.Vector3();
      box.getSize(size);
      const targetHeight = overrideTargetHeight ?? def.targetHeightMeters;
      const scaleFactor = targetHeight / Math.max(size.y, 0.1);
      modelRoot.scale.multiplyScalar(scaleFactor);

      const scaledBox = new THREE.Box3().setFromObject(modelRoot);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);
      modelRoot.position.x -= scaledCenter.x;
      modelRoot.position.z -= scaledCenter.z;
      modelRoot.position.y -= scaledBox.min.y;

      container.remove(proceduralFallback);
      container.add(modelRoot);
    })
    .catch((err) => {
      console.warn(`[LocalAssets] Gagal memuat model bangunan ${slotId}:`, err);
    });

  return container;
}

export function getLocalAssetSlotsSummary(): {
  wildlife: LocalAssetSlotSpec[];
  buildings: LocalAssetSlotSpec[];
  extraUnmatchedFiles: string[];
} {
  const matchedFileNames = new Set<string>();

  const wildlife: LocalAssetSlotSpec[] = WILDLIFE_SLOT_DEFINITIONS.map((def) => {
    const resolved = resolveBundledModel(def.acceptedNames);
    if (resolved.fileName) matchedFileNames.add(resolved.fileName);
    return {
      id: def.id,
      category: 'wildlife',
      label: def.label,
      region: def.region,
      targetHeightMeters: def.targetHeightMeters,
      acceptedNames: def.acceptedNames,
      resolvedUrl: resolved.url,
      matchedFileName: resolved.fileName
    };
  });

  const buildings: LocalAssetSlotSpec[] = BUILDING_SLOT_DEFINITIONS.map((def) => {
    const resolved = resolveBundledModel(def.acceptedNames);
    if (resolved.fileName) matchedFileNames.add(resolved.fileName);
    return {
      id: def.id,
      category: 'building',
      label: def.label,
      region: def.region,
      targetHeightMeters: def.targetHeightMeters,
      acceptedNames: def.acceptedNames,
      resolvedUrl: resolved.url,
      matchedFileName: resolved.fileName
    };
  });

  const extraUnmatchedFiles: string[] = [];
  discoveredModelsByStem.forEach((entry) => {
    if (!matchedFileNames.has(entry.fileName)) {
      extraUnmatchedFiles.push(entry.fileName);
    }
  });

  return { wildlife, buildings, extraUnmatchedFiles };
}
