import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BiomeId,
  BlockType,
  BLOCK_DEFINITIONS,
  SurvivalStats,
  InventoryCounts,
  BiomeMissionState
} from './types';
import { createBlockMaterialLibrary, createTropicalWaterShaderMaterial } from './voxelTextures';
import {
  generateNusantaraWorld,
  voxelKey,
  parseVoxelKey,
  getBiomeAt,
  buildTraditionalStructureBlocks
} from './worldGenerator';
import {
  createGarudaMonument,
  createKristalNusantaraMesh,
  createAncientPearlMesh,
  createVoxelSharkMesh,
  createVoxelJellyfishMesh,
  createWildBeastMesh,
  createCampfireMesh,
  createKlotokBoatMesh
} from './voxelModels';
import { soundEngine } from '../services/soundEngine';

export interface NusantaraCraftAction {
  type: 'craft_campfire' | 'craft_boat' | 'build_bamboo_bridge' | 'build_rumah_adat' | 'eat_food' | 'toggle_boat';
  id: number;
}

interface NusantaraCraftCanvasProps {
  selectedBlock: BlockType;
  timeOfDay: 'morning' | 'night';
  teleportBiome: { biome: BiomeId; nonce: number } | null;
  craftAction: NusantaraCraftAction | null;
  joystickVector: { x: number; y: number };
  lookDelta: { x: number; y: number };
  triggerMine: number;
  triggerPlace: number;
  triggerJump: number;
  triggerInteract?: number;
  onStatsUpdate: (stats: SurvivalStats, biome: BiomeId) => void;
  onInventoryUpdate: (inv: InventoryCounts) => void;
  onMissionsUpdate: (missions: BiomeMissionState[], garudaUnlocked: boolean) => void;
  onTargetBlockChange: (info: { blockType: BlockType; name: string } | null) => void;
  onToastMessage: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

const _vec3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale1 = new THREE.Vector3(1, 1, 1);

const BIOME_SPAWN_COORDS: Record<BiomeId, [number, number, number]> = {
  garuda_center: [0, 5.5, 9],
  bromo: [-18, 4.5, -18],
  raja_ampat: [16, 4.5, -13.5],
  bali: [-17, 6.0, 17],
  kalimantan: [17, 4.5, 19]
};

export const NusantaraCraftCanvas: React.FC<NusantaraCraftCanvasProps> = ({
  selectedBlock,
  timeOfDay,
  teleportBiome,
  craftAction,
  joystickVector,
  lookDelta,
  triggerMine,
  triggerPlace,
  triggerJump,
  triggerInteract = 0,
  onStatsUpdate,
  onInventoryUpdate,
  onMissionsUpdate,
  onTargetBlockChange,
  onToastMessage
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // Store latest props in refs so main Three.js loop never tears down on UI updates
  const selectedBlockRef = useRef(selectedBlock);
  const timeOfDayRef = useRef(timeOfDay);
  const joystickRef = useRef(joystickVector);
  const lookDeltaRef = useRef(lookDelta);
  const callbacksRef = useRef({
    onStatsUpdate,
    onInventoryUpdate,
    onMissionsUpdate,
    onTargetBlockChange,
    onToastMessage
  });

  useEffect(() => {
    selectedBlockRef.current = selectedBlock;
  }, [selectedBlock]);

  useEffect(() => {
    timeOfDayRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    joystickRef.current = joystickVector;
  }, [joystickVector]);

  useEffect(() => {
    lookDeltaRef.current = lookDelta;
  }, [lookDelta]);

  useEffect(() => {
    callbacksRef.current = {
      onStatsUpdate,
      onInventoryUpdate,
      onMissionsUpdate,
      onTargetBlockChange,
      onToastMessage
    };
  }, [onStatsUpdate, onInventoryUpdate, onMissionsUpdate, onTargetBlockChange, onToastMessage]);

  // Ref hooks to trigger imperative actions inside Three.js engine
  const actionHooksRef = useRef<{
    teleportTo: (biome: BiomeId) => void;
    performCraft: (type: NusantaraCraftAction['type']) => void;
    mineTarget: () => void;
    placeTarget: () => void;
    jump: () => void;
    interact: () => void;
  } | null>(null);

  useEffect(() => {
    if (teleportBiome && actionHooksRef.current) {
      actionHooksRef.current.teleportTo(teleportBiome.biome);
    }
  }, [teleportBiome]);

  useEffect(() => {
    if (craftAction && actionHooksRef.current) {
      actionHooksRef.current.performCraft(craftAction.type);
    }
  }, [craftAction]);

  useEffect(() => {
    if (triggerMine > 0 && actionHooksRef.current) {
      actionHooksRef.current.mineTarget();
    }
  }, [triggerMine]);

  useEffect(() => {
    if (triggerPlace > 0 && actionHooksRef.current) {
      actionHooksRef.current.placeTarget();
    }
  }, [triggerPlace]);

  useEffect(() => {
    if (triggerJump > 0 && actionHooksRef.current) {
      actionHooksRef.current.jump();
    }
  }, [triggerJump]);

  useEffect(() => {
    if (triggerInteract > 0 && actionHooksRef.current) {
      actionHooksRef.current.interact();
    }
  }, [triggerInteract]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL Guard
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColorMorning = new THREE.Color(0x93d5fa);
    const skyColorNight = new THREE.Color(0x0b162c);
    const fogColorSandstorm = new THREE.Color(0xcfa873);
    const fogColorJungle = new THREE.Color(0x7fb59d);

    scene.background = skyColorMorning.clone();
    const fog = new THREE.FogExp2(0x93d5fa, 0.011);
    scene.fog = fog;

    // Mandatory studio environment reflection
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 180);

    // 2. Three-Point Morning Sunlight & Atmospheric Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b4d3b, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d0, 2.2);
    sunLight.position.set(42, 56, 28);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 140;
    const d = 48;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    // Visual sun disc & cubic voxel clouds in bright morning sky
    const sunDisc = new THREE.Mesh(
      new THREE.BoxGeometry(7, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    sunDisc.position.set(85, 72, 55);
    scene.add(sunDisc);

    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.18
    });
    const cloudGeo = new THREE.BoxGeometry(7, 1.4, 4.5);
    const cloudSpots: [number, number, number][] = [
      [-32, 34, -24], [14, 36, -34], [-18, 35, 22], [28, 38, 18], [0, 39, -40], [-38, 35, 4]
    ];
    cloudSpots.forEach(([cx, cy, cz]) => {
      const c1 = new THREE.Mesh(cloudGeo, cloudMat);
      c1.position.set(cx, cy, cz);
      const c2 = new THREE.Mesh(cloudGeo, cloudMat);
      c2.position.set(cx + 3.5, cy + 0.7, cz + 1.5);
      c2.scale.set(0.7, 0.9, 0.7);
      cloudGroup.add(c1, c2);
    });
    scene.add(cloudGroup);

    // Rising voxel smoke plume above Mount Bromo crater (-30, 8, -30)
    const smokeGeo = new THREE.BoxGeometry(1.6, 1.6, 1.6);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.95,
      transparent: true,
      opacity: 0.62
    });
    const bromoSmokeCubes: Array<{ mesh: THREE.Mesh; offset: number }> = [];
    for (let i = 0; i < 10; i++) {
      const sMesh = new THREE.Mesh(smokeGeo, smokeMat);
      sMesh.position.set(-30, 8 + i * 1.4, -30);
      scene.add(sMesh);
      bromoSmokeCubes.push({ mesh: sMesh, offset: i * 0.9 });
    }

    // 3. World State Initialization
    const worldData = generateNusantaraWorld();
    const blocks = worldData.blocks;
    const materialLib = createBlockMaterialLibrary(renderer.capabilities.getMaxAnisotropy());
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    // Build InstancedMesh map (one InstancedMesh per BlockType for super crisp 60fps voxel rendering)
    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);

    const instancedByType = new Map<BlockType, THREE.InstancedMesh>();
    const instanceKeyLookup = new Map<THREE.Object3D, string[]>();

    const rebuildVoxelMeshes = () => {
      // Clear previous instanced meshes cleanly
      instancedByType.forEach((mesh) => {
        voxelGroup.remove(mesh);
        mesh.dispose();
      });
      instancedByType.clear();
      instanceKeyLookup.clear();

      const buckets = new Map<BlockType, string[]>();
      blocks.forEach((type, key) => {
        // Occlusion culling: skip cubes completely surrounded on all 6 faces by opaque blocks
        const [x, y, z] = parseVoxelKey(key);
        const dirs = [
          [1, 0, 0], [-1, 0, 0],
          [0, 1, 0], [0, -1, 0],
          [0, 0, 1], [0, 0, -1]
        ];
        let hidden = type !== 'water_subak';
        if (hidden) {
          for (const [dx, dy, dz] of dirs) {
            const neighbor = blocks.get(voxelKey(x + dx, y + dy, z + dz));
            if (!neighbor || neighbor === 'water_clear' || neighbor === 'water_subak') {
              hidden = false;
              break;
            }
          }
        }
        if (hidden) return;

        let arr = buckets.get(type);
        if (!arr) {
          arr = [];
          buckets.set(type, arr);
        }
        arr.push(key);
      });

      buckets.forEach((keys, type) => {
        const mesh = new THREE.InstancedMesh(boxGeo, materialLib[type], keys.length);
        mesh.castShadow = !isSoftwareGl && type !== 'water_subak' && type !== 'water_clear';
        mesh.receiveShadow = !isSoftwareGl;

        keys.forEach((key, idx) => {
          const [x, y, z] = parseVoxelKey(key);
          _mat4.compose(_vec3.set(x, y, z), _quat.identity(), _scale1);
          mesh.setMatrixAt(idx, _mat4);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();

        voxelGroup.add(mesh);
        instancedByType.set(type, mesh);
        instanceKeyLookup.set(mesh, keys);
      });
    };

    rebuildVoxelMeshes();

    // 4. Tropical Clear Water Shaders (Raja Ampat Lagoon & Kalimantan River)
    const rajaWaterMat = createTropicalWaterShaderMaterial(0x22d3ee, 0x0284c7);
    const rajaWaterPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36, 36, 36),
      rajaWaterMat
    );
    rajaWaterPlane.rotation.x = -Math.PI / 2;
    rajaWaterPlane.position.set(28, 1.45, -28);
    scene.add(rajaWaterPlane);

    const kaliWaterMat = createTropicalWaterShaderMaterial(0x14b8a6, 0x065f46);
    const kaliWaterPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34, 24, 24),
      kaliWaterMat
    );
    kaliWaterPlane.rotation.x = -Math.PI / 2;
    kaliWaterPlane.position.set(28, 0.85, 28);
    scene.add(kaliWaterPlane);

    // 5. Monumen Garuda + Candi Seal + Crystals + Entities
    const { group: garudaGroup, socketMeshes: garudaSockets, auraLight: garudaLight } = createGarudaMonument();
    garudaGroup.position.set(0, 3.5, 0);
    scene.add(garudaGroup);

    // Candi Bentar Barrier Wall (blocks access to Bali Crystal until puzzle solved)
    const candiSealMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 3.5, 0.35),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.55
      })
    );
    candiSealMesh.position.set(-28, 7.6, 30.2);
    scene.add(candiSealMesh);

    // Spawn 3D entities
    const crystalMeshes = new Map<Exclude<BiomeId, 'garuda_center'>, THREE.Group>();
    const pearlMeshes: Array<{ id: string; mesh: THREE.Group; basePos: THREE.Vector3; collected: boolean }> = [];
    const sharkActors: Array<{ mesh: THREE.Group; centerX: number; centerZ: number; y: number; phase: number; radius: number }> = [];
    const jellyActors: Array<{ mesh: THREE.Group; basePos: THREE.Vector3; phase: number }> = [];
    const beastActors: Array<{ mesh: THREE.Group; homePos: THREE.Vector3; phase: number }> = [];
    const campfires: Array<{ x: number; y: number; z: number; mesh: THREE.Group }> = [];

    worldData.entities.forEach((ent) => {
      if (ent.kind === 'crystal' && ent.biome !== 'garuda_center') {
        const mesh = createKristalNusantaraMesh(ent.biome);
        mesh.position.set(ent.x, ent.y, ent.z);
        scene.add(mesh);
        crystalMeshes.set(ent.biome, mesh);
      } else if (ent.kind === 'pearl') {
        const mesh = createAncientPearlMesh();
        mesh.position.set(ent.x, ent.y, ent.z);
        scene.add(mesh);
        pearlMeshes.push({ id: ent.id, mesh, basePos: new THREE.Vector3(ent.x, ent.y, ent.z), collected: false });
      } else if (ent.kind === 'shark') {
        const mesh = createVoxelSharkMesh();
        mesh.position.set(ent.x, ent.y, ent.z);
        scene.add(mesh);
        sharkActors.push({ mesh, centerX: ent.x, centerZ: ent.z, y: ent.y, phase: Math.random() * 6.28, radius: 5.5 });
      } else if (ent.kind === 'jellyfish') {
        const mesh = createVoxelJellyfishMesh();
        mesh.position.set(ent.x, ent.y, ent.z);
        scene.add(mesh);
        jellyActors.push({ mesh, basePos: new THREE.Vector3(ent.x, ent.y, ent.z), phase: Math.random() * 6.28 });
      } else if (ent.kind === 'wild_beast') {
        const mesh = createWildBeastMesh();
        mesh.position.set(ent.x, ent.y, ent.z);
        scene.add(mesh);
        beastActors.push({ mesh, homePos: new THREE.Vector3(ent.x, ent.y, ent.z), phase: Math.random() * 6.28 });
      }
    });

    // Klotok Boat mesh attached below player when riding on water
    const playerBoatMesh = createKlotokBoatMesh();
    playerBoatMesh.visible = false;
    scene.add(playerBoatMesh);

    // Moored decorative wooden voxel boat in Raja Ampat lagoon
    const mooredBoatMesh = createKlotokBoatMesh();
    mooredBoatMesh.position.set(19, 1.38, -16);
    mooredBoatMesh.rotation.y = 0.55;
    scene.add(mooredBoatMesh);

    // Interactive Pickable Tropical Fruits (Mangga, Kelapa, Buah Naga) hanging in biomes
    const fruitGeo = new THREE.BoxGeometry(0.42, 0.48, 0.42);
    const fruitSpecs = [
      { name: 'Kelapa Hijau Raja Ampat', x: 14, y: 3.4, z: -12, color: 0x4ade80 },
      { name: 'Mangga Harumanis Bali', x: -16, y: 4.0, z: 16, color: 0xfacc15 },
      { name: 'Buah Naga Tropis Kalimantan', x: 17, y: 4.0, z: 18, color: 0xf43f5e },
      { name: 'Jeruk Kaldera Bromo', x: -16, y: 4.2, z: -15, color: 0xf97316 },
      { name: 'Jambu Air Nusantara', x: 6, y: 4.2, z: 7, color: 0xfb7185 }
    ];
    const tropicalFruits: Array<{
      name: string;
      mesh: THREE.Mesh;
      picked: boolean;
      respawnAt: number;
    }> = fruitSpecs.map((f) => {
      const m = new THREE.Mesh(
        fruitGeo,
        new THREE.MeshStandardMaterial({
          color: f.color,
          emissive: f.color,
          emissiveIntensity: 0.25,
          roughness: 0.45
        })
      );
      m.position.set(f.x, f.y, f.z);
      scene.add(m);
      return { name: f.name, mesh: m, picked: false, respawnAt: 0 };
    });

    // Dynamic Water Touch Ripple Rings
    const rippleGeo = new THREE.RingGeometry(0.25, 0.42, 24);
    const waterRipples: Array<{ mesh: THREE.Mesh; age: number }> = [];
    const spawnWaterRipple = (x: number, y: number, z: number) => {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const rMesh = new THREE.Mesh(rippleGeo, rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(x, y + 0.06, z);
      scene.add(rMesh);
      waterRipples.push({ mesh: rMesh, age: 0 });
    };

    // Block target wireframe box
    const highlightMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.03, 1.03, 1.03),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.75 })
    );
    highlightMesh.visible = false;
    scene.add(highlightMesh);

    // Sandstorm / Crater Ember / Break Particles
    const particleCount = 260;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 40;
      pPositions[i * 3 + 1] = Math.random() * 14;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.22, transparent: true, opacity: 0.6 });
    const weatherParticles = new THREE.Points(pGeo, pMat);
    scene.add(weatherParticles);

    // 6. Player Physics, Survival, Inventory & Missions State
    const playerPos = new THREE.Vector3(0, 5.2, 9);
    const playerVel = new THREE.Vector3(0, 0, 0);
    let yaw = Math.PI; // looking toward Garuda Center from south plaza
    let pitch = -0.05;
    let isGrounded = false;

    const inventory: InventoryCounts = {
      wood_ulin: 8,
      bamboo: 6,
      candi_stone: 4,
      sand_bromo: 2,
      grass_bali: 2,
      stone: 4,
      thatch_roof: 4,
      gold_garuda: 1
    };

    const stats: SurvivalStats = {
      health: 100,
      hunger: 92,
      stamina: 100,
      oxygen: 100,
      temperature: 26,
      isInWater: false,
      isUnderwater: false,
      isNearCampfire: false,
      isInsideShelter: false,
      hasBoatEquipped: false,
      isOnBoat: false,
      isSandstormActive: false
    };

    let unlockedBoatRecipe = false;
    let placedCampfireInBromo = false;
    let builtShelterOrWarmth = false;
    let subakClogsCleared = 0;
    const totalSubakClogs = worldData.subakClogKeys.length;
    const placedBaliAltars = new Set<string>();
    let baliGateUnlocked = false;
    let pearlsCollected = 0;
    let garudaVictoryTriggered = false;

    const collectedCrystals: Record<Exclude<BiomeId, 'garuda_center'>, boolean> = {
      bromo: false,
      raja_ampat: false,
      bali: false,
      kalimantan: false
    };
    const placedGarudaCrystals: Record<Exclude<BiomeId, 'garuda_center'>, boolean> = {
      bromo: false,
      raja_ampat: false,
      bali: false,
      kalimantan: false
    };

    const syncMissionsToUI = () => {
      const missions: BiomeMissionState[] = [
        {
          biomeId: 'bromo',
          title: 'Gunung Bromo',
          biomeLabel: 'Lautan Pasir & Kawah',
          crystalCollected: collectedCrystals.bromo,
          crystalPlacedOnGaruda: placedGarudaCrystals.bromo,
          steps: [
            { id: 'b1', label: 'Buat & pasang Api Unggun (3 Kayu Ulin)', done: placedCampfireInBromo },
            { id: 'b2', label: 'Bangun perlindungan / bertahan dari suhu dingin', done: builtShelterOrWarmth },
            { id: 'b3', label: 'Raih Kristal Api di bibir kawah Bromo', done: collectedCrystals.bromo }
          ]
        },
        {
          biomeId: 'raja_ampat',
          title: 'Kepulauan Raja Ampat',
          biomeLabel: 'Lautan & Pulau Karst',
          crystalCollected: collectedCrystals.raja_ampat,
          crystalPlacedOnGaruda: placedGarudaCrystals.raja_ampat,
          steps: [
            {
              id: 'r1',
              label: `Selami laut & kumpulkan Mutiara Kuno (${pearlsCollected}/3)`,
              done: pearlsCollected >= 3
            },
            { id: 'r2', label: 'Raih Kristal Samudera di dasar karang', done: collectedCrystals.raja_ampat }
          ]
        },
        {
          biomeId: 'bali',
          title: 'Sawah Terasering Bali',
          biomeLabel: 'Lembah Hijau & Pura',
          crystalCollected: collectedCrystals.bali,
          crystalPlacedOnGaruda: placedGarudaCrystals.bali,
          steps: [
            {
              id: 's1',
              label: `Bersihkan lumpur penyumbat saluran Subak (${subakClogsCleared}/${totalSubakClogs})`,
              done: subakClogsCleared >= totalSubakClogs
            },
            {
              id: 's2',
              label: `Susun Batu Candi di 2 Altar Candi Bentar (${placedBaliAltars.size}/2)`,
              done: placedBaliAltars.size >= 2
            },
            { id: 's3', label: 'Masuk gerbang Pura & ambil Kristal Harmoni', done: collectedCrystals.bali }
          ]
        },
        {
          biomeId: 'kalimantan',
          title: 'Hutan Tropis Kalimantan',
          biomeLabel: 'Hutan Lebat & Sungai',
          crystalCollected: collectedCrystals.kalimantan,
          crystalPlacedOnGaruda: placedGarudaCrystals.kalimantan,
          steps: [
            { id: 'k1', label: 'Rakit Perahu Klotok (4 Kayu Ulin)', done: unlockedBoatRecipe },
            { id: 'k2', label: 'Seberangi sungai & hindari hewan buas', done: collectedCrystals.kalimantan }
          ]
        }
      ];

      const allPlaced = Object.values(placedGarudaCrystals).every(Boolean);
      callbacksRef.current.onMissionsUpdate(missions, allPlaced);
    };

    callbacksRef.current.onInventoryUpdate({ ...inventory });
    syncMissionsToUI();

    // Helper: check block solidity for collision
    const isSolidBlock = (x: number, y: number, z: number): boolean => {
      const b = blocks.get(voxelKey(x, y, z));
      if (!b || b === 'water_clear' || b === 'water_subak') return false;
      return true;
    };

    // Raycaster for targeted voxel block
    const raycaster = new THREE.Raycaster();
    raycaster.far = 6.2;
    let currentTarget: { key: string; pos: THREE.Vector3; normal: THREE.Vector3; type: BlockType } | null = null;

    const updateBlockTarget = () => {
      const meshes = Array.from(instancedByType.values());
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const hit = hits[0];
        if (hit.instanceId !== undefined && hit.face) {
          const keys = instanceKeyLookup.get(hit.object);
          const key = keys?.[hit.instanceId];
          if (key) {
            const [bx, by, bz] = parseVoxelKey(key);
            const bType = blocks.get(key);
            if (bType) {
              const normal = hit.face.normal.clone().round();
              currentTarget = {
                key,
                pos: new THREE.Vector3(bx, by, bz),
                normal,
                type: bType
              };
              highlightMesh.position.set(bx, by, bz);
              highlightMesh.visible = true;
              callbacksRef.current.onTargetBlockChange({
                blockType: bType,
                name: BLOCK_DEFINITIONS[bType].name
              });
              return;
            }
          }
        }
      }
      currentTarget = null;
      highlightMesh.visible = false;
      callbacksRef.current.onTargetBlockChange(null);
    };

    const mineTargetedBlock = () => {
      if (!currentTarget) return;
      const def = BLOCK_DEFINITIONS[currentTarget.type];
      if (def.hardness >= 99) {
        callbacksRef.current.onToastMessage('Blok ini tidak dapat ditambang langsung.', 'warn');
        return;
      }

      blocks.delete(currentTarget.key);
      soundEngine.playClickSound();

      // Subak Irrigation Puzzle check!
      if (currentTarget.type === 'mud_clog') {
        subakClogsCleared++;
        // Replace cleared mud clog with flowing clear Subak water!
        blocks.set(currentTarget.key, 'water_subak');
        if (subakClogsCleared >= totalSubakClogs) {
          // Fill the rest of the dry Bali terrace canal with flowing Subak water!
          for (let x = -28; x <= -20; x++) {
            for (let z = 18; z <= 26; z++) {
              const k = voxelKey(x, 4, z);
              if (blocks.get(k) === 'candi_stone') {
                blocks.set(k, 'water_subak');
              }
              const k5 = voxelKey(x, 5, z);
              if (blocks.get(k5) === 'candi_stone') {
                blocks.set(k5, 'water_subak');
              }
            }
          }
          soundEngine.playChime();
          callbacksRef.current.onToastMessage(
            'Saluran Irigasi Subak Bali mengalir lancar! Sekarang susun Batu Candi di 2 Altar Candi Bentar.',
            'success'
          );
        }
        syncMissionsToUI();
      } else {
        inventory[currentTarget.type] = (inventory[currentTarget.type] || 0) + 1;
        callbacksRef.current.onInventoryUpdate({ ...inventory });
      }

      rebuildVoxelMeshes();
    };

    const placeTargetedBlock = () => {
      if (!currentTarget) return;
      const bType = selectedBlockRef.current;
      if ((inventory[bType] || 0) <= 0) {
        callbacksRef.current.onToastMessage(`Stok ${BLOCK_DEFINITIONS[bType].name} habis! Tambang blok terlebih dahulu.`, 'warn');
        return;
      }

      const tx = Math.round(currentTarget.pos.x + currentTarget.normal.x);
      const ty = Math.round(currentTarget.pos.y + currentTarget.normal.y);
      const tz = Math.round(currentTarget.pos.z + currentTarget.normal.z);

      // Prevent trapping self inside placed block
      if (
        Math.abs(tx - playerPos.x) < 0.7 &&
        Math.abs(tz - playerPos.z) < 0.7 &&
        ty >= Math.floor(playerPos.y) &&
        ty <= Math.ceil(playerPos.y + 1.4)
      ) {
        return;
      }

      blocks.set(voxelKey(tx, ty, tz), bType);
      inventory[bType] -= 1;
      soundEngine.playClickSound();
      callbacksRef.current.onInventoryUpdate({ ...inventory });

      // Check Bali Candi Bentar Altar placement
      if (bType === 'candi_stone') {
        worldData.baliAltarPositions.forEach((altar, idx) => {
          if (tx === altar.x && ty === altar.y && tz === altar.z) {
            placedBaliAltars.add(`altar_${idx}`);
            soundEngine.playChime();
            callbacksRef.current.onToastMessage(`Altar Candi Bentar #${idx + 1} terpasang!`, 'success');
          }
        });
        if (placedBaliAltars.size >= 2 && subakClogsCleared >= totalSubakClogs && !baliGateUnlocked) {
          baliGateUnlocked = true;
          candiSealMesh.visible = false;
          soundEngine.playChime();
          callbacksRef.current.onToastMessage(
            'Gerbang Candi Bentar terbuka! Masuki pura untuk mengambil Kristal Harmoni Bali.',
            'success'
          );
        }
        syncMissionsToUI();
      }

      rebuildVoxelMeshes();
    };

    // Imperative Action Hooks for UI buttons
    actionHooksRef.current = {
      teleportTo: (biome: BiomeId) => {
        const [sx, sy, sz] = BIOME_SPAWN_COORDS[biome];
        playerPos.set(sx, sy, sz);
        playerVel.set(0, 0, 0);
        soundEngine.playTeleportSound();
        const names: Record<BiomeId, string> = {
          garuda_center: 'Alun-Alun Monumen Garuda (Pusat Peta)',
          bromo: 'Bioma Gunung Bromo (Lautan Pasir & Kawah)',
          raja_ampat: 'Bioma Kepulauan Raja Ampat (Pulau Karst & Laut)',
          bali: 'Bioma Sawah Terasering Bali (Subak & Candi Bentar)',
          kalimantan: 'Bioma Hutan Tropis Kalimantan (Rimba & Sungai)'
        };
        callbacksRef.current.onToastMessage(`Berpindah ke ${names[biome]}`, 'info');
      },
      performCraft: (actionType) => {
        if (actionType === 'eat_food') {
          stats.hunger = Math.min(100, stats.hunger + 35);
          stats.health = Math.min(100, stats.health + 15);
          soundEngine.playChime();
          callbacksRef.current.onToastMessage('Menyantap Bekal Nusantara (+35 Lapar, +15 HP)', 'success');
          return;
        }
        if (actionType === 'toggle_boat') {
          if (!unlockedBoatRecipe) {
            callbacksRef.current.onToastMessage('Rakit Perahu Klotok dulu menggunakan 4 Kayu Ulin!', 'warn');
            return;
          }
          stats.hasBoatEquipped = !stats.hasBoatEquipped;
          callbacksRef.current.onToastMessage(
            stats.hasBoatEquipped ? 'Perahu Klotok disiapkan untuk melintasi air.' : 'Perahu Klotok disimpan.',
            'info'
          );
          return;
        }
        if (actionType === 'craft_campfire') {
          if ((inventory.wood_ulin || 0) < 3) {
            callbacksRef.current.onToastMessage('Butuh 3 Kayu Ulin Nusantara untuk membuat Api Unggun!', 'warn');
            return;
          }
          inventory.wood_ulin -= 3;
          const fx = Math.round(playerPos.x + Math.sin(yaw) * -2);
          const fz = Math.round(playerPos.z + Math.cos(yaw) * -2);
          // Find ground height at fx, fz
          let fy = Math.floor(playerPos.y);
          for (let y = Math.floor(playerPos.y + 4); y >= -3; y--) {
            if (isSolidBlock(fx, y, fz)) {
              fy = y + 1;
              break;
            }
          }
          const fireMesh = createCampfireMesh();
          fireMesh.position.set(fx, fy - 0.5, fz);
          scene.add(fireMesh);
          campfires.push({ x: fx, y: fy, z: fz, mesh: fireMesh });
          if (getBiomeAt(fx, fz) === 'bromo') {
            placedCampfireInBromo = true;
            builtShelterOrWarmth = true;
          }
          soundEngine.playChime();
          callbacksRef.current.onInventoryUpdate({ ...inventory });
          syncMissionsToUI();
          callbacksRef.current.onToastMessage('Api Unggun menyala! Tubuh Anda kini hangat & terlindung.', 'success');
          return;
        }
        if (actionType === 'craft_boat') {
          if ((inventory.wood_ulin || 0) < 4) {
            callbacksRef.current.onToastMessage('Butuh 4 Kayu Ulin Nusantara untuk merakit Perahu Klotok!', 'warn');
            return;
          }
          inventory.wood_ulin -= 4;
          unlockedBoatRecipe = true;
          stats.hasBoatEquipped = true;
          soundEngine.playChime();
          callbacksRef.current.onInventoryUpdate({ ...inventory });
          syncMissionsToUI();
          callbacksRef.current.onToastMessage(
            'Perahu Klotok berhasil dirakit! Meluncurlah cepat menyeberangi sungai Kalimantan.',
            'success'
          );
          return;
        }
        if (actionType === 'build_bamboo_bridge' || actionType === 'build_rumah_adat') {
          const woodNeed = actionType === 'build_bamboo_bridge' ? 2 : 6;
          const bambooNeed = 4;
          if ((inventory.wood_ulin || 0) < woodNeed || (inventory.bamboo || 0) < bambooNeed) {
            callbacksRef.current.onToastMessage(
              `Butuh ${woodNeed} Kayu Ulin & ${bambooNeed} Bambu Anyam untuk membangun struktur ini!`,
              'warn'
            );
            return;
          }
          inventory.wood_ulin -= woodNeed;
          inventory.bamboo -= bambooNeed;

          const dirX = -Math.sin(yaw);
          const dirZ = -Math.cos(yaw);
          const baseGroundY = Math.round(playerPos.y - 1);
          const placed = buildTraditionalStructureBlocks(
            actionType,
            playerPos.x,
            baseGroundY,
            playerPos.z,
            dirX,
            dirZ
          );
          placed.forEach((b) => {
            blocks.set(voxelKey(b.x, b.y, b.z), b.type);
          });
          if (actionType === 'build_rumah_adat' && getBiomeAt(playerPos.x, playerPos.z) === 'bromo') {
            builtShelterOrWarmth = true;
          }
          rebuildVoxelMeshes();
          soundEngine.playChime();
          callbacksRef.current.onInventoryUpdate({ ...inventory });
          syncMissionsToUI();
          callbacksRef.current.onToastMessage(
            actionType === 'build_bamboo_bridge'
              ? 'Jembatan Bambu Nusantara selesai dibangun di depan Anda!'
              : 'Rumah Adat Nusantara berdiri kokoh sebagai tempat berlindung!',
            'success'
          );
        }
      },
      mineTarget: mineTargetedBlock,
      placeTarget: placeTargetedBlock,
      jump: () => {
        if (isGrounded || stats.isInWater) {
          playerVel.y = stats.isInWater ? 5.5 : 8.2;
          isGrounded = false;
        }
      },
      interact: () => {
        // 1. Check nearby Tropical Fruit to pick!
        let pickedFruit = false;
        for (const fruit of tropicalFruits) {
          if (!fruit.picked && playerPos.distanceTo(fruit.mesh.position) < 4.5) {
            fruit.picked = true;
            fruit.mesh.visible = false;
            fruit.respawnAt = clock.getElapsedTime() + 18;
            stats.hunger = Math.min(100, stats.hunger + 22);
            stats.health = Math.min(100, stats.health + 12);
            soundEngine.playFruitPickSound();
            callbacksRef.current.onToastMessage(
              `Memetik ${fruit.name}! (+22 Lapar, +12 Kesehatan)`,
              'success'
            );
            pickedFruit = true;
            break;
          }
        }
        if (pickedFruit) return;

        // 2. Check Water Touch (in water or targeting water block)
        if (stats.isInWater || currentTarget?.type === 'water_subak' || currentTarget?.type === 'water_clear') {
          const activeBiome = getBiomeAt(playerPos.x, playerPos.z);
          const rx = currentTarget ? currentTarget.pos.x : playerPos.x - Math.sin(yaw) * 1.5;
          const ry = currentTarget ? currentTarget.pos.y + 0.5 : (activeBiome === 'raja_ampat' ? 1.45 : 0.85);
          const rz = currentTarget ? currentTarget.pos.z : playerPos.z - Math.cos(yaw) * 1.5;
          spawnWaterRipple(rx, ry, rz);
          soundEngine.playWaterTouchSound();
          callbacksRef.current.onToastMessage('Menyentuh air jernih — riak gelombang & percikan aktif.', 'info');
          return;
        }

        // 3. Check Foliage / Plant Touch
        if (currentTarget && (currentTarget.type === 'leaves_tropical' || currentTarget.type === 'bamboo' || currentTarget.type === 'grass_bali')) {
          soundEngine.playLeafRustleSound();
          callbacksRef.current.onToastMessage(`Menyentuh dedaunan ${BLOCK_DEFINITIONS[currentTarget.type].name}.`, 'info');
          return;
        }

        callbacksRef.current.onToastMessage('Dekati buah tropis, air, atau tanaman lalu tekan E untuk berinteraksi.', 'info');
      }
    };

    // 7. Input Event Listeners (WASD, Mouse Look, Click Mine/Place)
    const keys: Record<string, boolean> = {};
    let isDraggingLook = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let dragDistance = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'Space' && (isGrounded || stats.isInWater)) {
        playerVel.y = stats.isInWater ? 5.2 : 8.2;
        isGrounded = false;
      }
      if (e.code === 'KeyE' && actionHooksRef.current) {
        actionHooksRef.current.interact();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const canvasEl = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      isDraggingLook = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      dragDistance = 0;
      soundEngine.startAudio().catch(() => {});
    };
    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === canvasEl) {
        yaw -= e.movementX * 0.0024;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0022, -Math.PI / 2.2, Math.PI / 2.2);
      } else if (isDraggingLook) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        yaw -= dx * 0.0045;
        pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -Math.PI / 2.2, Math.PI / 2.2);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (dragDistance < 6) {
        if (e.button === 2) {
          placeTargetedBlock();
        } else if (e.button === 0) {
          mineTargetedBlock();
        }
      }
      isDraggingLook = false;
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('contextmenu', onContextMenu);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 8. Main Game Loop with Software-WebGL Pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let uiSyncAccum = 0;
    let targetRayAccum = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Mobile look delta
      if (lookDeltaRef.current.x !== 0 || lookDeltaRef.current.y !== 0) {
        yaw -= lookDeltaRef.current.x * 0.03 * dt * 60;
        pitch = THREE.MathUtils.clamp(pitch - lookDeltaRef.current.y * 0.025 * dt * 60, -Math.PI / 2.2, Math.PI / 2.2);
      }

      const currentBiome = getBiomeAt(playerPos.x, playerPos.z);
      const isNight = timeOfDayRef.current === 'night';

      // Periodic Sandstorm in Bromo every 30s (or steady sand breeze)
      const sandCycle = (elapsed % 32);
      stats.isSandstormActive = currentBiome === 'bromo' && sandCycle > 12 && sandCycle < 24;

      // Update Clear Water Shaders
      rajaWaterMat.uniforms.uTime.value = elapsed;
      rajaWaterMat.uniforms.uFogColor.value.copy(fog.color);
      rajaWaterMat.uniforms.uFogDensity.value = fog.density;

      kaliWaterMat.uniforms.uTime.value = elapsed;
      kaliWaterMat.uniforms.uFogColor.value.copy(fog.color);
      kaliWaterMat.uniforms.uFogDensity.value = fog.density;

      // Smooth Atmospheric Lighting & Biome Fog Transitions
      let targetFogColor = isNight ? skyColorNight : skyColorMorning;
      let targetFogDensity = isNight ? 0.018 : 0.009;

      if (currentBiome === 'bromo' && stats.isSandstormActive) {
        targetFogColor = fogColorSandstorm;
        targetFogDensity = 0.052;
      } else if (currentBiome === 'kalimantan') {
        targetFogColor = isNight ? skyColorNight : fogColorJungle;
        targetFogDensity = isNight ? 0.038 : 0.024;
      }

      fog.color.lerp(targetFogColor, 1 - Math.exp(-3 * dt));
      (scene.background as THREE.Color).copy(fog.color);
      fog.density = THREE.MathUtils.damp(fog.density, targetFogDensity, 3.0, dt);

      const targetSunInt = isNight ? 0.35 : 2.25;
      const targetHemiInt = isNight ? 0.38 : 0.9;
      sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, targetSunInt, 2.5, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, targetHemiInt, 2.5, dt);
      sunDisc.visible = !isNight;
      cloudGroup.position.x = Math.sin(elapsed * 0.03) * 6;
      mooredBoatMesh.position.y = 1.38 + Math.sin(elapsed * 1.6) * 0.06;
      mooredBoatMesh.rotation.z = Math.sin(elapsed * 1.2) * 0.04;

      bromoSmokeCubes.forEach((sc) => {
        const cycle = (elapsed * 1.4 + sc.offset) % 10;
        sc.mesh.position.set(
          -30 + Math.sin(elapsed * 0.8 + sc.offset) * (0.4 + cycle * 0.14),
          8.5 + cycle * 1.35,
          -30 + Math.cos(elapsed * 0.7 + sc.offset) * (0.4 + cycle * 0.12)
        );
        const s = 0.7 + cycle * 0.14;
        sc.mesh.scale.set(s, s, s);
      });

      // Animate floating weather particles around player
      const pAttr = pGeo.attributes.position as THREE.BufferAttribute;
      const arr = pAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const ix = i * 3;
        if (currentBiome === 'bromo' && stats.isSandstormActive) {
          arr[ix] += dt * 11;
          arr[ix + 2] += dt * 4;
        } else {
          arr[ix + 1] += Math.sin(elapsed + i) * dt * 0.45;
        }
        if (arr[ix] > playerPos.x + 22) arr[ix] = playerPos.x - 22;
        if (arr[ix] < playerPos.x - 22) arr[ix] = playerPos.x + 22;
        if (arr[ix + 2] > playerPos.z + 22) arr[ix + 2] = playerPos.z - 22;
        if (arr[ix + 2] < playerPos.z - 22) arr[ix + 2] = playerPos.z + 22;
      }
      pAttr.needsUpdate = true;
      pMat.opacity = currentBiome === 'bromo' && stats.isSandstormActive ? 0.78 : currentBiome === 'kalimantan' ? 0.45 : 0.18;

      // Water detection
      const waterLevel =
        currentBiome === 'raja_ampat' ? 1.45 : currentBiome === 'kalimantan' && playerPos.x + playerPos.z >= 42 ? 0.85 : -99;
      stats.isInWater = waterLevel > -50 && playerPos.y < waterLevel + 0.15;
      stats.isUnderwater = waterLevel > -50 && playerPos.y + 1.35 < waterLevel;
      stats.isOnBoat = stats.isInWater && stats.hasBoatEquipped;

      playerBoatMesh.visible = stats.isOnBoat;
      if (stats.isOnBoat) {
        playerBoatMesh.position.set(playerPos.x, waterLevel - 0.15, playerPos.z);
        playerBoatMesh.rotation.y = yaw + Math.PI;
      }

      // Movement Input Vector
      _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
      _right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

      let moveX = 0;
      let moveZ = 0;
      if (keys['KeyW'] || keys['ArrowUp']) moveZ += 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveZ -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
      if (joystickRef.current.x !== 0 || joystickRef.current.y !== 0) {
        moveX += joystickRef.current.x;
        moveZ += joystickRef.current.y;
      }

      const isSprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && !stats.isInWater && stats.stamina > 5;
      const moveSpeed = stats.isOnBoat ? 10.5 : stats.isInWater ? 4.4 : isSprinting ? 8.6 : 5.8;

      const wishDir = new THREE.Vector3()
        .addScaledVector(_forward, moveZ)
        .addScaledVector(_right, moveX);
      if (wishDir.lengthSq() > 0.001) {
        wishDir.normalize();
        playerVel.x = THREE.MathUtils.damp(playerVel.x, wishDir.x * moveSpeed, 10, dt);
        playerVel.z = THREE.MathUtils.damp(playerVel.z, wishDir.z * moveSpeed, 10, dt);
        if (isSprinting) stats.stamina = Math.max(0, stats.stamina - dt * 14);
      } else {
        playerVel.x = THREE.MathUtils.damp(playerVel.x, 0, 12, dt);
        playerVel.z = THREE.MathUtils.damp(playerVel.z, 0, 12, dt);
        stats.stamina = Math.min(100, stats.stamina + dt * 16);
      }

      // Raja Ampat Ocean Current Push when swimming without a boat
      if (currentBiome === 'raja_ampat' && stats.isInWater && !stats.isOnBoat) {
        playerVel.x += 1.45 * dt;
      }

      // Vertical physics (Gravity vs Swimming vs Boat Buoyancy)
      if (stats.isOnBoat) {
        playerPos.y = THREE.MathUtils.damp(playerPos.y, waterLevel + 0.1, 8, dt);
        playerVel.y = 0;
        isGrounded = true;
      } else if (stats.isInWater) {
        playerVel.y -= 4.5 * dt;
        if (keys['Space']) playerVel.y = 4.2;
        if (keys['ControlLeft'] || keys['KeyC']) playerVel.y = -4.2;
        playerVel.y = THREE.MathUtils.clamp(playerVel.y, -5, 5.5);
      } else {
        playerVel.y -= 21 * dt;
      }

      // Axis-Separated Voxel Collision Resolution
      const nextX = THREE.MathUtils.clamp(playerPos.x + playerVel.x * dt, -42, 42);
      const nextZ = THREE.MathUtils.clamp(playerPos.z + playerVel.z * dt, -42, 42);

      // Check horizontal collisions at feet and torso level
      const collidesAt = (px: number, py: number, pz: number) => {
        const footY = Math.round(py + 0.25);
        const headY = Math.round(py + 1.35);
        for (const ox of [-0.28, 0.28]) {
          for (const oz of [-0.28, 0.28]) {
            if (isSolidBlock(Math.round(px + ox), footY, Math.round(pz + oz))) return true;
            if (isSolidBlock(Math.round(px + ox), headY, Math.round(pz + oz))) return true;
          }
        }
        // Locked Candi Bentar seal collision
        if (!baliGateUnlocked && Math.abs(px - (-28)) < 1.6 && Math.abs(pz - 30.2) < 0.65 && py < 9.5) {
          return true;
        }
        return false;
      };

      if (!collidesAt(nextX, playerPos.y, playerPos.z)) {
        playerPos.x = nextX;
      } else if (!collidesAt(nextX, playerPos.y + 1.05, playerPos.z) && isGrounded) {
        // Auto step-up 1 voxel block smoothly!
        playerPos.x = nextX;
        playerPos.y += 1.02;
      } else {
        playerVel.x = 0;
      }

      if (!collidesAt(playerPos.x, playerPos.y, nextZ)) {
        playerPos.z = nextZ;
      } else if (!collidesAt(playerPos.x, playerPos.y + 1.05, nextZ) && isGrounded) {
        playerPos.z = nextZ;
        playerPos.y += 1.02;
      } else {
        playerVel.z = 0;
      }

      // Vertical floor & ceiling check
      const nextY = playerPos.y + playerVel.y * dt;
      if (playerVel.y <= 0) {
        let highestFloor = -10;
        const checkY = Math.floor(nextY);
        for (const ox of [-0.24, 0.24]) {
          for (const oz of [-0.24, 0.24]) {
            const gx = Math.round(playerPos.x + ox);
            const gz = Math.round(playerPos.z + oz);
            for (let y = checkY + 1; y >= checkY - 1; y--) {
              if (isSolidBlock(gx, y, gz)) {
                highestFloor = Math.max(highestFloor, y + 0.5);
              }
            }
          }
        }
        if (nextY <= highestFloor) {
          playerPos.y = highestFloor;
          playerVel.y = 0;
          isGrounded = true;
        } else {
          playerPos.y = nextY;
          isGrounded = false;
        }
      } else {
        playerPos.y = nextY;
        isGrounded = false;
      }

      // Safety fallback floor
      if (playerPos.y < -4.5) {
        playerPos.y = 6;
        playerVel.y = 0;
      }

      // Sync Camera Smoothly
      const eyeTargetY = playerPos.y + (stats.isOnBoat ? 1.8 : 1.55);
      camera.position.set(playerPos.x, eyeTargetY, playerPos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // 9. Update Dynamic World Actors, Collectibles & Survival Rules
      // Campfire warmth & shelter check
      stats.isNearCampfire = campfires.some(
        (cf) => Math.hypot(cf.x - playerPos.x, cf.z - playerPos.z) < 7.5 && Math.abs(cf.y - playerPos.y) < 4
      );
      // Shelter check: solid block roof above player
      let roofAbove = false;
      for (let ry = 2; ry <= 5; ry++) {
        if (isSolidBlock(Math.round(playerPos.x), Math.round(playerPos.y + ry), Math.round(playerPos.z))) {
          roofAbove = true;
          break;
        }
      }
      stats.isInsideShelter = roofAbove;
      if (currentBiome === 'bromo' && roofAbove) {
        builtShelterOrWarmth = true;
      }

      // Temperature Simulation
      let targetTemp = isNight ? 18 : 28;
      if (currentBiome === 'bromo') {
        targetTemp = isNight ? -14 : stats.isSandstormActive ? 12 : 24;
      } else if (stats.isInWater) {
        targetTemp = 21;
      }
      if (stats.isNearCampfire) targetTemp = 30;
      else if (stats.isInsideShelter) targetTemp = Math.max(targetTemp, 21);

      stats.temperature = THREE.MathUtils.damp(stats.temperature, targetTemp, 0.8, dt);

      // Oxygen Simulation
      if (stats.isUnderwater) {
        stats.oxygen = Math.max(0, stats.oxygen - dt * 6.5);
        if (stats.oxygen <= 0) {
          stats.health = Math.max(0, stats.health - dt * 8);
        }
      } else {
        stats.oxygen = Math.min(100, stats.oxygen + dt * 24);
      }

      // Cold & Hunger Survival Drain
      stats.hunger = Math.max(0, stats.hunger - dt * 0.32);
      if (stats.temperature < 5) {
        stats.health = Math.max(0, stats.health - dt * 2.5);
      } else if (stats.hunger > 70 && stats.health < 100 && !stats.isUnderwater) {
        stats.health = Math.min(100, stats.health + dt * 1.5);
      }
      if (stats.health <= 0) {
        // Respawn gently at Garuda Center Plaza with restored stats
        playerPos.set(0, 5.5, 9);
        stats.health = 100;
        stats.hunger = 80;
        stats.oxygen = 100;
        callbacksRef.current.onToastMessage('Energi habis! Anda kembali ke Alun-Alun Monumen Garuda.', 'warn');
      }

      // Animate & Collect Crystals
      crystalMeshes.forEach((mesh, biomeId) => {
        if (!mesh.visible) return;
        mesh.rotation.y += dt * 1.4;
        mesh.position.y += Math.sin(elapsed * 2.5) * dt * 0.35;
        if (playerPos.distanceTo(mesh.position) < 2.2) {
          if (biomeId === 'bali' && !baliGateUnlocked) return;
          mesh.visible = false;
          collectedCrystals[biomeId] = true;
          soundEngine.playChime();
          syncMissionsToUI();
          callbacksRef.current.onToastMessage(
            `Kristal Nusantara (${biomeId.toUpperCase()}) ditemukan! Bawa ke Monumen Garuda di pusat peta.`,
            'success'
          );
        }
      });

      // Collect Ancient Pearls in Raja Ampat
      pearlMeshes.forEach((pearl) => {
        if (pearl.collected) return;
        pearl.mesh.rotation.y += dt * 1.1;
        if (playerPos.distanceTo(pearl.mesh.position) < 2.3) {
          pearl.collected = true;
          pearl.mesh.visible = false;
          pearlsCollected++;
          soundEngine.playChime();
          syncMissionsToUI();
          callbacksRef.current.onToastMessage(`Mutiara Kuno ditemukan! (${pearlsCollected}/3)`, 'success');
        }
      });

      // Patrol Sharks & Jellyfish in Raja Ampat
      sharkActors.forEach((s) => {
        const ang = elapsed * 0.65 + s.phase;
        s.mesh.position.set(
          s.centerX + Math.cos(ang) * s.radius,
          s.y + Math.sin(elapsed * 1.4 + s.phase) * 0.25,
          s.centerZ + Math.sin(ang) * s.radius
        );
        s.mesh.rotation.y = -ang;
        if (playerPos.distanceTo(s.mesh.position) < 1.8 && !stats.isOnBoat) {
          stats.health = Math.max(0, stats.health - dt * 18);
        }
      });
      jellyActors.forEach((j) => {
        j.mesh.position.y = j.basePos.y + Math.sin(elapsed * 1.8 + j.phase) * 0.6;
        if (playerPos.distanceTo(j.mesh.position) < 1.6 && !stats.isOnBoat) {
          stats.health = Math.max(0, stats.health - dt * 14);
        }
      });

      // Patrol Kalimantan Wild Beasts (faster at night!)
      beastActors.forEach((b) => {
        const speed = isNight ? 1.6 : 0.75;
        const patrolAng = elapsed * speed + b.phase;
        b.mesh.position.set(
          b.homePos.x + Math.cos(patrolAng) * 4.5,
          b.homePos.y,
          b.homePos.z + Math.sin(patrolAng) * 4.5
        );
        b.mesh.rotation.y = -patrolAng;
        if (playerPos.distanceTo(b.mesh.position) < 1.75 && !stats.isOnBoat) {
          stats.health = Math.max(0, stats.health - dt * (isNight ? 22 : 10));
        }
      });

      // Garuda Monument Center Crystal Socket Auto-Placement!
      if (currentBiome === 'garuda_center' && playerPos.distanceTo(garudaGroup.position) < 7.5) {
        let newlyPlaced = false;
        (Object.keys(collectedCrystals) as Array<Exclude<BiomeId, 'garuda_center'>>).forEach((bKey) => {
          if (collectedCrystals[bKey] && !placedGarudaCrystals[bKey]) {
            placedGarudaCrystals[bKey] = true;
            newlyPlaced = true;
            const orb = garudaSockets[bKey];
            (orb.material as THREE.MeshStandardMaterial).opacity = 1.0;
            (orb.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.8;
            orb.scale.setScalar(1.35);
          }
        });
        if (newlyPlaced) {
          soundEngine.playChime();
          syncMissionsToUI();
          const totalPlaced = Object.values(placedGarudaCrystals).filter(Boolean).length;
          if (totalPlaced === 4 && !garudaVictoryTriggered) {
            garudaVictoryTriggered = true;
            garudaLight.intensity = 5.5;
            callbacksRef.current.onToastMessage(
              'SELAMAT! Keempat Kristal Nusantara telah menyalakan Monumen Garuda!',
              'success'
            );
          } else {
            callbacksRef.current.onToastMessage(
              `Kristal Nusantara terpasang di Monumen Garuda (${totalPlaced}/4)!`,
              'success'
            );
          }
        }
      }

      // Animate Tropical Fruits & Respawn Timer
      tropicalFruits.forEach((fruit, idx) => {
        if (fruit.picked) {
          if (elapsed >= fruit.respawnAt) {
            fruit.picked = false;
            fruit.mesh.visible = true;
          }
          return;
        }
        fruit.mesh.rotation.y += dt * 1.2;
        fruit.mesh.position.y += Math.sin(elapsed * 2.2 + idx) * dt * 0.15;
      });

      // Animate Water Touch Ripple Rings
      for (let i = waterRipples.length - 1; i >= 0; i--) {
        const rip = waterRipples[i];
        rip.age += dt;
        const s = 1 + rip.age * 4.5;
        rip.mesh.scale.set(s, s, 1);
        (rip.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - rip.age * 0.9);
        if (rip.age >= 1.0) {
          scene.remove(rip.mesh);
          (rip.mesh.material as THREE.Material).dispose();
          waterRipples.splice(i, 1);
        }
      }

      // Rotate Garuda Socket Orbs
      Object.values(garudaSockets).forEach((orb) => {
        orb.rotation.y += dt * 1.5;
        orb.rotation.x += dt * 0.8;
      });

      // Periodic Raycast & UI + Spatial Audio Sync (~10 Hz to avoid React re-render overhead)
      targetRayAccum += dt;
      if (targetRayAccum >= 0.08) {
        targetRayAccum = 0;
        updateBlockTarget();
      }

      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.14) {
        uiSyncAccum = 0;
        callbacksRef.current.onStatsUpdate({ ...stats }, currentBiome);
        soundEngine.updateSpatialHeadPose(
          { x: playerPos.x, y: eyeTargetY, z: playerPos.z },
          { x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) },
          { x: 0, y: 1, z: 0 }
        );
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', onResize);

      boxGeo.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      smokeGeo.dispose();
      smokeMat.dispose();
      fruitGeo.dispose();
      rippleGeo.dispose();
      Object.values(materialLib).forEach((mat) => {
        mat.map?.dispose();
        mat.dispose();
      });
      rajaWaterMat.dispose();
      kaliWaterMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative cursor-crosshair select-none"
      aria-label="Nusantara Craft 3D Voxel World"
    />
  );
};
