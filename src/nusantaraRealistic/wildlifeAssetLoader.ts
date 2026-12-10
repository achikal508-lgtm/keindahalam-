import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export type WildlifeSpeciesId =
  | 'orangutan'
  | 'sumatran_tiger'
  | 'gajah_sumatera'
  | 'bekantan'
  | 'jalak_bali'
  | 'elang_jawa'
  | 'banteng_jawa'
  | 'anoa'
  | 'kakatua_maluku'
  | 'kasuari'
  | 'cenderawasih'
  | 'rangkong'
  | 'rusa_timor'
  | 'komodo';

export type WildlifeAnimState = 'idle' | 'walk' | 'run' | 'eat' | 'fly' | 'warn';

export interface WildlifeGlbConfig {
  /** Tempelkan URL file .glb / .gltf hewan di sini (contoh: '/assets/models/orangutan.glb' atau URL CDN) */
  url: string | null;
  /** Tinggi target otomatis agar proporsi hewan sesuai skala dunia 3D (dalam meter) */
  targetHeightMeters: number;
  /** Offset rotasi Y (radian) jika orientasi depan model .glb berbeda */
  rotationYOffset?: number;
  /** Pemetaan nama klip animasi di dalam file .glb */
  clipNames?: Partial<Record<WildlifeAnimState, string>>;
}

/**
 * Konfigurasi aset .glb satwa endemik Indonesia.
 * Biarkan `url: null` untuk memakai model prosedural 3D terartikulasi bawaan,
 * atau isi dengan URL `.glb` kustom Anda kapan saja.
 */
export const WILDLIFE_GLB_ASSETS: Record<WildlifeSpeciesId, WildlifeGlbConfig> = {
  orangutan: {
    url: null,
    targetHeightMeters: 1.45,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', eat: 'Eat', run: 'Swing' }
  },
  sumatran_tiger: {
    url: null,
    targetHeightMeters: 1.15,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', run: 'Run', warn: 'Roar' }
  },
  gajah_sumatera: {
    url: null,
    targetHeightMeters: 2.65,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', eat: 'Eat' }
  },
  bekantan: {
    url: null,
    targetHeightMeters: 1.05,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', eat: 'Eat' }
  },
  jalak_bali: {
    url: null,
    targetHeightMeters: 0.42,
    rotationYOffset: 0,
    clipNames: { fly: 'Fly', idle: 'Idle' }
  },
  elang_jawa: {
    url: null,
    targetHeightMeters: 0.78,
    rotationYOffset: 0,
    clipNames: { fly: 'Fly', idle: 'Idle' }
  },
  banteng_jawa: {
    url: null,
    targetHeightMeters: 1.6,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', eat: 'Eat' }
  },
  anoa: {
    url: null,
    targetHeightMeters: 1.15,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', eat: 'Eat' }
  },
  kakatua_maluku: {
    url: null,
    targetHeightMeters: 0.48,
    rotationYOffset: 0,
    clipNames: { fly: 'Fly', idle: 'Idle' }
  },
  kasuari: {
    url: null,
    targetHeightMeters: 1.75,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', run: 'Run' }
  },
  cenderawasih: {
    url: null,
    targetHeightMeters: 0.55,
    rotationYOffset: 0,
    clipNames: { fly: 'Fly', idle: 'Idle' }
  },
  rangkong: {
    url: null,
    targetHeightMeters: 0.85,
    rotationYOffset: 0,
    clipNames: { fly: 'Fly', idle: 'Idle' }
  },
  rusa_timor: {
    url: null,
    targetHeightMeters: 1.35,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', run: 'Run', eat: 'Eat' }
  },
  komodo: {
    url: null,
    targetHeightMeters: 0.72,
    rotationYOffset: 0,
    clipNames: { idle: 'Idle', walk: 'Walk', run: 'Run', warn: 'Roar' }
  }
};

export interface WildlifeModelHandle {
  /** Container induk yang selalu ada di scene */
  container: THREE.Group;
  /** Bernilai true jika model .glb berhasil dimuat & aktif */
  isGlbActive: boolean;
  /** Mixer animasi untuk model .glb (null bila memakai fallback prosedural) */
  mixer: THREE.AnimationMixer | null;
  actions: Partial<Record<WildlifeAnimState, THREE.AnimationAction>>;
  activeState: WildlifeAnimState;
}

const glbCache = new Map<string, Promise<GLTF>>();
let sharedGltfLoader: GLTFLoader | null = null;

function getSharedGltfLoader(): GLTFLoader {
  if (sharedGltfLoader) return sharedGltfLoader;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
  loader.setDRACOLoader(draco);
  sharedGltfLoader = loader;
  return loader;
}

function loadCachedGlb(url: string): Promise<GLTF> {
  const cached = glbCache.get(url);
  if (cached) return cached;
  const loader = getSharedGltfLoader();
  const promise = loader.loadAsync(url);
  glbCache.set(url, promise);
  return promise;
}

function findMatchingClip(
  clips: THREE.AnimationClip[],
  preferredName: string | undefined,
  fallbackKeywords: string[]
): THREE.AnimationClip | undefined {
  if (clips.length === 0) return undefined;
  if (preferredName) {
    const exact = THREE.AnimationClip.findByName(clips, preferredName);
    if (exact) return exact;
  }
  const lower = clips.map((c) => ({ clip: c, name: c.name.toLowerCase() }));
  for (const kw of fallbackKeywords) {
    const hit = lower.find((entry) => entry.name.includes(kw));
    if (hit) return hit.clip;
  }
  return clips[0];
}

/**
 * Memasang model prosedural 3D secara langsung (tanpa jeda/404), dan jika URL .glb
 * dikonfigurasi pada `WILDLIFE_GLB_ASSETS` (atau diberikan lewat `overrideUrl`),
 * memuat file .glb secara asinkron dengan normalisasi skala, bayangan, pijakan ground,
 * serta AnimationMixer otomatis sebagai pengganti mulus.
 */
export function loadWildlifeAssetWithFallback(
  species: WildlifeSpeciesId,
  proceduralFallback: THREE.Group,
  overrideUrl?: string | null
): WildlifeModelHandle {
  const container = new THREE.Group();
  container.add(proceduralFallback);

  const config = WILDLIFE_GLB_ASSETS[species];
  const assetUrl = overrideUrl !== undefined ? overrideUrl : config.url;

  const handle: WildlifeModelHandle = {
    container,
    isGlbActive: false,
    mixer: null,
    actions: {},
    activeState: 'idle'
  };

  if (!assetUrl || assetUrl.trim() === '') {
    return handle;
  }

  void loadCachedGlb(assetUrl)
    .then((gltf) => {
      const clonedRoot = SkeletonUtils.clone(gltf.scene) as THREE.Group;

      clonedRoot.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      // Normalisasi ukuran & pijakan bottom-center ke y = 0
      const box = new THREE.Box3().setFromObject(clonedRoot);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const currentHeight = Math.max(size.y, 0.05);
      const scaleFactor = config.targetHeightMeters / currentHeight;
      clonedRoot.scale.multiplyScalar(scaleFactor);

      // Hitung ulang bounding box setelah skala agar tepat menyentuh tanah
      const scaledBox = new THREE.Box3().setFromObject(clonedRoot);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);
      clonedRoot.position.x -= scaledCenter.x;
      clonedRoot.position.z -= scaledCenter.z;
      clonedRoot.position.y -= scaledBox.min.y;

      if (config.rotationYOffset) {
        clonedRoot.rotation.y += config.rotationYOffset;
      }

      // Setup AnimationMixer & klip animasi bila ada
      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(clonedRoot);
        const clips = gltf.animations;
        const mapKeywords: Record<WildlifeAnimState, string[]> = {
          idle: ['idle', 'stand', 'breathe'],
          walk: ['walk', 'prowl', 'trot', 'roam'],
          run: ['run', 'gallop', 'flee', 'sprint', 'swing'],
          eat: ['eat', 'graze', 'forage'],
          fly: ['fly', 'flap', 'glide', 'soar'],
          warn: ['roar', 'attack', 'threat', 'growl']
        };

        (Object.keys(mapKeywords) as WildlifeAnimState[]).forEach((stateKey) => {
          const clip = findMatchingClip(clips, config.clipNames?.[stateKey], mapKeywords[stateKey]);
          if (clip) {
            handle.actions[stateKey] = mixer.clipAction(clip);
          }
        });

        const initialAction = handle.actions.idle || handle.actions.walk || handle.actions.fly;
        initialAction?.play();
        handle.mixer = mixer;
      }

      // Gantikan fallback prosedural dengan model .glb yang sudah siap
      container.remove(proceduralFallback);
      container.add(clonedRoot);
      handle.isGlbActive = true;
    })
    .catch((err) => {
      console.warn(`[WildlifeLoader] Gagal memuat model .glb untuk ${species}, menggunakan model fallback 3D:`, err);
    });

  return handle;
}

/**
 * Memperbarui animasi model .glb secara halus dengan crossfade saat state berubah.
 */
export function updateGlbWildlifeAnimation(
  handle: WildlifeModelHandle,
  desiredState: WildlifeAnimState,
  delta: number
) {
  if (!handle.isGlbActive || !handle.mixer) return;

  if (handle.activeState !== desiredState) {
    const prevAction = handle.actions[handle.activeState];
    const nextAction =
      handle.actions[desiredState] ||
      handle.actions.walk ||
      handle.actions.idle ||
      handle.actions.fly;

    if (nextAction && nextAction !== prevAction) {
      nextAction.reset().fadeIn(0.25).play();
      prevAction?.fadeOut(0.25);
    }
    handle.activeState = desiredState;
  }

  handle.mixer.update(delta);
}
