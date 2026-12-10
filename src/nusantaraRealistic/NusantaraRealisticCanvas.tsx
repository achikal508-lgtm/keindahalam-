import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  IslandZoneId,
  RealisticPlayerStats,
  RealisticRelicState,
  MiniMapState,
  NearbyInteractable,
  FruitBasketCounts,
  DestinationDistanceInfo,
  TimeOfDayMode,
  WebXRSessionMode,
  VillageDialogueState,
  NUSANTARA_DESTINATIONS,
  NUSANTARA_MISSIONS,
  getDestinationById,
  areAllLocationMissionsComplete
} from './types';
import {
  createIndonesiaArchipelagoBaseMesh,
  isWorldPosOnIndonesiaLand
} from './indonesiaGeo';
import {
  createRealisticSurfaceTextures,
  createGoldenHourSkyDome,
  createRealisticOceanShaderMaterial
} from './realisticTextures';
import {
  WATER_LEVEL_Y,
  DANAU_TOBA_WATER_Y,
  WORLD_MIN_X,
  WORLD_MAX_X,
  WORLD_MIN_Z,
  WORLD_MAX_Z,
  getLocationLocalHeightAt,
  getTerrainHeightAt,
  getWalkableSurfaceHeightAt,
  getIslandZoneAndBiome
} from './realisticTerrain';
import { createFirstPersonHandsRig } from './realisticFirstPersonRig';
import { createNusantaraWorldController } from './realisticLandmarks';
import { createMountableHorseMesh, animateHorseRig } from './realisticHorse';
import { createNusantaraAircraftMesh, animateAircraftRig } from './realisticAircraft';
import {
  createLocationWildlifeSystem,
  DenseForestWildlifeSystem,
  WildlifeSpeciesId
} from './realisticWildlife';
import {
  createLocationVillageSystem,
  LocationVillageSystem
} from './realisticVillage';
import { soundEngine } from '../services/soundEngine';
import type { PlayerCloudDocument } from '../services/firebase';

const _vec3 = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _horseFwd = new THREE.Vector3();
const _planeFwd = new THREE.Vector3();

const _colFogTarget = new THREE.Color();
const _colSunTarget = new THREE.Color();
const _colHemiSkyTarget = new THREE.Color();
const _colHemiGroundTarget = new THREE.Color();
const _colZenithTarget = new THREE.Color();
const _colHorizonTarget = new THREE.Color();
const _colSunGlowTarget = new THREE.Color();

const _cZenithDawn = new THREE.Color(0x3a6ea5);
const _cZenithDay = new THREE.Color(0x1d70b8);
const _cZenithSunset = new THREE.Color(0x28568f);
const _cZenithNight = new THREE.Color(0x102247);

const _cHorizonDawn = new THREE.Color(0xf4b678);
const _cHorizonDay = new THREE.Color(0xa6daf7);
const _cHorizonSunset = new THREE.Color(0xf79d5c);
const _cHorizonNight = new THREE.Color(0x1f3d70);

const _cFogDawn = new THREE.Color(0xdcc39b);
const _cFogDay = new THREE.Color(0xa7d6f2);
const _cFogSunset = new THREE.Color(0xe6be8a);
const _cFogNight = new THREE.Color(0x1a3052);
const _cFogJungle = new THREE.Color(0x4c6b42);
const _cFogSavanna = new THREE.Color(0xdcc292);
const _cFogBromoMist = new THREE.Color(0xcbd5e1);

const NusantaraColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uGoldenTint: { value: 0.85 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uGoldenTint;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = max(tex.rgb, vec3(0.0)) * 1.06;

      float greenDom = clamp((col.g - max(col.r, col.b) * 0.88) * 2.2, 0.0, 1.0);
      col = mix(col, vec3(col.r * 0.96, col.g * 1.06, col.b * 0.94), greenDom * 0.5);

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float highMask = smoothstep(0.55, 1.15, luma) * uGoldenTint;
      col += vec3(0.045, 0.025, -0.01) * highMask;

      float d = length(vUv - 0.5) * 1.414;
      float vig = 1.0 - smoothstep(0.75, 1.42, d) * 0.08;
      col *= vig;

      gl_FragColor = vec4(col, tex.a);
    }
  `
};

interface RelicSpec {
  id: string;
  biome: IslandZoneId;
  name: string;
  locationLabel: string;
  localOffset: [number, number];
  color: string;
}

const RELIC_SPECS: RelicSpec[] = [
  {
    id: 'relic_bali',
    biome: 'bali',
    name: 'Cahaya Subak Lempuyang',
    locationLabel: 'Lempuyang & Jatiluwih · Bali',
    localOffset: [0, 5],
    color: '#fbbf24'
  },
  {
    id: 'relic_sumatera_utara',
    biome: 'sumatera_utara',
    name: 'Sinar Kaldera Toba',
    locationLabel: 'Pulau Samosir · Sumatera Utara',
    localOffset: [-12, -2],
    color: '#10b981'
  },
  {
    id: 'relic_jawa_tengah',
    biome: 'jawa_tengah',
    name: 'Lentera Stupa Borobudur',
    locationLabel: 'Pelataran Borobudur · Jawa Tengah',
    localOffset: [0, 9],
    color: '#a855f7'
  },
  {
    id: 'relic_jawa_timur',
    biome: 'jawa_timur',
    name: 'Bara Kaldera Bromo',
    locationLabel: 'Kawah Gunung Bromo · Jawa Timur',
    localOffset: [-12, 2],
    color: '#fb923c'
  },
  {
    id: 'relic_ntt',
    biome: 'ntt',
    name: 'Cahaya Savana Komodo',
    locationLabel: 'Pulau Padar · Nusa Tenggara Timur',
    localOffset: [4, -4],
    color: '#eab308'
  },
  {
    id: 'relic_kalimantan',
    biome: 'kalimantan',
    name: 'Pusaka Rimba Kapuas',
    locationLabel: 'Rumah Panjang Kapuas · Kalimantan',
    localOffset: [-22, -10],
    color: '#84cc16'
  },
  {
    id: 'relic_sulawesi_selatan',
    biome: 'sulawesi_selatan',
    name: 'Semangat Tongkonan',
    locationLabel: 'Tana Toraja · Sulawesi Selatan',
    localOffset: [0, 8],
    color: '#f43f5e'
  },
  {
    id: 'relic_maluku',
    biome: 'maluku',
    name: 'Mustika Pala Banda',
    locationLabel: 'Banda Neira · Maluku',
    localOffset: [-28, 12],
    color: '#ec4899'
  },
  {
    id: 'relic_papua',
    biome: 'papua',
    name: 'Cahaya Cenderawasih',
    locationLabel: 'Lembah Baliem & Raja Ampat · Papua',
    localOffset: [-4, 8],
    color: '#22d3ee'
  }
];

function buildInitialRelics(): RealisticRelicState[] {
  return RELIC_SPECS.map((spec) => {
    const dest = getDestinationById(spec.biome);
    const [lx, lz] = spec.localOffset;
    const gy = Math.max(WATER_LEVEL_Y + 0.6, getLocationLocalHeightAt(spec.biome, lx, lz));
    return {
      id: spec.id,
      biome: spec.biome,
      name: spec.name,
      locationLabel: spec.locationLabel,
      position: [dest.position[0] + lx, gy + 1.35, dest.position[1] + lz],
      collected: false,
      color: spec.color
    };
  });
}

export interface PlayerExplorationEvent {
  addScore?: number;
  addItemId?: string;
  completeMissionId?: string;
  position: { x: number; y: number; z: number };
}

interface NusantaraRealisticCanvasProps {
  timeOfDayMode: TimeOfDayMode;
  teleportTarget: { biome: IslandZoneId; mode: 'boat' | 'plane'; nonce: number } | null;
  navigateTarget: { biome: IslandZoneId; nonce: number } | null;
  activeDestinationId: IslandZoneId | null;
  triggerInteract: number;
  triggerKrisPulse: number;
  triggerEatFruit: number;
  triggerCallHorse: number;
  triggerCallPinisi: number;
  triggerCallPlane: number;
  triggerToggleHorseView: number;
  savedProgress?: PlayerCloudDocument | null;
  restoreNonce?: number;
  onBindXRStarter?: (starter: (mode: 'vr' | 'ar') => void) => void;
  onStatsUpdate: (stats: RealisticPlayerStats) => void;
  onMiniMapUpdate: (miniMap: MiniMapState) => void;
  onDistancesUpdate: (distances: DestinationDistanceInfo[]) => void;
  onNearbyChange: (nearby: NearbyInteractable | null) => void;
  onBasketUpdate: (basket: FruitBasketCounts) => void;
  onRelicsUpdate: (relics: RealisticRelicState[], portalAwakened: boolean) => void;
  onPlayerEvent?: (ev: PlayerExplorationEvent) => void;
  onPositionSync?: (pos: { x: number; y: number; z: number }) => void;
  onOpenJourneyMap?: () => void;
  villageDialogueNpcId?: string | null;
  onVillageDialogueChange?: (dialogue: VillageDialogueState | null) => void;
  currentScore?: number;
  onBindShopActions?: (actions: {
    buyItem: (npcId: string, itemId: string) => void;
    sellFruit: (fruitType: keyof FruitBasketCounts) => void;
  }) => void;
  onToast: (message: string, tone?: 'info' | 'success' | 'warn') => void;
}

const COMPASS_DIRECTIONS = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
function bearingToText(dx: number, dz: number): string {
  const rad = Math.atan2(dx, -dz);
  const deg = ((Math.round((rad * 180) / Math.PI) % 360) + 360) % 360;
  return COMPASS_DIRECTIONS[Math.round(deg / 45) % 8];
}

function getTimeLabelFromPhase(phase: number): string {
  if (phase < 0.22) return 'Fajar / Pagi';
  if (phase < 0.54) return 'Siang Cerah';
  if (phase < 0.74) return 'Sore / Golden Hour';
  return 'Malam Berbintang';
}

export const NusantaraRealisticCanvas: React.FC<NusantaraRealisticCanvasProps> = ({
  timeOfDayMode,
  teleportTarget,
  navigateTarget,
  activeDestinationId,
  triggerInteract,
  triggerKrisPulse,
  triggerEatFruit,
  triggerCallHorse,
  triggerCallPinisi,
  triggerCallPlane,
  triggerToggleHorseView,
  savedProgress = null,
  restoreNonce = 0,
  onBindXRStarter,
  onStatsUpdate,
  onMiniMapUpdate,
  onDistancesUpdate,
  onNearbyChange,
  onBasketUpdate,
  onRelicsUpdate,
  onPlayerEvent,
  onPositionSync,
  onOpenJourneyMap,
  villageDialogueNpcId = null,
  onVillageDialogueChange,
  currentScore = 0,
  onBindShopActions,
  onToast
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const scoreRef = useRef<number>(currentScore);
  useEffect(() => {
    scoreRef.current = currentScore;
  }, [currentScore]);

  const timeModeRef = useRef<TimeOfDayMode>(timeOfDayMode);
  useEffect(() => {
    timeModeRef.current = timeOfDayMode;
  }, [timeOfDayMode]);

  const activeDestinationRef = useRef(activeDestinationId);
  useEffect(() => {
    activeDestinationRef.current = activeDestinationId;
  }, [activeDestinationId]);

  const dialogueNpcIdRef = useRef<string | null>(villageDialogueNpcId);
  useEffect(() => {
    dialogueNpcIdRef.current = villageDialogueNpcId;
  }, [villageDialogueNpcId]);

  const savedProgressRef = useRef(savedProgress);
  useEffect(() => {
    savedProgressRef.current = savedProgress;
  }, [savedProgress]);

  const callbacksRef = useRef({
    onBindXRStarter,
    onBindShopActions,
    onStatsUpdate,
    onMiniMapUpdate,
    onDistancesUpdate,
    onNearbyChange,
    onBasketUpdate,
    onRelicsUpdate,
    onPlayerEvent,
    onPositionSync,
    onOpenJourneyMap,
    onVillageDialogueChange,
    onToast
  });
  useEffect(() => {
    callbacksRef.current = {
      onBindXRStarter,
      onBindShopActions,
      onStatsUpdate,
      onMiniMapUpdate,
      onDistancesUpdate,
      onNearbyChange,
      onBasketUpdate,
      onRelicsUpdate,
      onPlayerEvent,
      onPositionSync,
      onOpenJourneyMap,
      onVillageDialogueChange,
      onToast
    };
  }, [
    onBindXRStarter,
    onBindShopActions,
    onStatsUpdate,
    onMiniMapUpdate,
    onDistancesUpdate,
    onNearbyChange,
    onBasketUpdate,
    onRelicsUpdate,
    onPlayerEvent,
    onPositionSync,
    onOpenJourneyMap,
    onVillageDialogueChange,
    onToast
  ]);

  const imperativeRef = useRef<{
    teleportTo: (island: IslandZoneId, mode: 'boat' | 'plane') => void;
    faceDestination: (island: IslandZoneId) => void;
    interact: () => void;
    krisPulse: () => void;
    eatFruit: () => void;
    callHorse: () => void;
    callPinisi: () => void;
    callPlane: () => void;
    toggleHorseView: () => void;
    buyShopItem: (npcId: string, itemId: string) => void;
    sellFruitToVendor: (fruitType: keyof FruitBasketCounts) => void;
    applySavedProgress: (doc: PlayerCloudDocument, shouldMovePlayer: boolean) => void;
    startXRSession: (mode: 'vr' | 'ar') => void;
  } | null>(null);

  const lastAppliedRestoreNonceRef = useRef(0);
  const lastTeleportNonceRef = useRef(0);
  const lastNavigateNonceRef = useRef(0);

  useEffect(() => {
    if (savedProgress && restoreNonce > 0 && imperativeRef.current) {
      const shouldMovePlayer = restoreNonce > lastAppliedRestoreNonceRef.current;
      if (shouldMovePlayer) {
        lastAppliedRestoreNonceRef.current = restoreNonce;
      }
      imperativeRef.current.applySavedProgress(savedProgress, shouldMovePlayer);
    }
  }, [savedProgress, restoreNonce]);

  useEffect(() => {
    if (teleportTarget && teleportTarget.nonce > lastTeleportNonceRef.current && imperativeRef.current) {
      lastTeleportNonceRef.current = teleportTarget.nonce;
      imperativeRef.current.teleportTo(teleportTarget.biome, teleportTarget.mode);
    }
  }, [teleportTarget]);

  useEffect(() => {
    if (navigateTarget && navigateTarget.nonce > lastNavigateNonceRef.current && imperativeRef.current) {
      lastNavigateNonceRef.current = navigateTarget.nonce;
      imperativeRef.current.faceDestination(navigateTarget.biome);
    }
  }, [navigateTarget]);

  useEffect(() => {
    if (triggerInteract > 0 && imperativeRef.current) imperativeRef.current.interact();
  }, [triggerInteract]);

  useEffect(() => {
    if (triggerKrisPulse > 0 && imperativeRef.current) imperativeRef.current.krisPulse();
  }, [triggerKrisPulse]);

  useEffect(() => {
    if (triggerEatFruit > 0 && imperativeRef.current) imperativeRef.current.eatFruit();
  }, [triggerEatFruit]);

  useEffect(() => {
    if (triggerCallHorse > 0 && imperativeRef.current) imperativeRef.current.callHorse();
  }, [triggerCallHorse]);

  useEffect(() => {
    if (triggerCallPinisi > 0 && imperativeRef.current) imperativeRef.current.callPinisi();
  }, [triggerCallPinisi]);

  useEffect(() => {
    if (triggerCallPlane > 0 && imperativeRef.current) imperativeRef.current.callPlane();
  }, [triggerCallPlane]);

  useEffect(() => {
    if (triggerToggleHorseView > 0 && imperativeRef.current) imperativeRef.current.toggleHorseView();
  }, [triggerToggleHorseView]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.xr.enabled = true;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0xe6be8a, 0.00085);
    scene.fog = fog;
    scene.background = fog.color.clone();

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // PlayerRig supports seamless Screen + WebXR VR/AR locomotion
    const playerRig = new THREE.Group();
    scene.add(playerRig);

    const camera = new THREE.PerspectiveCamera(68, width / height, 0.08, 3600);
    playerRig.add(camera);

    const skyMat = createGoldenHourSkyDome();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2800, 32, 18), skyMat);
    scene.add(skyDome);

    const hemiLight = new THREE.HemisphereLight(0xc2e2ff, 0x3b4d2a, 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffdfb0, 2.35);
    sunLight.position.set(-28, 36, -92);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
    sunLight.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 260;
    const shadowBound = 68;
    sunLight.shadow.camera.left = -shadowBound;
    sunLight.shadow.camera.right = shadowBound;
    sunLight.shadow.camera.top = shadowBound;
    sunLight.shadow.camera.bottom = -shadowBound;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.82);
    rimLight.position.set(35, 22, 48);
    scene.add(rimLight);

    const explorerLight = new THREE.PointLight(0xffe8c2, 0.4, 24, 1.3);
    scene.add(explorerLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createRealisticSurfaceTextures(maxAniso);

    // Real GeoJSON Natural Earth Indonesian Archipelago Base Mesh (all 264 islands across 3,310m)
    const archipelagoBaseGroup = createIndonesiaArchipelagoBaseMesh(WATER_LEVEL_Y);
    scene.add(archipelagoBaseGroup);

    // Wide Indonesian Ocean Surface covering Sabang -> Merauke
    const oceanMat = createRealisticOceanShaderMaterial();
    const oceanGeo = new THREE.PlaneGeometry(3900, 1950, 96, 96);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(0, WATER_LEVEL_Y, 0);
    scene.add(oceanMesh);

    const relics: RealisticRelicState[] = buildInitialRelics();

    // World Controller: loads ONE active location at a time (starting with Bali)
    const worldController = createNusantaraWorldController(scene, {
      stonePathMap: textures.stonePath.map,
      stonePathBump: textures.stonePath.bumpMap,
      terrainDetailBump: textures.terrainDetailBump,
      candiMap: textures.candiStone.map,
      candiBump: textures.candiStone.bumpMap,
      rattanMap: textures.rattan.map,
      barkMap: textures.bark,
      palmBark: textures.palmBark,
      rainforestBark: textures.rainforestBark,
      rainforestFloor: textures.rainforestFloor,
      leafClusterMap: textures.leafClusterMap,
      fernFrondMap: textures.fernFrondMap,
      wildGrassMap: textures.wildGrassMap,
      pollenGlowMap: textures.pollenGlowMap
    });
    worldController.loadLocation('bali', relics);

    let currentLoadedLocation: IslandZoneId = 'bali';
    let wildlifeSystem: DenseForestWildlifeSystem = createLocationWildlifeSystem('bali', scene);
    let villageSystem: LocationVillageSystem = createLocationVillageSystem('bali', scene, {
      barkMap: textures.bark,
      rattanMap: textures.rattan.map
    });

    // Mountable Kuda Nusantara (initially at Jawa Timur Bromo Tengger or summoned via [H])
    const jatimDest = getDestinationById('jawa_timur');
    const horseRig = createMountableHorseMesh();
    const horsePos = new THREE.Vector3(
      jatimDest.position[0] + 34,
      WATER_LEVEL_Y + 2.2,
      jatimDest.position[1] + 20
    );
    let horseYaw = Math.PI / 2;
    horseRig.rootGroup.position.copy(horsePos);
    horseRig.rootGroup.rotation.y = horseYaw;
    scene.add(horseRig.rootGroup);

    // Flyable Amphibious Pesawat Perintis Nusantara (initially parked at Bali airstrip)
    const baliDest = getDestinationById('bali');
    const aircraftRig = createNusantaraAircraftMesh();
    const planePos = new THREE.Vector3(
      baliDest.airstripPosition[0],
      Math.max(WATER_LEVEL_Y + 0.25, getLocationLocalHeightAt('bali', baliDest.airstripPosition[0] - baliDest.position[0], baliDest.airstripPosition[1] - baliDest.position[1])),
      baliDest.airstripPosition[1]
    );
    let planeYaw = -Math.PI * 0.25;
    let planeSpeed = 0;
    let planeVertSpeed = 0;
    let planeBank = 0;
    let planePitch = 0;
    aircraftRig.root.position.copy(planePos);
    aircraftRig.root.rotation.y = planeYaw;
    scene.add(aircraftRig.root);

    // First-person hands rig + Keris Pusaka (locked in warangka sheath until 9 missions complete)
    const fpRig = createFirstPersonHandsRig({
      rattanMap: textures.rattan.map,
      rattanBump: textures.rattan.bumpMap,
      krisPamorMap: textures.krisPamor
    });
    let kerisUnlocked = areAllLocationMissionsComplete(savedProgressRef.current?.completedMissions || []);
    fpRig.setKerisUnlocked(kerisUnlocked);
    camera.add(fpRig.rootGroup);

    let composer: EffectComposer | null = null;
    let colorGradePass: ShaderPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.22,
        0.52,
        1.02
      );
      composer.addPass(bloomPass);
      colorGradePass = new ShaderPass(NusantaraColorGradingShader);
      composer.addPass(colorGradePass);
      composer.addPass(new OutputPass());
      renderer.compile(scene, camera);
    }

    // Player initial spawn: Bali Trailhead overlooking Candi Bentar Lempuyang
    const spawnX = baliDest.trailheadPosition[0];
    const spawnZ = baliDest.trailheadPosition[1];
    const playerPos = new THREE.Vector3(
      spawnX,
      Math.max(WATER_LEVEL_Y + 0.8, getWalkableSurfaceHeightAt(spawnX, spawnZ)) + 1.68,
      spawnZ
    );
    let velY = 0;
    let isGrounded = true;
    let yaw = 0.02;
    let pitch = -0.04;
    let isSailingBoat = false;
    let isRidingHorse = false;
    let isFlyingPlane = false;
    let horseViewMode: 'first_person' | 'third_person' = 'first_person';
    let horseGaitPhase = 0;
    let horseSpeedCurrent = 0;
    let hoofbeatTimer = 0;
    let health = 100;
    let stamina = 100;
    let oxygen = 100;
    let krisPulseAnim = 0;
    let basketDipAnim = 0;
    let portalAwakened = false;
    let tigerWarnCooldown = 0;
    const completedMissionSet = new Set<string>(savedProgressRef.current?.completedMissions || []);
    const observedSpecies = new Set<WildlifeSpeciesId>();
    const spokenVillagers = new Set<string>();
    let activeDialogueNpcId: string | null = null;

    // WebXR State (VR & AR)
    let vrSupported = false;
    let arSupported = false;
    let activeXrSession: XRSession | null = null;
    let activeXrMode: WebXRSessionMode = 'none';

    if (typeof navigator !== 'undefined' && navigator.xr) {
      navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
        vrSupported = ok;
      }).catch(() => {});
      navigator.xr.isSessionSupported('immersive-ar').then((ok) => {
        arSupported = ok;
      }).catch(() => {});
    }

    const restoreNonArVisuals = () => {
      skyDome.visible = true;
      archipelagoBaseGroup.visible = true;
      oceanMesh.visible = true;
      scene.fog = fog;
      scene.background = fog.color;
    };

    const activateLocation = (nextLoc: IslandZoneId, showToastMsg = false) => {
      if (nextLoc === currentLoadedLocation) return;
      currentLoadedLocation = nextLoc;
      worldController.loadLocation(nextLoc, relics);
      wildlifeSystem.dispose();
      wildlifeSystem = createLocationWildlifeSystem(nextLoc, scene);
      villageSystem.dispose();
      villageSystem = createLocationVillageSystem(nextLoc, scene, {
        barkMap: textures.bark,
        rattanMap: textures.rattan.map
      });
      activeDialogueNpcId = null;
      callbacksRef.current.onVillageDialogueChange?.(null);

      const dest = getDestinationById(nextLoc);
      oceanMat.uniforms.uActiveIslandXZ.value.set(dest.position[0], dest.position[1]);
      if (showToastMsg) {
        callbacksRef.current.onToast(`Memasuki wilayah ${dest.shortName} · ${dest.weatherLabel}`, 'info');
      }
    };

    const emitMissionCheck = (missionId: string, addScore = 0, addItemId?: string) => {
      const wasNew = !completedMissionSet.has(missionId);
      if (wasNew) completedMissionSet.add(missionId);

      const shouldUnlockKerisNow = !kerisUnlocked && areAllLocationMissionsComplete(Array.from(completedMissionSet));
      if (shouldUnlockKerisNow) {
        kerisUnlocked = true;
        fpRig.setKerisUnlocked(true);
        soundEngine.playChime();
        callbacksRef.current.onToast(
          'Selamat! Seluruh 9 Misi Nusantara selesai — Keris Pusaka kini Terbuka!',
          'success'
        );
      }

      if (wasNew || addScore > 0 || addItemId || shouldUnlockKerisNow) {
        callbacksRef.current.onPlayerEvent?.({
          addScore,
          addItemId: shouldUnlockKerisNow ? 'keris_pusaka' : addItemId,
          completeMissionId: wasNew ? missionId : undefined,
          position: {
            x: Number(playerPos.x.toFixed(2)),
            y: Number(playerPos.y.toFixed(2)),
            z: Number(playerPos.z.toFixed(2))
          }
        });
      }
    };

    const basket: FruitBasketCounts = {
      salak: 2,
      manggis: 2,
      rambutan: 2,
      mangga: 1,
      pisang: 0,
      durian: 0,
      nangka: 0
    };

    let hasPlayerMovedManually = false;

    const keys: Record<string, boolean> = {};
    let isDragging = false;
    let prevPointerX = 0;
    let prevPointerY = 0;

    callbacksRef.current.onBasketUpdate({ ...basket });
    callbacksRef.current.onRelicsUpdate(relics.map((r) => ({ ...r })), false);

    const clearAllKeys = () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
      isDragging = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA') return;

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (activeEl && activeEl.tagName === 'BUTTON') {
        activeEl.blur();
      }

      keys[e.code] = true;
      if (e.code === 'KeyE') {
        imperativeRef.current?.interact();
      } else if (e.code === 'KeyF') {
        imperativeRef.current?.krisPulse();
      } else if (e.code === 'KeyH') {
        imperativeRef.current?.callHorse();
      } else if (e.code === 'KeyB') {
        imperativeRef.current?.callPinisi();
      } else if (e.code === 'KeyP') {
        imperativeRef.current?.callPlane();
      } else if (e.code === 'KeyV') {
        imperativeRef.current?.toggleHorseView();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && activeEl.tagName === 'BUTTON') activeEl.blur();
        if (activeEl?.tagName !== 'INPUT' && activeEl?.tagName !== 'TEXTAREA') e.preventDefault();
      }
      keys[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && activeEl.tagName === 'BUTTON') activeEl.blur();
      soundEngine.startAudio();
      isDragging = true;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      try {
        renderer.domElement.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (renderer.xr.isPresenting) return;
      if (document.pointerLockElement === renderer.domElement) {
        yaw -= e.movementX * 0.0024;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0022, -1.35, 1.35);
        return;
      }
      if (!isDragging) return;
      const dx = e.clientX - prevPointerX;
      const dy = e.clientY - prevPointerY;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      yaw -= dx * 0.0048;
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.35, 1.35);
    };

    const onPointerUp = (e?: PointerEvent) => {
      isDragging = false;
      if (e) {
        try {
          if (renderer.domElement.hasPointerCapture?.(e.pointerId)) {
            renderer.domElement.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
      }
    };
    const onDoubleClick = () => {
      if (!renderer.xr.isPresenting) {
        renderer.domElement.requestPointerLock?.();
      }
    };

    const onResize = () => {
      if (renderer.xr.isPresenting) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('blur', clearAllKeys);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    const clock = new THREE.Clock();

    const getCurrentPos = () => ({
      x: Number(playerPos.x.toFixed(2)),
      y: Number(playerPos.y.toFixed(2)),
      z: Number(playerPos.z.toFixed(2))
    });

    const applySavedState = (docData: PlayerCloudDocument, shouldMovePlayer: boolean) => {
      const itemsSet = new Set(docData.collectedItems || []);
      relics.forEach((r) => {
        const isDone = itemsSet.has(r.id);
        r.collected = isDone;
        const rm = worldController.relicMeshes.get(r.id);
        if (rm) rm.visible = !isDone;
      });
      worldController.fruits.forEach((f) => {
        const isDone = itemsSet.has(f.id);
        f.collected = isDone;
        f.mesh.visible = !isDone;
      });

      completedMissionSet.clear();
      (docData.completedMissions || []).forEach((m) => completedMissionSet.add(m));

      kerisUnlocked = areAllLocationMissionsComplete(Array.from(completedMissionSet));
      fpRig.setKerisUnlocked(kerisUnlocked);
      portalAwakened = kerisUnlocked && completedMissionSet.has('misi_bali');

      observedSpecies.clear();
      ([
        'orangutan',
        'sumatran_tiger',
        'gajah_sumatera',
        'bekantan',
        'jalak_bali',
        'elang_jawa',
        'banteng_jawa',
        'anoa',
        'kakatua_maluku',
        'kasuari',
        'cenderawasih',
        'rangkong',
        'rusa_timor',
        'komodo'
      ] as WildlifeSpeciesId[]).forEach((sp) => {
        if (itemsSet.has(`wildlife_${sp}`)) observedSpecies.add(sp);
      });
      spokenVillagers.clear();
      itemsSet.forEach((itemId) => {
        if (itemId.startsWith('npc_talk_')) {
          spokenVillagers.add(itemId.replace('npc_talk_', ''));
        }
      });
      callbacksRef.current.onRelicsUpdate(relics.map((r) => ({ ...r })), portalAwakened);

      if (shouldMovePlayer && !hasPlayerMovedManually && docData.lastPosition) {
        let lx = THREE.MathUtils.clamp(docData.lastPosition.x, WORLD_MIN_X + 10, WORLD_MAX_X - 10);
        let lz = THREE.MathUtils.clamp(docData.lastPosition.z, WORLD_MIN_Z + 10, WORLD_MAX_Z - 10);

        const nearestZoneInfo = getIslandZoneAndBiome(lx, lz);
        const nearestDest = getDestinationById(nearestZoneInfo.activeZone);
        const distNearest = Math.hypot(lx - nearestDest.position[0], lz - nearestDest.position[1]);

        // Migrate legacy coordinates safely onto Bali GeoJSON trailhead
        if (!isWorldPosOnIndonesiaLand(lx, lz) && distNearest > 115) {
          lx = spawnX;
          lz = spawnZ;
        }

        const resolvedZone = getIslandZoneAndBiome(lx, lz).activeZone;
        activateLocation(resolvedZone, false);

        const terrainCheck = getWalkableSurfaceHeightAt(lx, lz);
        const minStandY = Math.max(WATER_LEVEL_Y + 0.85, terrainCheck) + 1.68;
        const ly = Math.hypot(lx - spawnX, lz - spawnZ) < 1.5 ? minStandY : Math.max(minStandY, docData.lastPosition.y);
        playerPos.set(lx, ly, lz);
        velY = 0;
        isSailingBoat = false;
        isRidingHorse = false;
        isFlyingPlane = false;
      }
    };

    if (savedProgressRef.current) {
      applySavedState(savedProgressRef.current, true);
    }

    imperativeRef.current = {
      applySavedProgress: applySavedState,
      startXRSession: (mode: 'vr' | 'ar') => {
        if (activeXrSession) {
          void activeXrSession.end();
          return;
        }
        if (typeof navigator === 'undefined' || !navigator.xr) {
          callbacksRef.current.onToast('Browser Anda belum mendukung WebXR.', 'warn');
          return;
        }
        const xrSessionMode = mode === 'vr' ? 'immersive-vr' : 'immersive-ar';
        navigator.xr
          .requestSession(xrSessionMode, {
            optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
          })
          .then((session) => {
            activeXrSession = session;
            activeXrMode = mode;
            renderer.xr.setReferenceSpaceType('local');
            renderer.xr.setSession(session);

            if (mode === 'ar') {
              skyDome.visible = false;
              archipelagoBaseGroup.visible = false;
              oceanMesh.visible = false;
              scene.fog = null;
              scene.background = null;
              callbacksRef.current.onToast('Mode AR WebXR aktif! Diorama lokasi Nusantara muncul di lingkungan Anda.', 'success');
            } else {
              callbacksRef.current.onToast('Mode VR WebXR aktif! Gunakan controller atau keyboard untuk menjelajah.', 'success');
            }

            session.addEventListener('end', () => {
              activeXrSession = null;
              activeXrMode = 'none';
              restoreNonArVisuals();
              onResize();
              callbacksRef.current.onToast('Sesi WebXR selesai — kembali ke layar normal.', 'info');
            });
          })
          .catch(() => {
            callbacksRef.current.onToast(
              `Perangkat ${mode.toUpperCase()} tidak terdeteksi atau izin ditolak browser.`,
              'warn'
            );
          });
      },
      teleportTo: (island: IslandZoneId, mode: 'boat' | 'plane') => {
        isSailingBoat = false;
        isRidingHorse = false;
        isFlyingPlane = false;
        planeSpeed = 0;
        horseRig.riderMeshGroup.visible = false;
        fpRig.rootGroup.visible = true;
        soundEngine.setAircraftAudio(false, 0);

        activateLocation(island, false);
        const dest = getDestinationById(island);
        const [tx, tz] = mode === 'plane' ? dest.airstripPosition : dest.trailheadPosition;
        const ty = Math.max(WATER_LEVEL_Y + 0.8, getWalkableSurfaceHeightAt(tx, tz));
        playerPos.set(tx, ty + 1.68, tz);
        velY = 0;

        if (mode === 'plane') {
          const [ax, az] = dest.airstripPosition;
          planePos.set(ax, Math.max(WATER_LEVEL_Y + 0.25, getWalkableSurfaceHeightAt(ax, az)), az);
          aircraftRig.root.position.copy(planePos);
          aircraftRig.root.rotation.set(0, 0, 0);
        } else {
          worldController.pinisiShip.position.set(
            dest.harborBoatPosition[0],
            WATER_LEVEL_Y + 0.12,
            dest.harborBoatPosition[1]
          );
        }

        yaw = 0.05;
        soundEngine.playTeleportSound();
        callbacksRef.current.onPositionSync?.(getCurrentPos());
        callbacksRef.current.onToast(
          mode === 'plane'
            ? `Pesawat Perintis mendarat di ${dest.shortName}!`
            : `Kapal Pinisi berlabuh di ${dest.shortName}!`,
          'info'
        );
      },
      faceDestination: (island: IslandZoneId) => {
        const dest = getDestinationById(island);
        const dx = dest.position[0] - playerPos.x;
        const dz = dest.position[1] - playerPos.z;
        const targetYaw = Math.atan2(-dx, -dz);
        yaw = targetYaw;
        if (isRidingHorse) horseYaw = targetYaw;
        if (isFlyingPlane) planeYaw = targetYaw;
        soundEngine.playClickSound();
        const dist = Math.round(Math.hypot(dx, dz));
        callbacksRef.current.onToast(
          `Rute menuju ${dest.shortName} (${dist} m · ${dest.weatherLabel})`,
          'info'
        );
      },
      callHorse: () => {
        soundEngine.startAudio();
        const { biome } = getIslandZoneAndBiome(playerPos.x, playerPos.z);
        if (biome === 'laut_nusantara' || isSailingBoat || isFlyingPlane) {
          callbacksRef.current.onToast('Turun ke daratan pulau terlebih dahulu sebelum memanggil Kuda.', 'warn');
          return;
        }
        const callX = playerPos.x - Math.sin(yaw) * 3.0;
        const callZ = playerPos.z - Math.cos(yaw) * 3.0;
        const callY = getWalkableSurfaceHeightAt(callX, callZ);
        if (callY < WATER_LEVEL_Y + 0.35) {
          callbacksRef.current.onToast('Area sekitar terlalu berair/curam untuk kuda.', 'warn');
          return;
        }
        isRidingHorse = false;
        horseRig.riderMeshGroup.visible = false;
        fpRig.rootGroup.visible = true;
        horsePos.set(callX, callY, callZ);
        horseYaw = yaw;
        horseRig.rootGroup.position.copy(horsePos);
        horseRig.rootGroup.rotation.y = horseYaw;
        soundEngine.playHorseNeigh();
        callbacksRef.current.onToast('Kuda Nusantara tiba! Tekan [E] di dekatnya untuk berkuda.', 'success');
      },
      callPinisi: () => {
        soundEngine.startAudio();
        if (isSailingBoat) {
          callbacksRef.current.onToast('Anda sudah berada di kemudi Kapal Pinisi.', 'info');
          return;
        }
        isFlyingPlane = false;
        soundEngine.setAircraftAudio(false, 0);
        let foundX: number | null = null;
        let foundZ: number | null = null;
        for (let r = 8; r <= 28; r += 3) {
          const sx = playerPos.x - Math.sin(yaw) * r;
          const sz = playerPos.z - Math.cos(yaw) * r;
          if (getTerrainHeightAt(sx, sz) < WATER_LEVEL_Y - 0.55) {
            foundX = sx;
            foundZ = sz;
            break;
          }
        }
        if (foundX === null || foundZ === null) {
          const harbor = getDestinationById(currentLoadedLocation);
          foundX = harbor.harborBoatPosition[0];
          foundZ = harbor.harborBoatPosition[1];
        }
        worldController.pinisiShip.position.set(foundX, WATER_LEVEL_Y + 0.12, foundZ);
        soundEngine.playWaterTouchSound();
        callbacksRef.current.onToast(
          'Kapal Pinisi merapat ke pesisir! Dekati kapal lalu tekan [E] untuk berlayar.',
          'success'
        );
      },
      callPlane: () => {
        soundEngine.startAudio();
        if (isFlyingPlane) {
          callbacksRef.current.onToast('Anda sudah berada di dalam kokpit Pesawat Perintis!', 'info');
          return;
        }
        isSailingBoat = false;
        isRidingHorse = false;
        horseRig.riderMeshGroup.visible = false;
        fpRig.rootGroup.visible = true;

        const dest = getDestinationById(currentLoadedLocation);
        const [ax, az] = dest.airstripPosition;
        const ay = Math.max(WATER_LEVEL_Y + 0.25, getWalkableSurfaceHeightAt(ax, az));
        planePos.set(ax, ay, az);
        planeYaw = yaw;
        planeSpeed = 0;
        planeBank = 0;
        planePitch = 0;
        aircraftRig.root.position.copy(planePos);
        aircraftRig.root.rotation.set(0, planeYaw, 0);

        playerPos.set(ax - 3.5, Math.max(WATER_LEVEL_Y + 0.6, getWalkableSurfaceHeightAt(ax - 3.5, az)) + 1.68, az);
        velY = 0;
        soundEngine.playTeleportSound();
        callbacksRef.current.onToast(
          `Pesawat Perintis siap di landasan ${dest.shortName}! Tekan [E] untuk terbang lintas pulau.`,
          'success'
        );
      },
      toggleHorseView: () => {
        if (!isRidingHorse) {
          callbacksRef.current.onToast('Naiki Kuda Nusantara [E] terlebih dahulu untuk ubah sudut kamera.', 'info');
          return;
        }
        horseViewMode = horseViewMode === 'first_person' ? 'third_person' : 'first_person';
        callbacksRef.current.onToast(
          horseViewMode === 'third_person'
            ? 'Kamera Berkuda: Third-Person ([V] untuk kembali)'
            : 'Kamera Berkuda: First-Person ([V] untuk ubah)',
          'info'
        );
      },
      krisPulse: () => {
        soundEngine.startAudio();
        const doneCount = NUSANTARA_MISSIONS.filter((m) => completedMissionSet.has(m.id)).length;
        if (!kerisUnlocked) {
          krisPulseAnim = 0.4;
          soundEngine.playClickSound();
          callbacksRef.current.onToast(
            `Keris Pusaka masih tersarung! Selesaikan seluruh 9 misi wilayah (${doneCount}/9 selesai).`,
            'warn'
          );
          return;
        }

        krisPulseAnim = 1.0;
        soundEngine.playChime();
        if (currentLoadedLocation === 'bali') {
          const baliOrigin = getDestinationById('bali').position;
          if (Math.hypot(playerPos.x - baliOrigin[0], playerPos.z - baliOrigin[1]) < 14.0) {
            portalAwakened = true;
            callbacksRef.current.onRelicsUpdate(relics.map((r) => ({ ...r })), true);
            callbacksRef.current.onToast('Keris Pusaka memancarkan cahaya suci di Candi Bentar Lempuyang!', 'success');
            return;
          }
        }
        callbacksRef.current.onToast('Cahaya Keris Pusaka Nusantara beresonansi!', 'success');
      },
      eatFruit: () => {
        const total =
          basket.salak +
          basket.manggis +
          basket.rambutan +
          basket.mangga +
          basket.pisang +
          basket.durian +
          basket.nangka;
        if (total <= 0) {
          callbacksRef.current.onToast('Keranjang buah kosong — petik buah tropis di pulau Nusantara!', 'warn');
          return;
        }
        if (basket.durian > 0) basket.durian--;
        else if (basket.pisang > 0) basket.pisang--;
        else if (basket.nangka > 0) basket.nangka--;
        else if (basket.manggis > 0) basket.manggis--;
        else if (basket.salak > 0) basket.salak--;
        else if (basket.rambutan > 0) basket.rambutan--;
        else if (basket.mangga > 0) basket.mangga--;

        basketDipAnim = 1.0;
        health = Math.min(100, health + 18);
        stamina = Math.min(100, stamina + 35);
        soundEngine.playFruitPickSound();
        callbacksRef.current.onBasketUpdate({ ...basket });
        callbacksRef.current.onToast('Menyantap buah tropis (+Kesehatan & +Stamina)!', 'success');
      },
      buyShopItem: (npcId: string, itemId: string) => {
        soundEngine.startAudio();
        const item = villageSystem.getShopItem(npcId, itemId);
        if (!item) {
          callbacksRef.current.onToast('Barang warung tidak ditemukan di desa ini.', 'warn');
          return;
        }
        if (scoreRef.current < item.pricePoints) {
          callbacksRef.current.onToast(
            `Poin (${scoreRef.current}) belum cukup untuk membeli ${item.name} (${item.pricePoints} Poin). Jual buah hutan dulu!`,
            'warn'
          );
          return;
        }
        scoreRef.current = Math.max(0, scoreRef.current - item.pricePoints);
        health = Math.min(100, health + item.healAmount);
        stamina = Math.min(100, stamina + item.staminaAmount);
        if (item.rewardFruit) {
          basket[item.rewardFruit] += 1;
          callbacksRef.current.onBasketUpdate({ ...basket });
        }
        basketDipAnim = 1.0;
        soundEngine.playCoinSound();
        callbacksRef.current.onPlayerEvent?.({
          addScore: -item.pricePoints,
          position: getCurrentPos()
        });
        callbacksRef.current.onToast(
          `Membeli ${item.name} (-${item.pricePoints} Poin · +${item.healAmount} HP · +${item.staminaAmount} Stamina)!`,
          'success'
        );
      },
      sellFruitToVendor: (fruitType: keyof FruitBasketCounts) => {
        soundEngine.startAudio();
        if (basket[fruitType] <= 0) {
          callbacksRef.current.onToast('Stok buah tersebut di keranjang sudah habis.', 'warn');
          return;
        }
        basket[fruitType] -= 1;
        basketDipAnim = 1.0;
        scoreRef.current += 35;
        soundEngine.playCoinSound();
        callbacksRef.current.onBasketUpdate({ ...basket });
        callbacksRef.current.onPlayerEvent?.({
          addScore: 35,
          position: getCurrentPos()
        });
        callbacksRef.current.onToast(`Menjual 1 buah ${fruitType} ke warung desa (+35 Poin)!`, 'success');
      },
      interact: () => {
        soundEngine.startAudio();

        // 1. Board / Exit Pesawat Perintis Nusantara
        if (isFlyingPlane) {
          const surfaceY = Math.max(WATER_LEVEL_Y + 0.15, getWalkableSurfaceHeightAt(planePos.x, planePos.z));
          const altitude = planePos.y - surfaceY;
          if (altitude > 7.0) {
            callbacksRef.current.onToast(
              `Turunkan ketinggian terlebih dahulu (${Math.round(altitude)} m di atas permukaan) dengan tombol [C]/[X] sebelum mendarat!`,
              'warn'
            );
            return;
          }
          isFlyingPlane = false;
          planeSpeed = 0;
          planeBank = 0;
          planePitch = 0;
          planePos.y = surfaceY;
          aircraftRig.root.position.copy(planePos);
          aircraftRig.root.rotation.set(0, planeYaw, 0);
          soundEngine.setAircraftAudio(false, 0);

          const exitX = planePos.x + Math.cos(planeYaw) * 3.8;
          const exitZ = planePos.z - Math.sin(planeYaw) * 3.8;
          const exitY = Math.max(WATER_LEVEL_Y + 0.5, getWalkableSurfaceHeightAt(exitX, exitZ));
          playerPos.set(exitX, exitY + 1.68, exitZ);
          velY = 0;
          fpRig.rootGroup.visible = true;
          callbacksRef.current.onPositionSync?.(getCurrentPos());
          callbacksRef.current.onToast('Pesawat Perintis mendarat & parkir dengan aman.', 'info');
          return;
        }

        if (playerPos.distanceTo(planePos) < 8.5 && !isSailingBoat && !isRidingHorse) {
          isFlyingPlane = true;
          planeSpeed = 12;
          planeVertSpeed = 0;
          fpRig.rootGroup.visible = false;
          callbacksRef.current.onToast(
            'Terbang dengan Pesawat Perintis! WASD belok & gas · Space Naik · C/X Turun · Shift Turbo · [E] Mendarat.',
            'success'
          );
          return;
        }

        // 2. Mount / Dismount Kuda Nusantara
        if (isRidingHorse) {
          isRidingHorse = false;
          horseRig.riderMeshGroup.visible = false;
          fpRig.rootGroup.visible = true;
          const disX = horsePos.x + Math.cos(horseYaw) * 1.45;
          const disZ = horsePos.z - Math.sin(horseYaw) * 1.45;
          playerPos.set(disX, getWalkableSurfaceHeightAt(disX, disZ) + 1.68, disZ);
          velY = 0;
          callbacksRef.current.onPositionSync?.(getCurrentPos());
          callbacksRef.current.onToast('Turun dari Kuda Nusantara.', 'info');
          return;
        }

        if (playerPos.distanceTo(horsePos) < 5.0 && !isSailingBoat) {
          isRidingHorse = true;
          horseYaw = yaw;
          soundEngine.playHorseNeigh();
          callbacksRef.current.onToast(
            'Menaiki Kuda Nusantara! WASD berkuda · Shift pacu · [V] ganti kamera.',
            'success'
          );
          return;
        }

        // 3. Talk to NPC Orang Desa ([E])
        const nearVillager = villageSystem.getNearestVillager(playerPos, 5.4);
        if (nearVillager) {
          if (dialogueNpcIdRef.current === nearVillager.id) {
            activeDialogueNpcId = null;
            dialogueNpcIdRef.current = null;
            callbacksRef.current.onVillageDialogueChange?.(null);
            soundEngine.playClickSound();
            return;
          }
          const alreadyTalked = spokenVillagers.has(nearVillager.id);
          const dlg = villageSystem.talkToVillager(nearVillager.id, alreadyTalked);
          if (dlg) {
            activeDialogueNpcId = nearVillager.id;
            dialogueNpcIdRef.current = nearVillager.id;
            soundEngine.playChime();
            callbacksRef.current.onVillageDialogueChange?.(dlg);
            if (!alreadyTalked) {
              spokenVillagers.add(nearVillager.id);
              callbacksRef.current.onPlayerEvent?.({
                addScore: 25,
                addItemId: `npc_talk_${nearVillager.id}`,
                position: getCurrentPos()
              });
              callbacksRef.current.onToast(`Berbincang dengan ${nearVillager.name} (+25 Poin)!`, 'success');
            }
            return;
          }
        }

        // 3b. Wooden Harbor / Landmark Signposts -> Open Peta + trigger hint
        for (const sign of worldController.signposts) {
          if (sign.zone === currentLoadedLocation && sign.position.distanceTo(playerPos) < 5.8) {
            soundEngine.playClickSound();
            callbacksRef.current.onOpenJourneyMap?.();
            return;
          }
        }

        // 4. Collectible tropical fruits
        for (const fruit of worldController.fruits) {
          if (!fruit.collected && fruit.zone === currentLoadedLocation && fruit.position.distanceTo(playerPos) < 4.2) {
            fruit.collected = true;
            fruit.mesh.visible = false;
            basket[fruit.fruitType] += 1;
            basketDipAnim = 1.0;
            stamina = Math.min(100, stamina + 14);
            soundEngine.playFruitPickSound();
            callbacksRef.current.onBasketUpdate({ ...basket });
            callbacksRef.current.onPlayerEvent?.({
              addScore: 45,
              addItemId: fruit.id,
              position: getCurrentPos()
            });
            callbacksRef.current.onToast(`Memetik ${fruit.label} (+45 Poin · +14 Stamina)!`, 'success');
            return;
          }
        }

        // 5. Sacred Location Relics -> Completes that location's mission!
        for (const relic of relics) {
          const rx = relic.position[0];
          const ry = relic.position[1];
          const rz = relic.position[2];
          if (!relic.collected && Math.hypot(playerPos.x - rx, playerPos.y - 1.2 - ry, playerPos.z - rz) < 5.2) {
            relic.collected = true;
            const rm = worldController.relicMeshes.get(relic.id);
            if (rm) rm.visible = false;
            krisPulseAnim = 0.85;
            soundEngine.playChime();
            const dest = getDestinationById(relic.biome);
            const collectedCount = relics.filter((r) => r.collected).length;
            callbacksRef.current.onRelicsUpdate(relics.map((r) => ({ ...r })), portalAwakened);
            emitMissionCheck(dest.missionId, 150, relic.id);
            callbacksRef.current.onToast(
              `${relic.name} diraih! (${collectedCount}/${relics.length} Pusaka Daerah)`,
              'success'
            );
            return;
          }
        }

        // 6. Boarding / Disembarking Kapal Pinisi Nusantara
        if (playerPos.distanceTo(worldController.pinisiShip.position) < 9.5 || isSailingBoat) {
          isSailingBoat = !isSailingBoat;
          if (isSailingBoat) {
            soundEngine.playWaterTouchSound();
            callbacksRef.current.onToast(
              'Berlayar dengan Kapal Pinisi! Gunakan WASD + Shift melintasi lautan kepulauan.',
              'info'
            );
          } else {
            const sx = worldController.pinisiShip.position.x;
            const sz = worldController.pinisiShip.position.z;
            let landX = sx;
            let landZ = sz;
            for (let r = 2; r <= 14; r += 2) {
              for (let a = 0; a < 8; a++) {
                const tx = sx + Math.cos((a / 8) * Math.PI * 2) * r;
                const tz = sz + Math.sin((a / 8) * Math.PI * 2) * r;
                if (getWalkableSurfaceHeightAt(tx, tz) > WATER_LEVEL_Y + 0.1) {
                  landX = tx;
                  landZ = tz;
                  r = 99;
                  break;
                }
              }
            }
            playerPos.set(landX, Math.max(WATER_LEVEL_Y + 0.6, getWalkableSurfaceHeightAt(landX, landZ)) + 1.68, landZ);
            velY = 0;
            callbacksRef.current.onPositionSync?.(getCurrentPos());
            callbacksRef.current.onToast('Berlabuh & turun dari Kapal Pinisi.', 'info');
          }
          return;
        }

        // 7. Observe Endemic Indonesian Wildlife ([E])
        const nearAnimal = wildlifeSystem.getNearestObservable(playerPos, 12.0);
        if (nearAnimal) {
          const isNewSpecies = !observedSpecies.has(nearAnimal.species);
          observedSpecies.add(nearAnimal.species);
          const itemKey = `wildlife_${nearAnimal.species}`;
          if (nearAnimal.species === 'cenderawasih' || nearAnimal.species === 'jalak_bali' || nearAnimal.species === 'kakatua_maluku') {
            soundEngine.playBirdOfParadiseCall(0.85);
          } else if (nearAnimal.species === 'rangkong' || nearAnimal.species === 'elang_jawa') {
            soundEngine.playHornbillCall(0.85);
          } else if (nearAnimal.species === 'orangutan' || nearAnimal.species === 'bekantan') {
            soundEngine.playOrangutanCall(0.8);
          } else if (nearAnimal.species === 'gajah_sumatera') {
            soundEngine.playElephantTrumpet(0.85);
          } else if (nearAnimal.species === 'sumatran_tiger') {
            soundEngine.playTigerRoar(0.55);
          } else {
            soundEngine.playChime();
          }

          // Observing Komodo completes NTT's mission naturally too!
          if (nearAnimal.species === 'komodo') {
            emitMissionCheck('misi_ntt', isNewSpecies ? 60 : 10, isNewSpecies ? itemKey : undefined);
          } else {
            callbacksRef.current.onPlayerEvent?.({
              addScore: isNewSpecies ? 45 : 5,
              addItemId: isNewSpecies ? itemKey : undefined,
              position: getCurrentPos()
            });
          }
          callbacksRef.current.onToast(
            isNewSpecies
              ? `Mengamati ${nearAnimal.displayName} di habitat aslinya (+45 Poin)!`
              : `Mengamati ${nearAnimal.displayName}.`,
            'success'
          );
          return;
        }

        // 8. Water touch ripple
        const groundY = getWalkableSurfaceHeightAt(playerPos.x, playerPos.z);
        if (playerPos.y - 1.68 < WATER_LEVEL_Y + 0.9 || groundY < WATER_LEVEL_Y + 0.5) {
          camera.getWorldDirection(_camDir);
          const rx = playerPos.x + _camDir.x * 2.2;
          const rz = playerPos.z + _camDir.z * 2.2;
          oceanMat.uniforms.uRippleCenter.value.set(rx, WATER_LEVEL_Y, rz);
          oceanMat.uniforms.uRippleTime.value = oceanMat.uniforms.uTime.value;
          soundEngine.playWaterTouchSound();
          callbacksRef.current.onToast('Menyentuh air laut tropis Nusantara.', 'info');
          return;
        }

        // 9. Landmark fallback
        if (currentLoadedLocation === 'bali') {
          const baliOrigin = getDestinationById('bali').position;
          if (Math.hypot(playerPos.x - baliOrigin[0], playerPos.z - baliOrigin[1]) < 12) {
            emitMissionCheck('misi_bali', 40);
            callbacksRef.current.onToast('Menikmati kemegahan Candi Bentar Lempuyang Bali!', 'success');
            return;
          }
        }
        soundEngine.playLeafRustleSound();
        callbacksRef.current.onToast('Menyentuh alam hijau Nusantara.', 'info');
      }
    };

    callbacksRef.current.onBindXRStarter?.((mode) => {
      imperativeRef.current?.startXRSession(mode);
    });
    callbacksRef.current.onBindShopActions?.({
      buyItem: (npcId, itemId) => imperativeRef.current?.buyShopItem(npcId, itemId),
      sellFruit: (fruitType) => imperativeRef.current?.sellFruitToVendor(fruitType)
    });

    let isDisposed = false;
    let hudTimer = 0;
    let posSyncTimer = 0;
    const lastSyncedVec = playerPos.clone();

    const animate = () => {
      if (isDisposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const isXR = renderer.xr.isPresenting;

      const { biome: currentBiomeNow, activeZone } = getIslandZoneAndBiome(playerPos.x, playerPos.z);

      // Single-Location Active Loading: only mount detail 3D patch when within 124m of a destination!
      const nearestDest = getDestinationById(activeZone);
      const distToZoneCenter = Math.hypot(
        playerPos.x - nearestDest.position[0],
        playerPos.z - nearestDest.position[1]
      );
      if (activeZone !== currentLoadedLocation && distToZoneCenter < 124) {
        activateLocation(activeZone, true);
      }

      // =========================================================================
      // MORNING-TO-NIGHT CYCLE (Auto ~4 min full cycle or Locked Preset)
      // =========================================================================
      const mode = timeModeRef.current;
      let cyclePhase = 0.62;
      if (mode === 'auto') {
        cyclePhase = (elapsed * 0.0042 + 0.14) % 1.0;
      } else if (mode === 'pagi') {
        cyclePhase = 0.14;
      } else if (mode === 'siang') {
        cyclePhase = 0.38;
      } else if (mode === 'sore') {
        cyclePhase = 0.63;
      } else if (mode === 'malam') {
        cyclePhase = 0.86;
      }

      // Convert phase (0..1) to solar elevation (-0.35 .. +0.88) & azimuth
      const sunAngle = (cyclePhase - 0.06) * Math.PI * 2;
      const rawElev = Math.sin(sunAngle);
      const sunElev = Math.max(-0.22, rawElev * 0.88);
      const nightFactor = THREE.MathUtils.clamp((-rawElev + 0.08) * 2.2, 0, 1);
      const morningMix = THREE.MathUtils.clamp(1 - Math.abs(cyclePhase - 0.36) * 3.8, 0, 1);

      _vec3.set(Math.cos(sunAngle) * 0.82, Math.max(0.14, sunElev), -0.56).normalize();
      skyMat.uniforms.uTime.value = elapsed;
      skyMat.uniforms.uSunDir.value.copy(_vec3);
      skyMat.uniforms.uIsMorning.value = morningMix;
      skyMat.uniforms.uNightFactor.value = nightFactor;

      if (cyclePhase < 0.25) {
        const k = cyclePhase / 0.25;
        _colZenithTarget.copy(_cZenithDawn).lerp(_cZenithDay, k);
        _colHorizonTarget.copy(_cHorizonDawn).lerp(_cHorizonDay, k);
        _colFogTarget.copy(_cFogDawn).lerp(_cFogDay, k);
      } else if (cyclePhase < 0.54) {
        const k = (cyclePhase - 0.25) / 0.29;
        _colZenithTarget.copy(_cZenithDay).lerp(_cZenithSunset, k * 0.55);
        _colHorizonTarget.copy(_cHorizonDay).lerp(_cHorizonSunset, k * 0.6);
        _colFogTarget.copy(_cFogDay).lerp(_cFogSunset, k * 0.55);
      } else if (cyclePhase < 0.75) {
        const k = (cyclePhase - 0.54) / 0.21;
        _colZenithTarget.copy(_cZenithSunset).lerp(_cZenithNight, k);
        _colHorizonTarget.copy(_cHorizonSunset).lerp(_cHorizonNight, k);
        _colFogTarget.copy(_cFogSunset).lerp(_cFogNight, k);
      } else {
        const k = Math.max(0, (cyclePhase - 0.9) / 0.1);
        _colZenithTarget.copy(_cZenithNight).lerp(_cZenithDawn, k * 0.6);
        _colHorizonTarget.copy(_cHorizonNight).lerp(_cHorizonDawn, k * 0.6);
        _colFogTarget.copy(_cFogNight).lerp(_cFogDawn, k * 0.6);
      }

      // Region-specific atmospheric climate tinting
      let targetFogDensity = 0.00072;
      if (currentLoadedLocation === 'sumatera_utara' || currentLoadedLocation === 'kalimantan') {
        _colFogTarget.lerp(_cFogJungle, 0.35 * (1 - nightFactor * 0.65));
        targetFogDensity = distToZoneCenter < 85 ? 0.0046 : 0.0012;
      } else if (currentLoadedLocation === 'jawa_timur') {
        _colFogTarget.lerp(_cFogBromoMist, 0.38 * (1 - nightFactor * 0.65));
        targetFogDensity = distToZoneCenter < 85 ? 0.0042 : 0.0012;
      } else if (currentLoadedLocation === 'ntt') {
        _colFogTarget.lerp(_cFogSavanna, 0.28 * (1 - nightFactor * 0.7));
        targetFogDensity = 0.0009;
      }

      skyMat.uniforms.uZenithColor.value.copy(_colZenithTarget);
      skyMat.uniforms.uHorizonColor.value.copy(_colHorizonTarget);
      _colSunGlowTarget.copy(_colHorizonTarget).lerp(_cFogDawn, 0.4);
      skyMat.uniforms.uSunGlowColor.value.copy(_colSunGlowTarget);

      fog.color.lerp(_colFogTarget, Math.min(1, delta * 3.0));
      fog.density = THREE.MathUtils.damp(fog.density, targetFogDensity, 2.2, delta);
      if (activeXrMode !== 'ar' && scene.background instanceof THREE.Color) {
        scene.background.copy(fog.color);
      }

      oceanMat.uniforms.uTime.value = elapsed;
      oceanMat.uniforms.uSunDir.value.copy(_vec3);
      oceanMat.uniforms.uNightFactor.value = nightFactor;
      oceanMat.uniforms.uSkyZenithColor.value.copy(_colZenithTarget);
      oceanMat.uniforms.uSkyHorizonColor.value.copy(_colHorizonTarget);
      oceanMat.uniforms.uFogColor.value.copy(fog.color);
      oceanMat.uniforms.uFogDensity.value = fog.density;

      // Dynamic Sunlight / Moonlight & Hemisphere Balance
      _colSunTarget.setHex(nightFactor > 0.55 ? 0xbfdbfe : cyclePhase > 0.5 && cyclePhase < 0.74 ? 0xffc988 : 0xfff5de);
      sunLight.color.lerp(_colSunTarget, Math.min(1, delta * 3.0));
      sunLight.intensity = THREE.MathUtils.damp(
        sunLight.intensity,
        nightFactor > 0.55 ? 1.22 : 2.1 + (1 - nightFactor) * 0.55,
        3.0,
        delta
      );
      sunLight.target.position.set(playerPos.x, 0, playerPos.z);
      sunLight.target.updateMatrixWorld();
      sunLight.position.set(
        playerPos.x + _vec3.x * 120,
        _vec3.y * 120,
        playerPos.z + _vec3.z * 120
      );

      _colHemiSkyTarget.setHex(nightFactor > 0.55 ? 0x3b82f6 : 0xc2e2ff);
      _colHemiGroundTarget.setHex(nightFactor > 0.55 ? 0x1e293b : 0x3b4d2a);
      hemiLight.color.lerp(_colHemiSkyTarget, Math.min(1, delta * 3.0));
      hemiLight.groundColor.lerp(_colHemiGroundTarget, Math.min(1, delta * 3.0));
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, 0.98 - nightFactor * 0.16, 3.0, delta);

      explorerLight.position.set(playerPos.x, playerPos.y + 0.5, playerPos.z);
      explorerLight.intensity = 0.4 + nightFactor * 2.1;

      renderer.toneMappingExposure = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        1.16 - nightFactor * 0.06,
        2.5,
        delta
      );
      if (colorGradePass) {
        colorGradePass.uniforms.uGoldenTint.value = THREE.MathUtils.damp(
          colorGradePass.uniforms.uGoldenTint.value,
          (1 - nightFactor) * (1 - morningMix * 0.55),
          3.0,
          delta
        );
      }

      // World Environment Animations
      worldController.windTimeUniform.value = elapsed;
      worldController.sunDirUniform.value.copy(_vec3);
      if (worldController.campFireLight) {
        worldController.campFireLight.intensity = (3.4 + nightFactor * 3.2) + Math.sin(elapsed * 14.0) * 0.65;
      }

      worldController.cloudSprites.forEach((cloud, idx) => {
        cloud.position.x += Math.sin(elapsed * 0.1 + idx) * 0.014;
      });
      worldController.smokePlumes.forEach((p, idx) => {
        const cycle = (elapsed * 0.14 + idx * 0.14) % 1;
        p.position.y += delta * 1.4;
        if (cycle < 0.02) {
          p.scale.setScalar(1.0);
        } else {
          p.scale.setScalar(1.0 + cycle * 1.6);
        }
      });
      worldController.valleyMistLayers.forEach((mist, idx) => {
        mist.position.x += Math.sin(elapsed * 0.09 + idx * 1.4) * 0.015;
      });
      worldController.sunbeamShafts.forEach((beam, idx) => {
        const beamMat = beam.material as THREE.ShaderMaterial;
        if (beamMat.uniforms?.uOpacity) {
          beamMat.uniforms.uOpacity.value =
            (0.14 * (1 - nightFactor * 0.85)) + Math.sin(elapsed * 0.8 + idx) * 0.02;
        }
      });
      if (worldController.pollenPoints && worldController.pollenBasePositions) {
        const posAttr = worldController.pollenPoints.geometry.attributes.position as THREE.BufferAttribute;
        const base = worldController.pollenBasePositions;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          const bz = base[i * 3 + 2];
          posAttr.setXYZ(
            i,
            bx + Math.sin(elapsed * 0.65 + i * 0.7) * 0.55,
            by + Math.sin(elapsed * 0.9 + i * 1.1) * 0.45,
            bz + Math.cos(elapsed * 0.55 + i * 0.9) * 0.55
          );
        }
        posAttr.needsUpdate = true;
      }
      worldController.relicMeshes.forEach((rm, idxKey) => {
        if (!rm.visible) return;
        rm.rotation.y += delta * 1.5;
        rm.position.y += Math.sin(elapsed * 2.4 + idxKey.length) * 0.004;
      });
      if (worldController.candiPortalGlow && worldController.candiPortalLight) {
        const portalMat = worldController.candiPortalGlow.material as THREE.MeshBasicMaterial;
        portalMat.opacity = portalAwakened
          ? 0.72 + Math.sin(elapsed * 4.5) * 0.14
          : 0.36 + Math.sin(elapsed * 2.2) * 0.08;
        worldController.candiPortalLight.intensity = portalAwakened
          ? 6.0
          : 3.2 + Math.sin(elapsed * 3.0) * 0.6;
      }

      // Smooth 360-degree Keyboard Look via Arrow Keys (while WASD handles walking/steering)
      if (!isXR) {
        const lookSpeed = 1.95;
        if (keys['ArrowLeft']) yaw += lookSpeed * delta;
        if (keys['ArrowRight']) yaw -= lookSpeed * delta;
        if (keys['ArrowUp']) pitch = THREE.MathUtils.clamp(pitch + 1.35 * delta, -1.35, 1.35);
        if (keys['ArrowDown']) pitch = THREE.MathUtils.clamp(pitch - 1.35 * delta, -1.35, 1.35);
      }

      // Collect Keyboard + Optional WebXR Gamepad Input
      let moveZ = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
      let moveX = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
      let wantsSprint = !!(keys['ShiftLeft'] || keys['ShiftRight']) && stamina > 4;
      let xrDescend = !!(keys['KeyC'] || keys['KeyX']);
      let xrAscend = !!keys['Space'];

      if (isXR && activeXrSession) {
        for (const src of activeXrSession.inputSources) {
          const gp = src.gamepad;
          if (!gp) continue;
          const ax = gp.axes[2] ?? gp.axes[0] ?? 0;
          const ay = gp.axes[3] ?? gp.axes[1] ?? 0;
          if (Math.abs(ax) > 0.2) moveX = ax;
          if (Math.abs(ay) > 0.2) moveZ = -ay;
          if (gp.buttons[0]?.pressed) wantsSprint = true;
          if (gp.buttons[4]?.pressed) xrAscend = true;
          if (gp.buttons[5]?.pressed) xrDescend = true;
        }
      }

      _fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
      _right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

      const isMoving = Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05;
      if (isMoving || isRidingHorse || isSailingBoat || isFlyingPlane) {
        hasPlayerMovedManually = true;
      }

      const groundY = getWalkableSurfaceHeightAt(playerPos.x, playerPos.z);
      const sumutOrigin = getDestinationById('sumatera_utara').position;
      const inDanauToba =
        currentLoadedLocation === 'sumatera_utara' &&
        Math.hypot(playerPos.x - (sumutOrigin[0] - 14), playerPos.z - (sumutOrigin[1] - 6)) < 33 &&
        groundY < DANAU_TOBA_WATER_Y - 0.15 &&
        playerPos.y - 1.45 < DANAU_TOBA_WATER_Y;
      const inOceanWater = playerPos.y - 1.45 < WATER_LEVEL_Y && groundY < WATER_LEVEL_Y - 0.15;
      const activeWaterSurfaceY = inDanauToba ? DANAU_TOBA_WATER_Y : WATER_LEVEL_Y;
      const isInWater = (inOceanWater || inDanauToba) && !isSailingBoat && !isRidingHorse && !isFlyingPlane;
      const isUnderwater = isInWater && playerPos.y < activeWaterSurfaceY - 0.1;

      if (isFlyingPlane) {
        // =========================================================================
        // AMPHIBIOUS PESAWAT PERINTIS FLIGHT PHYSICS
        // =========================================================================
        if (Math.abs(moveX) > 0.05) {
          planeYaw -= moveX * 1.25 * delta;
          yaw = planeYaw;
        }
        const targetAirspeed = wantsSprint ? 135.0 : moveZ > 0.1 ? 82.0 : moveZ < -0.1 ? 18.0 : 48.0;
        planeSpeed = THREE.MathUtils.damp(planeSpeed, targetAirspeed, 2.2, delta);

        const targetClimb = xrAscend ? 22.0 : xrDescend ? -18.0 : 0;
        planeVertSpeed = THREE.MathUtils.damp(planeVertSpeed, targetClimb, 3.8, delta);

        _planeFwd.set(-Math.sin(planeYaw), 0, -Math.cos(planeYaw)).normalize();
        const nextPx = THREE.MathUtils.clamp(planePos.x + _planeFwd.x * planeSpeed * delta, WORLD_MIN_X + 20, WORLD_MAX_X - 20);
        const nextPz = THREE.MathUtils.clamp(planePos.z + _planeFwd.z * planeSpeed * delta, WORLD_MIN_Z + 20, WORLD_MAX_Z - 20);
        const minSurfaceY = Math.max(WATER_LEVEL_Y + 0.15, getWalkableSurfaceHeightAt(nextPx, nextPz) + 0.12);
        const nextPy = THREE.MathUtils.clamp(planePos.y + planeVertSpeed * delta, minSurfaceY, 165.0);

        planePos.set(nextPx, nextPy, nextPz);
        planeBank = THREE.MathUtils.damp(planeBank, -moveX * 0.42, 4.5, delta);
        planePitch = THREE.MathUtils.damp(planePitch, THREE.MathUtils.clamp(planeVertSpeed * 0.015, -0.32, 0.35), 4.5, delta);

        aircraftRig.root.position.copy(planePos);
        aircraftRig.root.rotation.order = 'YXZ';
        aircraftRig.root.rotation.set(planePitch, planeYaw, planeBank);
        animateAircraftRig(aircraftRig, planeSpeed, delta, elapsed);
        soundEngine.setAircraftAudio(true, planeSpeed);

        playerPos.set(planePos.x, planePos.y + 1.85, planePos.z);
      } else if (isRidingHorse) {
        soundEngine.setAircraftAudio(false, 0);
        animateAircraftRig(aircraftRig, 0, delta, elapsed);
        if (Math.abs(moveX) > 0.05) {
          horseYaw -= moveX * 1.95 * delta;
          yaw -= moveX * 1.95 * delta;
        }
        _horseFwd.set(-Math.sin(horseYaw), 0, -Math.cos(horseYaw)).normalize();
        const targetHorseSpeed = moveZ > 0.1 ? (wantsSprint ? 22.5 : 14.0) : moveZ < -0.1 ? -5.0 : 0;
        horseSpeedCurrent = THREE.MathUtils.damp(horseSpeedCurrent, targetHorseSpeed, 6.5, delta);

        if (Math.abs(horseSpeedCurrent) > 0.15) {
          const nextHx = horsePos.x + _horseFwd.x * horseSpeedCurrent * delta;
          const nextHz = horsePos.z + _horseFwd.z * horseSpeedCurrent * delta;
          const nextHy = getWalkableSurfaceHeightAt(nextHx, nextHz);
          if (
            nextHx > WORLD_MIN_X + 10 &&
            nextHx < WORLD_MAX_X - 10 &&
            nextHz > WORLD_MIN_Z + 10 &&
            nextHz < WORLD_MAX_Z - 10 &&
            nextHy > WATER_LEVEL_Y - 0.2
          ) {
            horsePos.x = nextHx;
            horsePos.z = nextHz;
            horsePos.y = nextHy;
          } else {
            horseSpeedCurrent = 0;
          }
        }

        if (wantsSprint && moveZ > 0) stamina = Math.max(0, stamina - 10 * delta);
        else stamina = Math.min(100, stamina + 16 * delta);

        horseGaitPhase += Math.abs(horseSpeedCurrent) * delta * 0.92;
        animateHorseRig(horseRig, Math.abs(horseSpeedCurrent), horseGaitPhase, elapsed);

        if (Math.abs(horseSpeedCurrent) > 2.2) {
          const interval = wantsSprint ? 0.24 : 0.36;
          hoofbeatTimer += delta;
          if (hoofbeatTimer >= interval) {
            hoofbeatTimer = 0;
            soundEngine.playHorseHoofbeat(wantsSprint);
          }
        }

        horseRig.rootGroup.position.copy(horsePos);
        horseRig.rootGroup.rotation.y = horseYaw;
        playerPos.set(horsePos.x, horsePos.y + 2.42, horsePos.z);
      } else if (isSailingBoat) {
        soundEngine.setAircraftAudio(false, 0);
        animateAircraftRig(aircraftRig, 0, delta, elapsed);
        horseSpeedCurrent = 0;
        animateHorseRig(horseRig, 0, 0, elapsed);

        if (Math.abs(moveX) > 0.05) yaw -= moveX * 1.45 * delta;
        const boatSpeed = moveZ > 0.1 ? (wantsSprint ? 62.0 : 34.0) : moveZ < -0.1 ? -12.0 : 2.0;
        const nextX = THREE.MathUtils.clamp(
          worldController.pinisiShip.position.x + _fwd.x * boatSpeed * delta,
          WORLD_MIN_X + 12,
          WORLD_MAX_X - 12
        );
        const nextZ = THREE.MathUtils.clamp(
          worldController.pinisiShip.position.z + _fwd.z * boatSpeed * delta,
          WORLD_MIN_Z + 12,
          WORLD_MAX_Z - 12
        );
        if (getTerrainHeightAt(nextX, nextZ) < WATER_LEVEL_Y - 0.35) {
          worldController.pinisiShip.position.x = nextX;
          worldController.pinisiShip.position.z = nextZ;
        }
        worldController.pinisiShip.position.y = WATER_LEVEL_Y + 0.14 + Math.sin(elapsed * 1.8) * 0.09;
        worldController.pinisiShip.rotation.y = yaw;
        worldController.pinisiShip.rotation.z = Math.sin(elapsed * 1.4) * 0.035;
        playerPos.set(
          worldController.pinisiShip.position.x,
          worldController.pinisiShip.position.y + 2.1,
          worldController.pinisiShip.position.z
        );
      } else {
        soundEngine.setAircraftAudio(false, 0);
        animateAircraftRig(aircraftRig, 0, delta, elapsed);
        horseSpeedCurrent = 0;
        animateHorseRig(horseRig, 0, 0, elapsed);
        worldController.pinisiShip.position.y = WATER_LEVEL_Y + 0.12 + Math.sin(elapsed * 1.6) * 0.07;
        worldController.pinisiShip.rotation.z = Math.sin(elapsed * 1.3) * 0.03;

        const speed = isInWater ? 6.4 : wantsSprint && isMoving ? 12.0 : 7.2;
        if (isMoving) {
          _vec3.set(0, 0, 0).addScaledVector(_fwd, moveZ).addScaledVector(_right, moveX).normalize();
          playerPos.x = THREE.MathUtils.clamp(playerPos.x + _vec3.x * speed * delta, WORLD_MIN_X + 10, WORLD_MAX_X - 10);
          playerPos.z = THREE.MathUtils.clamp(playerPos.z + _vec3.z * speed * delta, WORLD_MIN_Z + 10, WORLD_MAX_Z - 10);
          if (wantsSprint && !isInWater) {
            stamina = Math.max(0, stamina - 14 * delta);
          }
        } else {
          stamina = Math.min(100, stamina + 15 * delta);
        }

        const newGroundY = getWalkableSurfaceHeightAt(playerPos.x, playerPos.z);
        const targetStandY = newGroundY + 1.68;

        if (xrAscend && (isGrounded || isInWater)) {
          velY = isInWater ? 4.8 : 7.6;
          isGrounded = false;
        }

        if (isInWater && !xrAscend) {
          const swimTarget = Math.max(newGroundY + 1.4, activeWaterSurfaceY + 0.85);
          playerPos.y = THREE.MathUtils.damp(playerPos.y, swimTarget, 4.5, delta);
          velY = 0;
          isGrounded = false;
        } else {
          velY -= 19.5 * delta;
          playerPos.y += velY * delta;
          if (playerPos.y <= targetStandY) {
            playerPos.y = targetStandY;
            velY = 0;
            isGrounded = true;
          } else {
            isGrounded = false;
          }
        }
      }

      if (isUnderwater) {
        oxygen = Math.max(0, oxygen - 14 * delta);
        if (oxygen <= 0) health = Math.max(0, health - 8 * delta);
      } else {
        oxygen = Math.min(100, oxygen + 28 * delta);
      }

      // Camera & Rig Choreography (Normal Screen + WebXR Compatible)
      const isThirdPerson = (isRidingHorse && horseViewMode === 'third_person') || isSailingBoat || isFlyingPlane;
      horseRig.riderMeshGroup.visible = isRidingHorse && horseViewMode === 'third_person';
      fpRig.rootGroup.visible = !isThirdPerson && !isFlyingPlane;

      const targetFov = isFlyingPlane
        ? 78
        : isSailingBoat
          ? 75
          : isRidingHorse && Math.abs(horseSpeedCurrent) > 15
            ? 76
            : isRidingHorse
              ? 72
              : 68;
      if (!isXR && Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5.5, delta);
        camera.updateProjectionMatrix();
      }

      if (isXR) {
        // In WebXR, keep camera origin centered inside playerRig so HMD pose handles look cleanly!
        playerRig.position.set(playerPos.x, playerPos.y - 1.5, playerPos.z);
        playerRig.rotation.set(0, yaw, 0);
        camera.position.set(0, 0, 0);
        camera.rotation.set(0, 0, 0);
      } else if (isFlyingPlane) {
        _camDir.set(-Math.sin(planeYaw), 0, -Math.cos(planeYaw)).normalize();
        const desiredCamX = planePos.x - _camDir.x * 13.5;
        const desiredCamZ = planePos.z - _camDir.z * 13.5;
        const desiredCamY = Math.max(WATER_LEVEL_Y + 2.0, planePos.y + 4.4 - Math.sin(pitch) * 3.5);
        playerRig.position.lerp(_vec3.set(desiredCamX, desiredCamY, desiredCamZ), Math.min(1, delta * 9.0));
        playerRig.rotation.set(0, planeYaw, 0);
        camera.position.set(0, 0, 0);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(-0.16 + pitch * 0.45, 0, 0);
      } else if (isSailingBoat) {
        _camDir.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
        const shipPos = worldController.pinisiShip.position;
        playerRig.position.lerp(
          _vec3.set(shipPos.x - _camDir.x * 11.5, shipPos.y + 5.6 - Math.sin(pitch) * 3.5, shipPos.z - _camDir.z * 11.5),
          Math.min(1, delta * 8.0)
        );
        playerRig.rotation.set(0, yaw, 0);
        camera.position.set(0, 0, 0);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(-0.22 + pitch * 0.5, 0, 0);
      } else if (isThirdPerson) {
        _camDir.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
        const desiredCamX = horsePos.x - _camDir.x * 4.5;
        const desiredCamZ = horsePos.z - _camDir.z * 4.5;
        const desiredCamY = Math.max(
          getWalkableSurfaceHeightAt(desiredCamX, desiredCamZ) + 0.9,
          horsePos.y + 2.65 - Math.sin(pitch) * 2.2
        );
        playerRig.position.lerp(_vec3.set(desiredCamX, desiredCamY, desiredCamZ), Math.min(1, delta * 9.5));
        playerRig.rotation.set(0, yaw, 0);
        camera.position.set(0, 0, 0);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(-0.14 + pitch * 0.5, 0, 0);
      } else if (isRidingHorse) {
        const gallopHeave =
          Math.abs(horseSpeedCurrent) > 0.5
            ? Math.abs(Math.sin(horseGaitPhase)) * 0.095
            : Math.sin(elapsed * 2.2) * 0.014;
        playerRig.position.set(
          horsePos.x - _horseFwd.x * 0.14,
          horsePos.y + 2.52 + gallopHeave,
          horsePos.z - _horseFwd.z * 0.14
        );
        playerRig.rotation.set(0, yaw, 0);
        camera.position.set(0, 0, 0);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(pitch, 0, 0);
      } else {
        const bobOffset =
          isMoving && isGrounded
            ? Math.sin(elapsed * (wantsSprint ? 12 : 8.5)) * 0.045
            : Math.sin(elapsed * 1.6) * 0.012;
        playerRig.position.set(playerPos.x, playerPos.y + bobOffset, playerPos.z);
        playerRig.rotation.set(0, yaw, 0);
        camera.position.set(0, 0, 0);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(pitch, 0, 0);
      }

      if (krisPulseAnim > 0) krisPulseAnim = Math.max(0, krisPulseAnim - delta * 1.9);
      if (basketDipAnim > 0) basketDipAnim = Math.max(0, basketDipAnim - delta * 2.4);

      const idleBreath = Math.sin(elapsed * 2.1) * 0.008;
      const walkSwing = isMoving ? Math.sin(elapsed * (wantsSprint ? 11 : 8)) * 0.022 : 0;

      fpRig.leftArmGroup.position.set(
        -0.27 - walkSwing * 0.35,
        -0.24 + idleBreath + krisPulseAnim * 0.08 + Math.abs(walkSwing) * 0.4,
        -0.46 - krisPulseAnim * 0.1
      );
      fpRig.leftArmGroup.rotation.set(0.18 + krisPulseAnim * 0.25, 0.22 - krisPulseAnim * 0.2, -0.14);
      fpRig.krisLight.intensity = 1.25 + Math.sin(elapsed * 5.2) * 0.25 + krisPulseAnim * 4.5;
      (fpRig.krisAuraMesh.material as THREE.MeshBasicMaterial).opacity =
        0.34 + Math.sin(elapsed * 4.2) * 0.08 + krisPulseAnim * 0.55;

      fpRig.rightArmGroup.position.set(
        0.28 + walkSwing * 0.35,
        -0.27 - idleBreath - basketDipAnim * 0.06 + Math.abs(walkSwing) * 0.35,
        -0.48
      );
      fpRig.rightArmGroup.rotation.set(0.12 + basketDipAnim * 0.22, -0.18, 0.06);

      // Spatial Audio & Rainforest Ambience
      camera.getWorldDirection(_camDir);
      camera.getWorldPosition(_vec3);
      soundEngine.updateSpatialHeadPose(
        { x: _vec3.x, y: _vec3.y, z: _vec3.z },
        { x: _camDir.x, y: _camDir.y, z: _camDir.z }
      );
      soundEngine.setUnderwaterMode(isUnderwater);
      soundEngine.setJungleBiomeIntensity(
        currentLoadedLocation === 'sumatera_utara' ||
        currentLoadedLocation === 'kalimantan' ||
        currentLoadedLocation === 'papua' ||
        currentLoadedLocation === 'bali' ||
        currentLoadedLocation === 'jawa_tengah' ||
        currentLoadedLocation === 'sulawesi_selatan' ||
        currentLoadedLocation === 'maluku'
      );

      // Active Location Wildlife AI Update
      if (tigerWarnCooldown > 0) tigerWarnCooldown -= delta;
      const playerMoveSpeedNow = isFlyingPlane
        ? planeSpeed
        : isRidingHorse
          ? Math.abs(horseSpeedCurrent)
          : isMoving
            ? wantsSprint
              ? 12.0
              : 7.2
            : 0;
      wildlifeSystem.update(delta, elapsed, playerPos, playerMoveSpeedNow, {
        onTigerWarning: (distMeters) => {
          if (tigerWarnCooldown <= 0) {
            tigerWarnCooldown = 4.6;
            callbacksRef.current.onToast(
              `Awas! Anda mendekati Harimau Sumatera (${distMeters} m) — Jaga jarak!`,
              'warn'
            );
          }
        },
        onTigerChallengeHit: (damage, pushDirX, pushDirZ) => {
          health = Math.max(0, health - damage);
          playerPos.x = THREE.MathUtils.clamp(playerPos.x + pushDirX * 0.55, WORLD_MIN_X + 10, WORLD_MAX_X - 10);
          playerPos.z = THREE.MathUtils.clamp(playerPos.z + pushDirZ * 0.55, WORLD_MIN_Z + 10, WORLD_MAX_Z - 10);
          if (health <= 0) {
            health = 85;
            isRidingHorse = false;
            horseRig.riderMeshGroup.visible = false;
            fpRig.rootGroup.visible = true;
            const d = getDestinationById(currentLoadedLocation);
            playerPos.set(
              d.trailheadPosition[0],
              Math.max(WATER_LEVEL_Y + 0.8, getWalkableSurfaceHeightAt(d.trailheadPosition[0], d.trailheadPosition[1])) + 1.68,
              d.trailheadPosition[1]
            );
            velY = 0;
            callbacksRef.current.onToast(`Terluka oleh Harimau! Kembali ke pos ${d.shortName}.`, 'warn');
          } else {
            callbacksRef.current.onToast(`Serangan Harimau Sumatera! (-${damage} Kesehatan)`, 'warn');
          }
        },
        onPlayTigerRoar: (intensity) => soundEngine.playTigerRoar(intensity),
        onPlayElephantCall: () => soundEngine.playElephantTrumpet(0.72),
        onPlayDeerStartle: () => soundEngine.playDeerStartle(),
        onPlayBirdCall: (species) =>
          species === 'cenderawasih' || species === 'jalak_bali' || species === 'kakatua_maluku'
            ? soundEngine.playBirdOfParadiseCall(0.76)
            : soundEngine.playHornbillCall(0.72),
        onPlayOrangutanCall: () => soundEngine.playOrangutanCall(0.7)
      });

      villageSystem.update(delta, elapsed, nightFactor, playerPos);
      if (activeDialogueNpcId) {
        if (villageSystem.getVillagerWorldPosition(activeDialogueNpcId, _vec3)) {
          if (Math.hypot(playerPos.x - _vec3.x, playerPos.z - _vec3.z) > 8.2) {
            activeDialogueNpcId = null;
            callbacksRef.current.onVillageDialogueChange?.(null);
          }
        } else {
          activeDialogueNpcId = null;
          callbacksRef.current.onVillageDialogueChange?.(null);
        }
      }

      if (!isUnderwater && tigerWarnCooldown <= 0 && health < 100) {
        health = Math.min(100, health + 1.2 * delta);
      }

      posSyncTimer += delta;
      if (posSyncTimer >= 6.0) {
        posSyncTimer = 0;
        if (playerPos.distanceTo(lastSyncedVec) >= 2.0) {
          lastSyncedVec.copy(playerPos);
          callbacksRef.current.onPositionSync?.(getCurrentPos());
        }
      }

      hudTimer += delta;
      if (hudTimer >= 0.1) {
        hudTimer = 0;
        const basketTotal =
          basket.salak +
          basket.manggis +
          basket.rambutan +
          basket.mangga +
          basket.pisang +
          basket.durian +
          basket.nangka;
        const currentSpeedMs = isFlyingPlane
          ? planeSpeed
          : isRidingHorse
            ? Math.abs(horseSpeedCurrent)
            : isSailingBoat
              ? Math.abs(moveZ > 0 ? (wantsSprint ? 62 : 34) : 8)
              : isMoving
                ? wantsSprint
                  ? 12.0
                  : 7.2
                : 0;

        callbacksRef.current.onStatsUpdate({
          health: Math.round(health),
          stamina: Math.round(stamina),
          oxygen: Math.round(oxygen),
          isInWater,
          isUnderwater,
          isSailingBoat,
          isRidingHorse,
          isFlyingPlane,
          horseViewMode,
          currentBiome: currentBiomeNow,
          activeZone: currentLoadedLocation,
          timeOfDayMode: mode,
          timeOfDayLabel: getTimeLabelFromPhase(cyclePhase),
          basketTotal,
          speedKmh: Math.round(currentSpeedMs * 3.6),
          altitudeMeters: Math.max(0, Math.round(playerPos.y - WATER_LEVEL_Y)),
          kerisUnlocked,
          xrMode: activeXrMode,
          vrSupported,
          arSupported
        });

        callbacksRef.current.onMiniMapUpdate({
          playerX: playerPos.x,
          playerZ: playerPos.z,
          yawRadians: yaw,
          horseX: horsePos.x,
          horseZ: horsePos.z,
          boatX: worldController.pinisiShip.position.x,
          boatZ: worldController.pinisiShip.position.z,
          planeX: planePos.x,
          planeZ: planePos.z,
          isRidingHorse,
          isSailingBoat,
          isFlyingPlane,
          activeDestinationId: activeDestinationRef.current,
          activeZone: currentLoadedLocation,
          relics
        });

        const distList: DestinationDistanceInfo[] = NUSANTARA_DESTINATIONS.map((dest) => {
          const dx = dest.position[0] - playerPos.x;
          const dz = dest.position[1] - playerPos.z;
          return {
            id: dest.id,
            name: dest.shortName,
            distanceMeters: Math.round(Math.hypot(dx, dz)),
            bearingLabel: bearingToText(dx, dz)
          };
        });
        callbacksRef.current.onDistancesUpdate(distList);

        let nearby: NearbyInteractable | null = null;
        if (isFlyingPlane) {
          nearby = {
            kind: 'plane',
            label: 'Mendarat & Keluar dari Pesawat Perintis',
            hintKey: 'E'
          };
        } else if (isRidingHorse) {
          nearby = {
            kind: 'horse',
            label: `Turun dari Kuda ([V] ${horseViewMode === 'first_person' ? '3rd Person' : '1st Person'})`,
            hintKey: 'E'
          };
        } else if (isSailingBoat) {
          nearby = {
            kind: 'boat',
            label: 'Berlabuh & Turun dari Kapal Pinisi',
            hintKey: 'E'
          };
        } else if (playerPos.distanceTo(planePos) < 8.5) {
          nearby = {
            kind: 'plane',
            label: 'Naiki Pesawat Perintis (Terbang Lintas Kepulauan)',
            hintKey: 'E'
          };
        } else if (playerPos.distanceTo(horsePos) < 5.0) {
          nearby = {
            kind: 'horse',
            label: 'Naiki Kuda Nusantara',
            hintKey: 'E'
          };
        }

        if (!nearby && playerPos.distanceTo(worldController.pinisiShip.position) < 9.5) {
          nearby = {
            kind: 'boat',
            label: 'Naiki Kapal Pinisi (Berlayar Lintas Pulau)',
            hintKey: 'E'
          };
        }
        if (!nearby) {
          const nearVillager = villageSystem.getNearestVillager(playerPos, 5.4);
          if (nearVillager) {
            nearby = {
              kind: 'villager',
              label:
                dialogueNpcIdRef.current === nearVillager.id
                  ? `Tutup Dialog ${nearVillager.name}`
                  : `Bicara dengan ${nearVillager.name} (${nearVillager.role})`,
              hintKey: 'E',
              id: nearVillager.id
            };
          }
        }
        if (!nearby) {
          for (const sign of worldController.signposts) {
            if (sign.zone === currentLoadedLocation && sign.position.distanceTo(playerPos) < 5.8) {
              nearby = {
                kind: 'signpost',
                label: `Buka Peta Nusantara (${sign.title})`,
                hintKey: 'E',
                id: sign.id
              };
              break;
            }
          }
        }
        if (!nearby) {
          for (const fruit of worldController.fruits) {
            if (!fruit.collected && fruit.zone === currentLoadedLocation && fruit.position.distanceTo(playerPos) < 4.2) {
              nearby = { kind: 'fruit', label: `Petik ${fruit.label}`, hintKey: 'E', id: fruit.id };
              break;
            }
          }
        }
        if (!nearby) {
          for (const relic of relics) {
            if (
              !relic.collected &&
              relic.biome === currentLoadedLocation &&
              Math.hypot(playerPos.x - relic.position[0], playerPos.y - 1.2 - relic.position[1], playerPos.z - relic.position[2]) < 5.2
            ) {
              nearby = { kind: 'relic', label: `Raih ${relic.name}`, hintKey: 'E', id: relic.id };
              break;
            }
          }
        }
        if (!nearby) {
          const obsAnimal = wildlifeSystem.getNearestObservable(playerPos, 12.0);
          if (obsAnimal) {
            nearby = {
              kind: 'wildlife',
              label: `Amati ${obsAnimal.displayName} (${Math.round(obsAnimal.distance)} m)`,
              hintKey: 'E',
              id: obsAnimal.id
            };
          }
        }
        if (!nearby && currentLoadedLocation === 'bali') {
          const baliCenter = getDestinationById('bali').position;
          if (Math.hypot(playerPos.x - baliCenter[0], playerPos.z - baliCenter[1]) < 9.5) {
            nearby = {
              kind: 'candi_portal',
              label: kerisUnlocked ? 'Pancarkan Keris Pusaka di Candi Lempuyang' : 'Selesaikan 9 Misi untuk Membuka Keris',
              hintKey: 'F'
            };
          }
        }
        if (!nearby && (isInWater || groundY < WATER_LEVEL_Y + 0.55)) {
          nearby = { kind: 'water', label: 'Sentuh Air / Panggil Pinisi [B]', hintKey: 'E' };
        }
        callbacksRef.current.onNearbyChange(nearby);
      }

      if (composer && !isSoftwareGl && !isXR) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    renderer.setAnimationLoop(animate);

    return () => {
      isDisposed = true;
      renderer.setAnimationLoop(null);
      if (activeXrSession) {
        void activeXrSession.end().catch(() => {});
      }
      soundEngine.setAircraftAudio(false, 0);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', clearAllKeys);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);

      wildlifeSystem.dispose();
      villageSystem.dispose();
      worldController.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full cursor-crosshair select-none touch-none" />;
};
