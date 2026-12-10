import * as THREE from 'three';
import { IslandZoneId, VillageDialogueState, VillageShopItem, getDestinationById } from './types';
import {
  WATER_LEVEL_Y,
  getLocationLocalHeightAt,
  getWalkableSurfaceHeightAt
} from './realisticTerrain';
import { attachLocalBuildingWithFallback } from './localModelAssets';

export type HouseArchitectureStyle = 'bali' | 'jawa' | 'panggung' | 'savana';
export type VillagerHeadwearStyle = 'udeng' | 'caping' | 'blangkon' | 'selendang' | 'ikat_adat';
export type VillagerPropStyle = 'none' | 'basket' | 'hoe' | 'lantern' | 'scroll';

interface VillageHousePlacement {
  lx: number;
  lz: number;
  rotY: number;
  style: HouseArchitectureStyle;
  scale?: number;
}

interface VillageStallPlacement {
  lx: number;
  lz: number;
  rotY: number;
  awningColor: number;
  style: HouseArchitectureStyle;
}

interface VillageNpcSpec {
  id: string;
  name: string;
  role: string;
  villageName: string;
  greeting: string;
  lore: string;
  missionTip: string;
  skinColor: number;
  topColor: number;
  sarungColor: number;
  accentColor: number;
  headwear: VillagerHeadwearStyle;
  prop: VillagerPropStyle;
  startLx: number;
  startLz: number;
  patrolLx: number;
  patrolLz: number;
  speed: number;
  isVendor?: boolean;
  shopName?: string;
  shopItems?: VillageShopItem[];
}

interface ActiveNpcActor {
  spec: VillageNpcSpec;
  group: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  startPos: THREE.Vector3;
  patrolPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  goingToPatrol: boolean;
  pauseTimer: number;
  phaseOffset: number;
  greetingWave: number;
}

export interface NearbyVillagerHit {
  id: string;
  name: string;
  role: string;
  distance: number;
  position: THREE.Vector3;
}

export interface LocationVillageSystem {
  zone: IslandZoneId;
  update: (delta: number, elapsed: number, nightFactor: number, playerPos: THREE.Vector3) => void;
  getNearestVillager: (playerPos: THREE.Vector3, maxDist: number) => NearbyVillagerHit | null;
  talkToVillager: (npcId: string, alreadyRewarded: boolean) => VillageDialogueState | null;
  getShopItem: (npcId: string, itemId: string) => VillageShopItem | null;
  getVillagerWorldPosition: (npcId: string, out: THREE.Vector3) => boolean;
  dispose: () => void;
}

const _scratchDir = new THREE.Vector3();
const _scratchNext = new THREE.Vector3();

function disposeVillageTree(root: THREE.Object3D, protectedTex: Set<THREE.Texture>): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map && !protectedTex.has(std.map)) std.map.dispose();
        if (std.bumpMap && !protectedTex.has(std.bumpMap)) std.bumpMap.dispose();
        m.dispose();
      });
    } else if (mat) {
      const std = mat as THREE.MeshStandardMaterial;
      if (std.map && !protectedTex.has(std.map)) std.map.dispose();
      if (std.bumpMap && !protectedTex.has(std.bumpMap)) std.bumpMap.dispose();
      mat.dispose();
    }
  });
}

/**
 * Multi-part culturally authentic Rumah Desa Nusantara (10+ parts, grounded at y = 0).
 */
function createRumahDesaMesh(
  style: HouseArchitectureStyle,
  barkTex: THREE.Texture,
  rattanTex: THREE.Texture,
  sharedNightWindows: THREE.MeshStandardMaterial[],
  sharedLanternBulbs: THREE.MeshStandardMaterial[]
): THREE.Group {
  const house = new THREE.Group();

  const stoneColor = style === 'bali' ? 0x6b6761 : style === 'savana' ? 0x8a7d6b : 0x5f6368;
  const wallColor =
    style === 'bali'
      ? 0xb45309
      : style === 'jawa'
        ? 0x7c4a26
        : style === 'panggung'
          ? 0x8b5a2b
          : 0xb69567;
  const trimColor = style === 'bali' ? 0xe7e5e4 : style === 'jawa' ? 0xf5ecd9 : 0x4b2e19;
  const roofColor =
    style === 'bali'
      ? 0x2f2923
      : style === 'jawa'
        ? 0x9a3412
        : style === 'panggung'
          ? 0x3b332d
          : 0xa17c42;

  const stoneMat = new THREE.MeshStandardMaterial({ color: stoneColor, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x52341e, roughness: 0.86 });
  const wallMat = new THREE.MeshStandardMaterial({ map: rattanTex, color: wallColor, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.9 });
  const doorMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x3a2112, roughness: 0.75 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.65 });

  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
    roughness: 0.25
  });
  sharedNightWindows.push(windowGlassMat);

  const lanternBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.25,
    roughness: 0.2
  });
  sharedLanternBulbs.push(lanternBulbMat);

  const deckY = style === 'panggung' ? 1.25 : 0.45;
  const houseW = style === 'jawa' ? 5.6 : 4.8;
  const houseD = style === 'jawa' ? 5.0 : 4.4;
  const wallH = style === 'jawa' ? 2.45 : 2.25;

  // 1. Stone Umpak Foundation / Plinth
  if (style === 'panggung') {
    for (const px of [-2.0, 0, 2.0]) {
      for (const pz of [-1.9, 0.2, 2.2]) {
        const stoneFoot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.46), stoneMat);
        stoneFoot.position.set(px, 0.14, pz);
        house.add(stoneFoot);
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, deckY, 8), woodMat);
        stilt.position.set(px, deckY * 0.5 + 0.1, pz);
        stilt.castShadow = true;
        house.add(stilt);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(houseW + 0.6, 0.22, houseD + 1.5), woodMat);
    deck.position.set(0, deckY, 0.5);
    deck.castShadow = true;
    deck.receiveShadow = true;
    house.add(deck);
  } else {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(houseW + 0.85, deckY, houseD + 1.55), stoneMat);
    plinth.position.set(0, deckY * 0.5, 0.48);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    house.add(plinth);
  }

  // Front entrance stairs leading to veranda
  const stepCount = style === 'panggung' ? 4 : 2;
  for (let s = 0; s < stepCount; s++) {
    const frac = (s + 1) / stepCount;
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 0.34), style === 'panggung' ? woodMat : stoneMat);
    stepMesh.position.set(0, deckY * frac - 0.08, houseD * 0.5 + 1.35 + (stepCount - 1 - s) * 0.32);
    stepMesh.receiveShadow = true;
    house.add(stepMesh);
  }

  // 2. Main House Walls & Trim Band
  const bodyZ = -0.2;
  const body = new THREE.Mesh(new THREE.BoxGeometry(houseW, wallH, houseD), wallMat);
  body.position.set(0, deckY + wallH * 0.5, bodyZ);
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(houseW + 0.1, 0.45, houseD + 0.1), trimMat);
  lowerTrim.position.set(0, deckY + 0.24, bodyZ);
  house.add(lowerTrim);

  // 3. Veranda Timber Columns & Roof Support
  const verandaZ = bodyZ + houseD * 0.5 + 1.15;
  for (const vx of [-houseW * 0.46, -0.95, 0.95, houseW * 0.46]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, wallH + 0.1, 8), woodMat);
    col.position.set(vx, deckY + wallH * 0.5, verandaZ);
    col.castShadow = true;
    house.add(col);
  }

  // 4. Front Wooden Door + Frame
  const frontWallZ = bodyZ + houseD * 0.5 + 0.03;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.82, 0.12), trimMat);
  doorFrame.position.set(0, deckY + 0.92, frontWallZ);
  house.add(doorFrame);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.7, 0.14), doorMat);
  doorPanel.position.set(0, deckY + 0.88, frontWallZ + 0.02);
  house.add(doorPanel);

  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), brassMat);
  handle.position.set(0.32, deckY + 0.88, frontWallZ + 0.11);
  house.add(handle);

  // 5. Latticed Glowing Windows (Front + Sides)
  for (const wx of [-houseW * 0.3, houseW * 0.3]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.1), woodMat);
    frame.position.set(wx, deckY + 1.25, frontWallZ);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.12), windowGlassMat);
    glass.position.set(wx, deckY + 1.25, frontWallZ + 0.01);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.14), woodMat);
    mullionV.position.set(wx, deckY + 1.25, frontWallZ + 0.02);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.14), woodMat);
    mullionH.position.set(wx, deckY + 1.25, frontWallZ + 0.02);
    house.add(frame, glass, mullionV, mullionH);
  }

  for (const sx of [-1, 1]) {
    const sideX = sx * (houseW * 0.5 + 0.03);
    const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.95), woodMat);
    sFrame.position.set(sideX, deckY + 1.25, bodyZ);
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.66, 0.78), windowGlassMat);
    sGlass.position.set(sideX + sx * 0.01, deckY + 1.25, bodyZ);
    house.add(sFrame, sGlass);
  }

  // 6. Culturally Styled Roof Geometry
  const roofBaseY = deckY + wallH;
  if (style === 'jawa') {
    // Javanese Joglo: Broad outer limasan eaves + tall central pyramid tajug crown
    const outerEaves = new THREE.Mesh(new THREE.ConeGeometry(4.85, 1.35, 4), roofMat);
    outerEaves.scale.set(1.06, 1.0, 1.18);
    outerEaves.position.set(0, roofBaseY + 0.62, bodyZ + 0.55);
    outerEaves.rotation.y = Math.PI / 4;
    outerEaves.castShadow = true;
    house.add(outerEaves);

    const upperCrown = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.75, 4), roofMat);
    upperCrown.scale.set(1.02, 1.0, 1.08);
    upperCrown.position.set(0, roofBaseY + 1.75, bodyZ + 0.35);
    upperCrown.rotation.y = Math.PI / 4;
    upperCrown.castShadow = true;
    house.add(upperCrown);
  } else if (style === 'bali') {
    // Balinese tiered ijuk roof + terracotta crown finial (murda)
    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.2, 4), roofMat);
    mainRoof.scale.set(1.02, 1.0, 1.22);
    mainRoof.position.set(0, roofBaseY + 1.0, bodyZ + 0.55);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.castShadow = true;
    house.add(mainRoof);

    const murda = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75, 8), trimMat);
    murda.position.set(0, roofBaseY + 2.3, bodyZ + 0.55);
    house.add(murda);
  } else if (style === 'savana') {
    // High thatched dome-conical roof
    const domeRoof = new THREE.Mesh(new THREE.ConeGeometry(4.35, 2.7, 12), roofMat);
    domeRoof.scale.set(1.04, 1.0, 1.18);
    domeRoof.position.set(0, roofBaseY + 1.25, bodyZ + 0.5);
    domeRoof.castShadow = true;
    house.add(domeRoof);
  } else {
    // Panggung pitched gable roof + ridge beam + veranda overhang
    const gableRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.55, houseW + 1.4, 3), roofMat);
    gableRoof.rotation.z = Math.PI / 2;
    gableRoof.rotation.x = Math.PI / 6;
    gableRoof.scale.set(0.55, 1.0, 1.22);
    gableRoof.position.set(0, roofBaseY + 0.95, bodyZ + 0.35);
    gableRoof.castShadow = true;
    house.add(gableRoof);

    const verandaEave = new THREE.Mesh(new THREE.BoxGeometry(houseW + 1.1, 0.14, 1.85), roofMat);
    verandaEave.rotation.x = 0.24;
    verandaEave.position.set(0, roofBaseY - 0.1, verandaZ - 0.25);
    house.add(verandaEave);
  }

  // 7. Porch Bamboo Bench (Lincak) + Hanging Oil Lantern + Harvest Basket
  const benchGroup = new THREE.Group();
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.56), wallMat);
  benchSeat.position.y = 0.36;
  benchGroup.add(benchSeat);
  for (const bx of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.48), woodMat);
    leg.position.set(bx, 0.18, 0);
    benchGroup.add(leg);
  }
  benchGroup.position.set(-houseW * 0.3, deckY, verandaZ - 0.32);
  house.add(benchGroup);

  const basketMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.36, 10), wallMat);
  basketMesh.position.set(houseW * 0.32, deckY + 0.18, verandaZ - 0.28);
  house.add(basketMesh);

  // Hanging terrace lantern near doorway
  const lanternCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), woodMat);
  lanternCord.position.set(0.82, deckY + wallH - 0.22, verandaZ - 0.08);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 6), brassMat);
  lanternCap.position.set(0.82, deckY + wallH - 0.44, verandaZ - 0.08);
  const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lanternBulbMat);
  lanternBulb.position.set(0.82, deckY + wallH - 0.55, verandaZ - 0.08);
  house.add(lanternCord, lanternCap, lanternBulb);

  return house;
}

/**
 * Traditional Indonesian Market Stall / Warung Desa Nusantara (counter, awning, baskets, fruits, drinks, lantern).
 */
function createWarungDesaMesh(
  awningColor: number,
  barkTex: THREE.Texture,
  rattanTex: THREE.Texture,
  sharedLanternBulbs: THREE.MeshStandardMaterial[]
): THREE.Group {
  const stall = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x5c3a21, roughness: 0.86 });
  const bambooMat = new THREE.MeshStandardMaterial({ map: rattanTex, color: 0xb68448, roughness: 0.82 });
  const awningMat = new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.72, side: THREE.DoubleSide });
  const trimAwningMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75, side: THREE.DoubleSide });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.35,
    roughness: 0.2
  });
  sharedLanternBulbs.push(lanternMat);

  // Raised wooden floor deck
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 2.5), woodMat);
  floor.position.set(0, 0.11, 0);
  floor.receiveShadow = true;
  floor.castShadow = true;
  stall.add(floor);

  // 4 bamboo corner posts
  for (const [px, pz, h] of [
    [-1.7, -1.05, 2.65],
    [1.7, -1.05, 2.65],
    [-1.7, 1.05, 2.3],
    [1.7, 1.05, 2.3]
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, h, 7), woodMat);
    post.position.set(px, 0.2 + h * 0.5, pz);
    post.castShadow = true;
    stall.add(post);
  }

  // Front counter + woven bamboo skirt
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.12, 0.82), woodMat);
  counterTop.position.set(0, 1.06, 0.78);
  counterTop.castShadow = true;
  stall.add(counterTop);

  const counterSkirt = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.82, 0.68), bambooMat);
  counterSkirt.position.set(0, 0.62, 0.78);
  stall.add(counterSkirt);

  // Back display shelf
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.65, 0.12), bambooMat);
  backWall.position.set(0, 1.05, -1.02);
  stall.add(backWall);

  const backShelf = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.1, 0.48), woodMat);
  backShelf.position.set(0, 1.28, -0.75);
  stall.add(backShelf);

  // Sloped festive market awning roof + cloth valence
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 3.05), awningMat);
  roof.position.set(0, 2.68, 0.1);
  roof.rotation.x = 0.16;
  roof.castShadow = true;
  stall.add(roof);

  const valence = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 0.08), trimAwningMat);
  valence.position.set(0, 2.34, 1.56);
  stall.add(valence);

  // Colorful tropical fruit baskets (bakul) & clay drink kendi on counter
  const fruitColors = [0xfacc15, 0xef4444, 0x7e22ce, 0x84cc16, 0xf97316];
  for (let b = 0; b < 3; b++) {
    const bx = -1.05 + b * 0.72;
    const bakul = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.22, 10), bambooMat);
    bakul.position.set(bx, 1.22, 0.78);
    stall.add(bakul);

    const fMat = new THREE.MeshStandardMaterial({ color: fruitColors[(b + Math.round(awningColor)) % fruitColors.length], roughness: 0.35 });
    for (let k = 0; k < 4; k++) {
      const fruitOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 6), fMat);
      fruitOrb.position.set(bx + ((k % 2) - 0.5) * 0.14, 1.35 + (k > 1 ? 0.06 : 0), 0.76 + (k > 1 ? 0.06 : -0.04));
      stall.add(fruitOrb);
    }
  }

  // Clay kendi + wooden serving tray on right side of counter
  const kendiBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), clayMat);
  kendiBody.position.set(1.12, 1.26, 0.78);
  const kendiNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.2, 8), clayMat);
  kendiNeck.position.set(1.12, 1.44, 0.78);
  stall.add(kendiBody, kendiNeck);

  // Side wooden bench for visitors
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.46), bambooMat);
  bench.position.set(0, 0.42, 1.52);
  for (const lx of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.4), woodMat);
    leg.position.set(lx, 0.2, 1.52);
    stall.add(leg);
  }
  stall.add(bench);

  // Glowing hanging lantern under awning
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 5), woodMat);
  cord.position.set(0, 2.34, 1.15);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), lanternMat);
  bulb.position.set(0, 2.12, 1.15);
  stall.add(cord, bulb);

  return stall;
}

function createVillageLanternPost(
  barkTex: THREE.Texture,
  sharedLanternBulbs: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x4b2e19, roughness: 0.88 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
    roughness: 0.2
  });
  sharedLanternBulbs.push(bulbMat);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.75, 7), woodMat);
  post.position.y = 1.38;
  post.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), woodMat);
  arm.position.set(0.24, 2.68, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), woodMat);
  cap.position.set(0.45, 2.58, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), bulbMat);
  bulb.position.set(0.45, 2.42, 0);
  g.add(post, arm, cap, bulb);
  return g;
}

/**
 * Articulated Indonesian NPC Villager (grounded cleanly at y = 0, ready to walk & wave).
 */
function createVillageNpcActorMesh(spec: VillageNpcSpec): Omit<
  ActiveNpcActor,
  'startPos' | 'patrolPos' | 'targetPos' | 'goingToPatrol' | 'pauseTimer' | 'phaseOffset' | 'greetingWave'
> {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinColor, roughness: 0.65 });
  const topMat = new THREE.MeshStandardMaterial({ color: spec.topColor, roughness: 0.78 });
  const sarungMat = new THREE.MeshStandardMaterial({ color: spec.sarungColor, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  // Hip-pivoted Legs (y = 0.72 -> ground at y = 0)
  const makeLeg = (xOff: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.72, 0);
    const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.56, 8), sarungMat);
    trouser.position.y = -0.28;
    trouser.castShadow = true;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.2, 8), skinMat);
    calf.position.y = -0.58;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), sandalMat);
    foot.position.set(0, -0.68, 0.04);
    legGroup.add(trouser, calf, foot);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  root.add(leftLeg, rightLeg);

  // Torso + Batik/Adat Waist Sash (Sabuk / Kain)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.58, 10), topMat);
  torso.position.y = 1.01;
  torso.castShadow = true;
  root.add(torso);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.225, 0.16, 10), accentMat);
  sash.position.y = 0.78;
  root.add(sash);

  // Neck + Head Group
  const head = new THREE.Group();
  head.position.set(0, 1.44, 0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 8), skinMat);
  neck.position.y = -0.08;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skinMat);
  skull.scale.set(0.95, 1.06, 0.98);
  skull.castShadow = true;

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairBack.rotation.x = -0.25;
  hairBack.position.set(0, 0.02, -0.02);

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
  leftEye.position.set(-0.058, 0.02, 0.145);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
  rightEye.position.set(0.058, 0.02, 0.145);

  head.add(neck, skull, hairBack, leftEye, rightEye);

  // Traditional Regional Headwear
  if (spec.headwear === 'caping') {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xd6b06b, roughness: 0.9, side: THREE.DoubleSide });
    const caping = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.18, 14), hatMat);
    caping.position.y = 0.18;
    caping.castShadow = true;
    head.add(caping);
  } else if (spec.headwear === 'udeng') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 14), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.1;
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 6), accentMat);
    knot.position.set(0, 0.17, 0.13);
    head.add(band, knot);
  } else if (spec.headwear === 'blangkon') {
    const blangkon = new THREE.Mesh(new THREE.SphereGeometry(0.182, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), accentMat);
    blangkon.position.y = 0.06;
    const mondolan = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), accentMat);
    mondolan.position.set(0, 0.06, -0.18);
    head.add(blangkon, mondolan);
  } else if (spec.headwear === 'selendang') {
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.19, 0.15, 10), accentMat);
    hood.position.set(0, 0.09, -0.01);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), hairMat);
    bun.position.set(0, 0.04, -0.18);
    head.add(hood, bun);
  } else {
    // ikat_adat headband + feather crest
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.032, 6, 14), accentMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.09;
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 5), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 }));
    feather.rotation.z = -0.35;
    feather.position.set(0.11, 0.2, -0.04);
    head.add(headband, feather);
  }

  root.add(head);

  // Shoulder-pivoted Arms
  const makeArm = (xOff: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOff, 1.25, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.24, 8), topMat);
    sleeve.position.y = -0.12;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 8), skinMat);
    forearm.position.y = -0.34;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
    hand.position.y = -0.49;
    armGroup.add(sleeve, forearm, hand);
    return armGroup;
  };
  const leftArm = makeArm(-0.24);
  const rightArm = makeArm(0.24);
  root.add(leftArm, rightArm);

  // Villager Props (attached to left arm so right arm stays free to wave!)
  if (spec.prop === 'basket') {
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.11, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
    );
    basket.position.set(-0.04, -0.52, 0.06);
    leftArm.add(basket);
  } else if (spec.prop === 'hoe') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.024, 1.15, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.85 })
    );
    stick.rotation.x = 0.55;
    stick.position.set(0, -0.36, 0.18);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.12, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.7 })
    );
    blade.position.set(0, -0.78, 0.48);
    leftArm.add(stick, blade);
  } else if (spec.prop === 'lantern') {
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
    );
    lantern.position.set(0, -0.56, 0.08);
    leftArm.add(lantern);
  } else if (spec.prop === 'scroll') {
    const scroll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 })
    );
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0, -0.49, 0.08);
    leftArm.add(scroll);
  }

  return {
    spec,
    group: root,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg
  };
}

const VILLAGE_HOUSES_BY_ZONE: Record<IslandZoneId, VillageHousePlacement[]> = {
  bali: [
    { lx: 20, lz: 28, rotY: -2.25, style: 'bali' },
    { lx: 25, lz: 15, rotY: -1.75, style: 'bali' },
    { lx: -25, lz: 20, rotY: 1.35, style: 'bali' },
    { lx: 28, lz: 35, rotY: -2.6, style: 'bali' },
    { lx: -20, lz: 32, rotY: 2.0, style: 'bali' }
  ],
  sumatera_utara: [
    { lx: 49, lz: 31, rotY: -2.2, style: 'panggung' },
    { lx: 33, lz: 15, rotY: -0.95, style: 'panggung' },
    { lx: 56, lz: 22, rotY: -1.65, style: 'panggung' },
    { lx: 42, lz: 37, rotY: -2.85, style: 'panggung' },
    { lx: -17, lz: -1, rotY: 0.85, style: 'panggung' }
  ],
  jawa_tengah: [
    { lx: 22, lz: 34, rotY: -1.9, style: 'jawa' },
    { lx: 31, lz: 20, rotY: -2.35, style: 'jawa' },
    { lx: -24, lz: 38, rotY: 1.75, style: 'jawa' },
    { lx: 18, lz: 46, rotY: -2.8, style: 'jawa' },
    { lx: -19, lz: 24, rotY: 1.15, style: 'jawa' }
  ],
  jawa_timur: [
    { lx: 52, lz: 22, rotY: -1.7, style: 'jawa' },
    { lx: 46, lz: 7, rotY: -2.5, style: 'jawa' },
    { lx: 34, lz: 32, rotY: 2.1, style: 'jawa' },
    { lx: 56, lz: 12, rotY: -2.1, style: 'jawa' },
    { lx: 48, lz: 34, rotY: -2.75, style: 'jawa' }
  ],
  ntt: [
    { lx: -27, lz: 24, rotY: 0.65, style: 'savana' },
    { lx: -14, lz: 36, rotY: 2.6, style: 'savana' },
    { lx: 18, lz: 28, rotY: -1.65, style: 'savana' },
    { lx: -33, lz: 35, rotY: 0.9, style: 'savana' },
    { lx: 9, lz: 35, rotY: -2.3, style: 'savana' }
  ],
  kalimantan: [
    { lx: 34, lz: 26, rotY: -1.85, style: 'panggung' },
    { lx: 43, lz: 38, rotY: -2.2, style: 'panggung' },
    { lx: 45, lz: 18, rotY: -1.45, style: 'panggung' },
    { lx: -35, lz: -25, rotY: 0.5, style: 'panggung' },
    { lx: -23, lz: -26, rotY: -0.3, style: 'panggung' }
  ],
  sulawesi_selatan: [
    { lx: -20, lz: 30, rotY: 1.2, style: 'panggung' },
    { lx: 18, lz: 26, rotY: -1.45, style: 'panggung' },
    { lx: 22, lz: 12, rotY: -2.05, style: 'panggung' },
    { lx: -19, lz: 17, rotY: 0.85, style: 'panggung' },
    { lx: 15, lz: 38, rotY: -2.35, style: 'panggung' }
  ],
  maluku: [
    { lx: -35, lz: 30, rotY: 0.65, style: 'panggung' },
    { lx: -14, lz: 17, rotY: -1.45, style: 'panggung' },
    { lx: -27, lz: 7, rotY: 0.25, style: 'panggung' },
    { lx: -16, lz: 34, rotY: -2.4, style: 'panggung' },
    { lx: -38, lz: 18, rotY: 0.95, style: 'panggung' }
  ],
  papua: [
    { lx: -20, lz: 16, rotY: 0.95, style: 'savana' },
    { lx: 15, lz: 18, rotY: -1.1, style: 'savana' },
    { lx: -15, lz: 30, rotY: 2.25, style: 'savana' },
    { lx: 12, lz: 30, rotY: -2.2, style: 'savana' },
    { lx: 20, lz: 8, rotY: -1.55, style: 'savana' }
  ]
};

const VILLAGE_WARUNGS_BY_ZONE: Record<IslandZoneId, VillageStallPlacement[]> = {
  bali: [
    { lx: -15, lz: 19, rotY: 1.25, awningColor: 0xd97706, style: 'bali' },
    { lx: 13, lz: 24, rotY: -1.35, awningColor: 0xbe123c, style: 'bali' }
  ],
  sumatera_utara: [
    { lx: 38, lz: 25, rotY: -0.9, awningColor: 0x991b1b, style: 'panggung' },
    { lx: 50, lz: 19, rotY: -1.95, awningColor: 0x0f766e, style: 'panggung' }
  ],
  jawa_tengah: [
    { lx: 11, lz: 31, rotY: -1.35, awningColor: 0xb45309, style: 'jawa' },
    { lx: -12, lz: 33, rotY: 1.45, awningColor: 0x15803d, style: 'jawa' }
  ],
  jawa_timur: [
    { lx: 41, lz: 28, rotY: -2.45, awningColor: 0xc2410c, style: 'jawa' },
    { lx: 34, lz: 15, rotY: 0.72, awningColor: 0x0369a1, style: 'jawa' }
  ],
  ntt: [
    { lx: -20, lz: 31, rotY: 0.45, awningColor: 0xb45309, style: 'savana' },
    { lx: 11, lz: 26, rotY: -0.85, awningColor: 0x0f766e, style: 'savana' }
  ],
  kalimantan: [
    { lx: 28, lz: 28, rotY: 1.15, awningColor: 0x4d7c0f, style: 'panggung' },
    { lx: 34, lz: 12, rotY: -1.6, awningColor: 0xb45309, style: 'panggung' }
  ],
  sulawesi_selatan: [
    { lx: -10, lz: 28, rotY: 1.2, awningColor: 0x991b1b, style: 'panggung' },
    { lx: 10, lz: 27, rotY: -1.3, awningColor: 0xb45309, style: 'panggung' }
  ],
  maluku: [
    { lx: -29, lz: 19, rotY: 0.45, awningColor: 0xbe185d, style: 'panggung' },
    { lx: -19, lz: 25, rotY: -1.2, awningColor: 0x0f766e, style: 'panggung' }
  ],
  papua: [
    { lx: -12, lz: 14, rotY: 0.55, awningColor: 0x0e7490, style: 'savana' },
    { lx: 9, lz: 22, rotY: -1.1, awningColor: 0xb45309, style: 'savana' }
  ]
};

const VILLAGE_NPCS_BY_ZONE: Record<IslandZoneId, VillageNpcSpec[]> = {
  bali: [
    {
      id: 'npc_bali_made',
      name: 'Pak Made Subak',
      role: 'Petani Irigasi Subak',
      villageName: 'Desa Adat Jatiluwih',
      greeting: 'Om Swastyastu, Penjelajah! Selamat datang di lembah hijau Jatiluwih.',
      lore: 'Sistem pengairan Subak membagi air Gunung Agung ke seluruh sawah terasering secara adil sejak abad ke-11.',
      missionTip: 'Berdirilah di dekat Gerbang Candi Bentar Lempuyang untuk meraih Cahaya Subak dengan tombol [E].',
      skinColor: 0xc68b59,
      topColor: 0xf8fafc,
      sarungColor: 0x334155,
      accentColor: 0xfbbf24,
      headwear: 'udeng',
      prop: 'hoe',
      startLx: 12,
      startLz: 20,
      patrolLx: 17,
      patrolLz: 26,
      speed: 1.15
    },
    {
      id: 'npc_bali_sari',
      name: 'Ibu Luh Sari',
      role: 'Pedagang Buah & Jajanan Bali',
      villageName: 'Pasar Pagi Jatiluwih',
      greeting: 'Rahajeng semeng! Silakan pilih salak gula pasir, manggis, dan es daluman segar!',
      lore: 'Warung desa kami menampung hasil kebun warga Jatiluwih sekaligus menjual bekal sehat bagi para penjelajah.',
      missionTip: 'Anda bisa membeli bekal di lapak ini atau menjual buah hutan hasil petikan Anda.',
      skinColor: 0xd09565,
      topColor: 0xf43f5e,
      sarungColor: 0x7c2d12,
      accentColor: 0xfde047,
      headwear: 'selendang',
      prop: 'basket',
      startLx: -13.2,
      startLz: 19.8,
      patrolLx: -12.6,
      patrolLz: 20.4,
      speed: 0.75,
      isVendor: true,
      shopName: 'Warung Buah & Jajanan Jatiluwih',
      shopItems: [
        { id: 'bali_es_daluman', name: 'Es Daluman Bali', description: 'Minuman cincau hijau dingin penambah stamina', pricePoints: 35, healAmount: 15, staminaAmount: 45 },
        { id: 'bali_salak_box', name: 'Salak Gula Pasir Karangasem', description: 'Masuk keranjang buah + memulihkan tenaga', pricePoints: 45, healAmount: 12, staminaAmount: 25, rewardFruit: 'salak' },
        { id: 'bali_ayam_betutu', name: 'Nasi Campur Lawar Bali', description: 'Bekal lengkap pemulih kesehatan & stamina', pricePoints: 65, healAmount: 40, staminaAmount: 55 }
      ]
    },
    {
      id: 'npc_bali_wayan',
      name: 'Bli Wayan Kopi',
      role: 'Penjual Kopi Kintamani',
      villageName: 'Kedai Subak Bali',
      greeting: 'Mari mampir minum kopi Kintamani sebelum mendaki ke gerbang pura!',
      lore: 'Kopi arabika lereng gunung berapi Bali beraroma jeruk segar yang khas.',
      missionTip: 'Hutan rimba di sisi timur laut desa adalah habitat asli Burung Jalak Bali yang langka.',
      skinColor: 0xc28858,
      topColor: 0x7c2d12,
      sarungColor: 0x1e293b,
      accentColor: 0xf59e0b,
      headwear: 'udeng',
      prop: 'lantern',
      startLx: 11.2,
      startLz: 24.0,
      patrolLx: 10.7,
      patrolLz: 24.4,
      speed: 0.72,
      isVendor: true,
      shopName: 'Kedai Kopi Kintamani & Manggis',
      shopItems: [
        { id: 'bali_kopi_kintamani', name: 'Kopi Kintamani Hangat', description: 'Mengisi penuh tenaga penjelajah', pricePoints: 40, healAmount: 10, staminaAmount: 60 },
        { id: 'bali_manggis_segar', name: 'Manggis Jatiluwih', description: 'Tambah 1 Manggis ke keranjang buah', pricePoints: 45, healAmount: 15, staminaAmount: 20, rewardFruit: 'manggis' }
      ]
    },
    {
      id: 'npc_bali_ketut',
      name: 'Bli Ketut Pemangku',
      role: 'Penjaga Pura Lempuyang',
      villageName: 'Pelataran Lempuyang',
      greeting: 'Selamat datang di gerbang suci Lempuyang dengan latar Gunung Agung.',
      lore: 'Dua menara Candi Bentar melambangkan keseimbangan alam semesta antara Rwa Bhineda.',
      missionTip: 'Setelah semua 9 misi Nusantara selesai, kembalilah kemari dan tekan [F] dengan Keris Pusaka.',
      skinColor: 0xbd8252,
      topColor: 0xfef3c7,
      sarungColor: 0x1e293b,
      accentColor: 0xf59e0b,
      headwear: 'udeng',
      prop: 'lantern',
      startLx: 7,
      startLz: 11,
      patrolLx: 10,
      patrolLz: 16,
      speed: 0.95
    }
  ],
  sumatera_utara: [
    {
      id: 'npc_sumut_togar',
      name: 'Ompu Togar',
      role: 'Tetua Adat Batak',
      villageName: 'Huta Bolon Toba',
      greeting: 'Horas, Penjelajah! Angin Danau Toba membawa salam dari tanah Batak.',
      lore: 'Rumah Bolon berdiri di atas tiang kayu besar dengan ukiran gorga merah, putih, dan hitam sebagai simbol kehidupan.',
      missionTip: 'Seberangi jembatan kayu menuju Pulau Samosir di tengah Danau Toba untuk mengambil Pusaka Sinar Kaldera.',
      skinColor: 0xc28656,
      topColor: 0x1e293b,
      sarungColor: 0x7f1d1d,
      accentColor: 0xdc2626,
      headwear: 'ikat_adat',
      prop: 'scroll',
      startLx: 41,
      startLz: 23,
      patrolLx: 46,
      patrolLz: 29,
      speed: 1.0
    },
    {
      id: 'npc_sumut_sinaga',
      name: 'Inang Boru Sinaga',
      role: 'Pedagang Kedai Ulos & Kopi',
      villageName: 'Kampung Ulos Huta',
      greeting: 'Horas! Hangatkan badan dengan Kopi Sidikalang dan buah segar Bukit Barisan.',
      lore: 'Di balik rimba Bukit Barisan, Gajah Sumatera, Harimau Sumatera, dan Orangutan hidup berdampingan.',
      missionTip: 'Waspada bila berjalan masuk ke rimba lebat, jaga jarak aman jika bertemu Harimau Sumatera.',
      skinColor: 0xc99060,
      topColor: 0x991b1b,
      sarungColor: 0x1e1b4b,
      accentColor: 0xfbbf24,
      headwear: 'selendang',
      prop: 'basket',
      startLx: 36.5,
      startLz: 26.5,
      patrolLx: 37.2,
      patrolLz: 27.2,
      speed: 0.72,
      isVendor: true,
      shopName: 'Kedai Kopi Sidikalang & Ulos',
      shopItems: [
        { id: 'sumut_kopi_sidikalang', name: 'Kopi Sidikalang Toba', description: 'Menghangatkan tubuh & mengisi stamina penuh', pricePoints: 40, healAmount: 15, staminaAmount: 55 },
        { id: 'sumut_ombusen', name: 'Kue Ombus-Ombus & Teh Andaliman', description: 'Memulihkan kesehatan dan energi', pricePoints: 50, healAmount: 35, staminaAmount: 35 },
        { id: 'sumut_durian', name: 'Durian Medan Bukit Barisan', description: 'Masuk keranjang + memulihkan tenaga', pricePoints: 60, healAmount: 22, staminaAmount: 35, rewardFruit: 'durian' }
      ]
    },
    {
      id: 'npc_sumut_ucok',
      name: 'Bang Ucok Toba',
      role: 'Penjual Hasil Danau & Hutan',
      villageName: 'Pasar Huta Toba',
      greeting: 'Horas, Lae! Ikan arsik hangat dan pisang Barisan siap dibawa berpetualang!',
      lore: 'Warga kampung hidup rukun dari bertani di lereng kaldera dan menjaring ikan di Danau Toba.',
      missionTip: 'Gajah Sumatera sering terlihat berjalan santai di hutan utara desa.',
      skinColor: 0xb97e4f,
      topColor: 0x0f766e,
      sarungColor: 0x1e293b,
      accentColor: 0xfbbf24,
      headwear: 'caping',
      prop: 'basket',
      startLx: 48.2,
      startLz: 18.8,
      patrolLx: 47.6,
      patrolLz: 19.6,
      speed: 0.75,
      isVendor: true,
      shopName: 'Lapak Ikan Arsik & Buah Toba',
      shopItems: [
        { id: 'sumut_arsik', name: 'Bekal Ikan Arsik Toba', description: 'Pemulih kesehatan kuat usai menjelajah rimba', pricePoints: 70, healAmount: 48, staminaAmount: 45 },
        { id: 'sumut_pisang', name: 'Pisang Raja Barisan', description: 'Tambah 1 Pisang ke keranjang buah', pricePoints: 35, healAmount: 10, staminaAmount: 25, rewardFruit: 'pisang' }
      ]
    },
    {
      id: 'npc_sumut_maruli',
      name: 'Bang Maruli',
      role: 'Nelayan Danau Toba',
      villageName: 'Tepi Kaldera Toba',
      greeting: 'Horas! Air Danau Toba jernih meski sangat dalam karena kaldera purba.',
      lore: 'Pulau Samosir di tengah danau hampir seluas negara Singapura dan menjadi pusat budaya Batak Toba.',
      missionTip: 'Gunakan jembatan kayu dari tepi timur ini untuk menyeberang ke Samosir.',
      skinColor: 0xb67b4b,
      topColor: 0x0f766e,
      sarungColor: 0x334155,
      accentColor: 0x38bdf8,
      headwear: 'caping',
      prop: 'lantern',
      startLx: 22,
      startLz: 6,
      patrolLx: 26,
      patrolLz: 11,
      speed: 1.15
    }
  ],
  jawa_tengah: [
    {
      id: 'npc_jateng_karto',
      name: 'Mbah Karto',
      role: 'Juru Kunci Candi',
      villageName: 'Desa Borobudur Kedu',
      greeting: 'Sugeng rawuh, Nak. Candi Borobudur selalu berdiri kokoh menyapa mentari pagi.',
      lore: 'Susunan stupa melingkar di atas melambangkan ketenangan batin manusia di antara lembah Kedu dan Gunung Merapi.',
      missionTip: 'Daki tangga selatan Candi Borobudur menuju pelataran utama untuk meraih Lentera Stupa.',
      skinColor: 0xbe8352,
      topColor: 0x451a03,
      sarungColor: 0x78350f,
      accentColor: 0xd97706,
      headwear: 'blangkon',
      prop: 'lantern',
      startLx: 8,
      startLz: 22,
      patrolLx: 13,
      patrolLz: 26,
      speed: 0.92
    },
    {
      id: 'npc_jateng_sri',
      name: 'Ibu Sri Wahyuni',
      role: 'Pedagang Warung Sawah Kedu',
      villageName: 'Dukuh Sawah Kedu',
      greeting: 'Monggo pinarak! Nasi liwet, gudeg hangat, dan mangga manis baru matang!',
      lore: 'Abu vulkanik Merapi yang kaya mineral menjadikan dataran Kedu salah satu lumbung pangan utama Jawa.',
      missionTip: 'Lihat ke langit sekitar Merapi untuk mengamati Elang Jawa (Garuda Nusantara).',
      skinColor: 0xc98f60,
      topColor: 0x15803d,
      sarungColor: 0x422006,
      accentColor: 0xfacc15,
      headwear: 'caping',
      prop: 'basket',
      startLx: 9.2,
      startLz: 31.0,
      patrolLx: 9.6,
      patrolLz: 31.8,
      speed: 0.72,
      isVendor: true,
      shopName: 'Warung Gudeg & Buah Ibu Sri',
      shopItems: [
        { id: 'jateng_gudeg', name: 'Nasi Gudeg Kedu Komplit', description: 'Memulihkan kesehatan dan stamina maksimal', pricePoints: 65, healAmount: 45, staminaAmount: 50 },
        { id: 'jateng_mangga', name: 'Mangga Harum Manis Kedu', description: 'Tambah 1 Mangga ke keranjang', pricePoints: 40, healAmount: 14, staminaAmount: 24, rewardFruit: 'mangga' },
        { id: 'jateng_nangka', name: 'Nangka Masak Pohon', description: 'Tambah 1 Nangka ke keranjang', pricePoints: 45, healAmount: 18, staminaAmount: 24, rewardFruit: 'nangka' }
      ]
    },
    {
      id: 'npc_jateng_ayu',
      name: 'Mbak Ayu Jamu',
      role: 'Penjual Wedang & Jamu Tradisional',
      villageName: 'Pasar Rakyat Borobudur',
      greeting: 'Sugeng siang! Wedang jahe serai hangat cocok diminum sehabis mendaki tangga candi.',
      lore: 'Racikan kunyit, jahe, dan gula aren Jawa telah diwariskan turun-temurun untuk menjaga kebugaran.',
      missionTip: 'Rusa Jawa dan Elang Jawa hidup di lereng hutan Merapi di sebelah barat laut desa.',
      skinColor: 0xcf9668,
      topColor: 0x9333ea,
      sarungColor: 0x451a03,
      accentColor: 0xfde047,
      headwear: 'selendang',
      prop: 'basket',
      startLx: -10.2,
      startLz: 33.0,
      patrolLx: -9.8,
      patrolLz: 33.6,
      speed: 0.7,
      isVendor: true,
      shopName: 'Kedai Jamu & Wedang Ronde',
      shopItems: [
        { id: 'jateng_ronde', name: 'Wedang Ronde Jahe', description: 'Hangat di badan, memulihkan stamina & kesehatan', pricePoints: 35, healAmount: 22, staminaAmount: 45 },
        { id: 'jateng_beras_kencur', name: 'Jamu Beras Kencur Segar', description: 'Mengisi penuh stamina perjalanan jauh', pricePoints: 45, healAmount: 18, staminaAmount: 65 }
      ]
    },
    {
      id: 'npc_jateng_bagus',
      name: 'Mas Bagus',
      role: 'Pengrajin Joglo',
      villageName: 'Dukuh Barat Borobudur',
      greeting: 'Sugeng tindak! Rumah Joglo kami memakai empat tiang utama soko guru dari kayu jati.',
      lore: 'Bentuk atap joglo yang menjulang melambangkan gunung suci yang menghubungkan bumi dan langit.',
      missionTip: 'Pesawat perintis terparkir di landasan timur desa jika ingin terbang cepat ke pulau lain.',
      skinColor: 0xc28758,
      topColor: 0x3b2f2f,
      sarungColor: 0x713f12,
      accentColor: 0xf59e0b,
      headwear: 'blangkon',
      prop: 'hoe',
      startLx: -18,
      startLz: 31,
      patrolLx: -13,
      patrolLz: 35,
      speed: 1.1
    }
  ],
  jawa_timur: [
    {
      id: 'npc_jatim_mangku',
      name: 'Pak Mangku Tengger',
      role: 'Sesepuh Desa Tengger',
      villageName: 'Dusun Cemoro Lawang',
      greeting: 'Rahayu! Udara pegunungan Tengger memang dingin, hangatkan diri dekat perapian.',
      lore: 'Kaldera Tengger membentang luas sebagai lautan pasir vulkanik yang selalu berselimut kabut pagi.',
      missionTip: 'Tunggangan Kuda Nusantara tersedia di dekat sini untuk menyeberangi Lautan Pasir menuju kawah Bromo.',
      skinColor: 0xbd8151,
      topColor: 0x1e293b,
      sarungColor: 0x0f172a,
      accentColor: 0xf97316,
      headwear: 'udeng',
      prop: 'lantern',
      startLx: 38,
      startLz: 22,
      patrolLx: 44,
      patrolLz: 22,
      speed: 0.98
    },
    {
      id: 'npc_jatim_raka',
      name: 'Mas Raka',
      role: 'Pawang Kuda Sandel',
      villageName: 'Pos Berkuda Bromo',
      greeting: 'Kuda-kuda Tengger terbiasa berlari gagah menembus kabut Lautan Pasir!',
      lore: 'Di hutan cemara gunung lereng luar kaldera masih hidup kawanan Banteng Jawa dan Elang Jawa.',
      missionTip: 'Tekan [H] untuk memanggil Kuda Nusantara lalu [E] untuk menaikinya ke arah barat menuju kawah.',
      skinColor: 0xc68a59,
      topColor: 0x9a3412,
      sarungColor: 0x292524,
      accentColor: 0xfbbf24,
      headwear: 'ikat_adat',
      prop: 'scroll',
      startLx: 35,
      startLz: 11,
      patrolLx: 40,
      patrolLz: 9,
      speed: 1.2
    },
    {
      id: 'npc_jatim_rini',
      name: 'Mbok Rini',
      role: 'Pedagang Warung Hangat Tengger',
      villageName: 'Kampung Ngadisari',
      greeting: 'Monggo, Nak! Bakso malang hangat, jagung bakar, dan mangga manis siap menemani di Bromo.',
      lore: 'Ketika malam tiba, lentera warung warga menyala terang menembus dinginnya kabut gunung.',
      missionTip: 'Bara Kaldera Bromo berada di puncak bukit pasir sebelah barat gerbang Pura Poten.',
      skinColor: 0xcb9263,
      topColor: 0x7c2d12,
      sarungColor: 0x1e293b,
      accentColor: 0xfdba74,
      headwear: 'selendang',
      prop: 'basket',
      startLx: 39.5,
      startLz: 26.5,
      patrolLx: 40.3,
      patrolLz: 27.1,
      speed: 0.72,
      isVendor: true,
      shopName: 'Warung Hangat Mbok Rini Tengger',
      shopItems: [
        { id: 'jatim_jagung_bakar', name: 'Jagung Bakar Pedas Manis', description: 'Menghangatkan tubuh & mengisi stamina', pricePoints: 35, healAmount: 20, staminaAmount: 45 },
        { id: 'jatim_bakso', name: 'Bakso Malang Kuah Hangat', description: 'Pemulih kesehatan & energi dingin pegunungan', pricePoints: 65, healAmount: 45, staminaAmount: 50 },
        { id: 'jatim_mangga', name: 'Mangga Probolinggo Manis', description: 'Tambah 1 Mangga ke keranjang', pricePoints: 40, healAmount: 14, staminaAmount: 24, rewardFruit: 'mangga' }
      ]
    },
    {
      id: 'npc_jatim_slamet',
      name: 'Kang Slamet Tengger',
      role: 'Penjual Teh & Kopi Lereng Bromo',
      villageName: 'Pos Cemara Bromo',
      greeting: 'Mampir dulu, Mas/Mbak! Teh jahe panas pas sekali sebelum menembus kabut Bromo!',
      lore: 'Pohon cemara gunung menjaga lereng kaldera Tengger agar tanah vulkanik tetap subur dan sejuk.',
      missionTip: 'Amati Banteng Jawa di padang rumput cemara gunung di timur dan selatan pos.',
      skinColor: 0xc08454,
      topColor: 0x0369a1,
      sarungColor: 0x1e293b,
      accentColor: 0xfbbf24,
      headwear: 'blangkon',
      prop: 'lantern',
      startLx: 35.5,
      startLz: 16.5,
      patrolLx: 36.2,
      patrolLz: 17.2,
      speed: 0.75,
      isVendor: true,
      shopName: 'Kedai Teh & Kopi Pos Bromo',
      shopItems: [
        { id: 'jatim_teh_jahe', name: 'Teh Jahe Pegunungan', description: 'Mengisi stamina penuh menghadapi udara dingin', pricePoints: 35, healAmount: 15, staminaAmount: 55 },
        { id: 'jatim_pisang_goreng', name: 'Pisang Goreng Keju Tengger', description: 'Camilan hangat penambah tenaga', pricePoints: 45, healAmount: 25, staminaAmount: 35 }
      ]
    }
  ],
  ntt: [
    {
      id: 'npc_ntt_yosef',
      name: 'Ama Yosef',
      role: 'Pemandu Savana Komodo',
      villageName: 'Kampung Loh Liang',
      greeting: 'Tabe, Saudara! Hati-hati di padang savana, kadal purba Komodo sering berjemur di bukit.',
      lore: 'Pulau Padar memiliki bukit terjal keemasan dengan tiga teluk berpasir putih, hitam, dan merah muda.',
      missionTip: 'Amati Komodo di savana dengan [E] atau daki puncak bukit Padar untuk meraih Cahaya Savana.',
      skinColor: 0x9f663a,
      topColor: 0xb45309,
      sarungColor: 0x451a03,
      accentColor: 0xfacc15,
      headwear: 'ikat_adat',
      prop: 'hoe',
      startLx: -24,
      startLz: 33,
      patrolLx: -16,
      patrolLz: 36,
      speed: 1.15
    },
    {
      id: 'npc_ntt_maria',
      name: 'Ina Maria',
      role: 'Pedagang Tenun & Pangan Flores',
      villageName: 'Pasar Pesisir Loh Liang',
      greeting: 'Selamat pagi! Ada jagung bose hangat, madu hutan Flores, dan pisang kepok manis!',
      lore: 'Masyarakat adat Komodo percaya bahwa manusia dan satwa komodo adalah saudara kembar penjaga pulau.',
      missionTip: 'Jangan lupa bawa air kelapa atau pisang sebelum mendaki bukit terjal Pulau Padar.',
      skinColor: 0xa56b3f,
      topColor: 0x7f1d1d,
      sarungColor: 0x1e293b,
      accentColor: 0xf59e0b,
      headwear: 'selendang',
      prop: 'basket',
      startLx: -18.5,
      startLz: 32.2,
      patrolLx: -17.8,
      patrolLz: 33.0,
      speed: 0.72,
      isVendor: true,
      shopName: 'Kios Tenun & Pangan Flores',
      shopItems: [
        { id: 'ntt_jagung_bose', name: 'Jagung Bose Khas NTT', description: 'Makanan tradisional pengenyang dan pemulih HP', pricePoints: 55, healAmount: 38, staminaAmount: 45 },
        { id: 'ntt_madu_flores', name: 'Madu Hutan Sumbawa-Flores', description: 'Meningkatkan stamina & daya tahan penuh', pricePoints: 50, healAmount: 25, staminaAmount: 60 },
        { id: 'ntt_pisang_kepok', name: 'Pisang Kepok Flores', description: 'Tambah 1 Pisang ke keranjang buah', pricePoints: 35, healAmount: 12, staminaAmount: 24, rewardFruit: 'pisang' }
      ]
    },
    {
      id: 'npc_ntt_petrus_shop',
      name: 'Bung Petrus Komodo',
      role: 'Penjual Es Kelapa & Buah Savana',
      villageName: 'Lapak Teluk Padar',
      greeting: 'Panas terik savana paling enak minum air kelapa muda dan buah salak segar!',
      lore: 'Pohon lontar dan cendana tumbuh subur di hutan savana kering Kepulauan Nusa Tenggara.',
      missionTip: 'Amati kawanan Rusa Timor dan Komodo yang berkeliaran di padang savana sekitar kampung.',
      skinColor: 0x9b6236,
      topColor: 0x0f766e,
      sarungColor: 0x292524,
      accentColor: 0x38bdf8,
      headwear: 'caping',
      prop: 'basket',
      startLx: 9.5,
      startLz: 27.2,
      patrolLx: 8.8,
      patrolLz: 28.0,
      speed: 0.75,
      isVendor: true,
      shopName: 'Lapak Es Kelapa & Buah Savana',
      shopItems: [
        { id: 'ntt_es_kelapa', name: 'Es Kelapa Muda Teluk Padar', description: 'Menyegarkan kembali stamina di bawah terik matahari', pricePoints: 35, healAmount: 15, staminaAmount: 55 },
        { id: 'ntt_salak', name: 'Salak Savana NTT', description: 'Tambah 1 Salak ke keranjang buah', pricePoints: 40, healAmount: 12, staminaAmount: 22, rewardFruit: 'salak' }
      ]
    },
    {
      id: 'npc_ntt_niko',
      name: 'Kaka Niko',
      role: 'Pelaut Teluk Padar',
      villageName: 'Dermaga Labuan',
      greeting: 'Angin tenggara bertiup kencang hari ini, cocok untuk berlayar ke timur menuju Maluku!',
      lore: 'Kepulauan Nusa Tenggara membentang di jalur Wallacea yang kaya biota laut sekaligus savana eksotis.',
      missionTip: 'Tekan [B] untuk memanggil Kapal Pinisi atau [M] untuk melihat peta seluruh Nusantara.',
      skinColor: 0x996034,
      topColor: 0x0369a1,
      sarungColor: 0x334155,
      accentColor: 0x38bdf8,
      headwear: 'caping',
      prop: 'lantern',
      startLx: 12,
      startLz: 25,
      patrolLx: 16,
      patrolLz: 29,
      speed: 1.1
    }
  ],
  kalimantan: [
    {
      id: 'npc_kal_panglima',
      name: 'Pak Gajah Dayak',
      role: 'Tetua Rumah Panjang',
      villageName: 'Kampung Betang Kapuas',
      greeting: 'Adil Ka’ Talino! Selamat datang di Rumah Panjang di tepian Sungai Kapuas.',
      lore: 'Rumah Panjang atau Betang dibuat tinggi dari kayu ulin tahan air untuk melindungi puluhan keluarga sekaligus.',
      missionTip: 'Naiki tangga Rumah Panjang dan raih Pusaka Rimba Kapuas di beranda utamanya.',
      skinColor: 0xbd8355,
      topColor: 0x7c2d12,
      sarungColor: 0x1e293b,
      accentColor: 0x84cc16,
      headwear: 'ikat_adat',
      prop: 'scroll',
      startLx: -23,
      startLz: -10,
      patrolLx: -19,
      patrolLz: -13,
      speed: 1.0
    },
    {
      id: 'npc_kal_dayang',
      name: 'Ibu Dayang',
      role: 'Pedagang Warung Tepian Kapuas',
      villageName: 'Pasar Hulu Kapuas',
      greeting: 'Salam lestari! Ada rambutan manis, durian Borneo, dan jamu akar hutan Kalimantan!',
      lore: 'Sungai Kapuas mengalir lebih dari seribu kilometer menjadi urat nadi transportasi dan peradaban Borneo.',
      missionTip: 'Amati Bekantan berhidung unik di tepi sungai dan Orangutan di dahan tinggi dengan tombol [E].',
      skinColor: 0xc58d5e,
      topColor: 0x166534,
      sarungColor: 0x3f2e1f,
      accentColor: 0xfacc15,
      headwear: 'caping',
      prop: 'basket',
      startLx: 29.5,
      startLz: 27.2,
      patrolLx: 30.2,
      patrolLz: 26.6,
      speed: 0.72,
      isVendor: true,
      shopName: 'Warung Tepian Kapuas Ibu Dayang',
      shopItems: [
        { id: 'kal_teh_dayak', name: 'Seduhan Akar Kuning Dayak', description: 'Memulihkan kesehatan dan daya tahan tubuh', pricePoints: 45, healAmount: 35, staminaAmount: 45 },
        { id: 'kal_rambutan', name: 'Rambutan Manis Kapuas', description: 'Tambah 1 Rambutan ke keranjang', pricePoints: 35, healAmount: 12, staminaAmount: 24, rewardFruit: 'rambutan' },
        { id: 'kal_durian', name: 'Durian Lai Borneo', description: 'Tambah 1 Durian ke keranjang', pricePoints: 55, healAmount: 22, staminaAmount: 35, rewardFruit: 'durian' }
      ]
    },
    {
      id: 'npc_kal_budi',
      name: 'Pak Budi Dayak',
      role: 'Penjual Ikan Sungai & Buah Rimba',
      villageName: 'Kios Seberang Kapuas',
      greeting: 'Ayo singgah! Ikan patin bakar bambu hangat baru diangkat dari bara!',
      lore: 'Hutan hujan khatulistiwa Kalimantan menjadi benteng terakhir bagi Orangutan, Bekantan, dan Rangkong Gading.',
      missionTip: 'Jual hasil petikan buah hutanmu di sini bila ingin menambah Poin Eksplorasi.',
      skinColor: 0xb97e50,
      topColor: 0xb45309,
      sarungColor: 0x1e293b,
      accentColor: 0x84cc16,
      headwear: 'ikat_adat',
      prop: 'basket',
      startLx: 32.0,
      startLz: 12.2,
      patrolLx: 31.3,
      patrolLz: 12.8,
      speed: 0.75,
      isVendor: true,
      shopName: 'Kios Ikan Bakar & Buah Borneo',
      shopItems: [
        { id: 'kal_patin_bambu', name: 'Ikan Patin Bakar Bambu', description: 'Hidangan lezat pemulih HP & stamina penuh', pricePoints: 65, healAmount: 48, staminaAmount: 52 },
        { id: 'kal_nangka', name: 'Cempedak / Nangka Rimba', description: 'Tambah 1 Nangka ke keranjang', pricePoints: 45, healAmount: 16, staminaAmount: 26, rewardFruit: 'nangka' }
      ]
    },
    {
      id: 'npc_kal_hendra',
      name: 'Bang Hendra',
      role: 'Penjaga Jembatan Kayu',
      villageName: 'Seberang Kapuas',
      greeting: 'Hati-hati melangkah, jembatan kayu ulin ini menghubungkan kampung timur ke Rumah Panjang.',
      lore: 'Kayu ulin dikenal sebagai kayu besi Kalimantan karena semakin kuat bila sering terkena air sungai.',
      missionTip: 'Jalan terus ke arah barat melewati jembatan kayu tepat di tengah sungai.',
      skinColor: 0xb77c4e,
      topColor: 0x451a03,
      sarungColor: 0x334155,
      accentColor: 0xa3e635,
      headwear: 'udeng',
      prop: 'lantern',
      startLx: 22,
      startLz: -8,
      patrolLx: 25,
      patrolLz: 4,
      speed: 1.15
    }
  ],
  sulawesi_selatan: [
    {
      id: 'npc_sulsel_pong',
      name: 'Ne’ Pong',
      role: 'Pengukir Tongkonan',
      villageName: 'Kampung Kete Kesu',
      greeting: 'Kurre sumanga’! Lihatlah deretan atap Tongkonan yang melengkung bagai perahu leluhur.',
      lore: 'Setiap ukiran pa’ssura berwarna merah, hitam, kuning, dan putih pada Tongkonan menyimpan doa keselamatan.',
      missionTip: 'Kunjungi deretan Rumah Tongkonan utama untuk menemukan Semangat Tongkonan dengan tombol [E].',
      skinColor: 0xbc8151,
      topColor: 0x991b1b,
      sarungColor: 0x18181b,
      accentColor: 0xfbbf24,
      headwear: 'ikat_adat',
      prop: 'scroll',
      startLx: 6,
      startLz: 22,
      patrolLx: 12,
      patrolLz: 24,
      speed: 0.96
    },
    {
      id: 'npc_sulsel_rante',
      name: 'Indo’ Rante',
      role: 'Pedagang Kedai Kopi Toraja',
      villageName: 'Lembah Toraja',
      greeting: 'Selamat pagi! Kopi Toraja Sapan hangat dan kue Deppa Tori baru matang di kedai kami!',
      lore: 'Pegunungan hijau Toraja menjadi rumah bagi satwa endemik Anoa dan Rangkong Sulawesi.',
      missionTip: 'Amati Anoa Sulawesi di hutan bukit sebelah timur atau barat lembah dengan tombol [E].',
      skinColor: 0xc88e5e,
      topColor: 0xfef3c7,
      sarungColor: 0x7f1d1d,
      accentColor: 0xf43f5e,
      headwear: 'selendang',
      prop: 'basket',
      startLx: -8.2,
      startLz: 28.0,
      patrolLx: -7.5,
      patrolLz: 28.6,
      speed: 0.72,
      isVendor: true,
      shopName: 'Kedai Kopi Toraja & Deppa Tori',
      shopItems: [
        { id: 'sulsel_kopi_toraja', name: 'Kopi Toraja Sapan Hangat', description: 'Harum khas pegunungan, stamina langsung pulih', pricePoints: 40, healAmount: 16, staminaAmount: 60 },
        { id: 'sulsel_pa_piong', name: 'Pa’piong Bambu Toraja', description: 'Kuliner bambu khas yang memulihkan kesehatan penuh', pricePoints: 65, healAmount: 46, staminaAmount: 48 },
        { id: 'sulsel_nangka', name: 'Nangka Pegunungan Toraja', description: 'Tambah 1 Nangka ke keranjang', pricePoints: 45, healAmount: 16, staminaAmount: 25, rewardFruit: 'nangka' }
      ]
    },
    {
      id: 'npc_sulsel_buntu',
      name: 'Ne’ Buntu',
      role: 'Penjual Buah & Kue Adat Toraja',
      villageName: 'Pasar Kete Kesu',
      greeting: 'Kurre sumanga’! Deppa Tori gula aren dan manggis manis ada di lapak sebelah timur!',
      lore: 'Pasar tradisional di Toraja menjadi tempat berkumpul warga lembah dan bertukar hasil bumi.',
      missionTip: 'Jangan lupa bawa bekal sebelum mendaki perbukitan berkabut di sekeliling lembah.',
      skinColor: 0xbe8252,
      topColor: 0xb45309,
      sarungColor: 0x18181b,
      accentColor: 0xfbbf24,
      headwear: 'caping',
      prop: 'basket',
      startLx: 8.2,
      startLz: 27.0,
      patrolLx: 7.5,
      patrolLz: 27.6,
      speed: 0.75,
      isVendor: true,
      shopName: 'Pasar Kue & Buah Toraja',
      shopItems: [
        { id: 'sulsel_deppa_tori', name: 'Kue Deppa Tori Gula Aren', description: 'Camilan renyah penambah tenaga', pricePoints: 35, healAmount: 20, staminaAmount: 40 },
        { id: 'sulsel_manggis', name: 'Manggis Lembah Toraja', description: 'Tambah 1 Manggis ke keranjang buah', pricePoints: 45, healAmount: 15, staminaAmount: 22, rewardFruit: 'manggis' }
      ]
    },
    {
      id: 'npc_sulsel_lukas',
      name: 'Tato’ Lukas',
      role: 'Pemandu Adat Lembah',
      villageName: 'Alun-Alun Tongkonan',
      greeting: 'Kurre sumanga’! Tanduk kerbau di tiang depan menjadi penanda sejarah kehormatan keluarga.',
      lore: 'Tongkonan selalu dibangun menghadap ke utara sebagai lambang kesucian asal-usul leluhur.',
      missionTip: 'Setelah dari Toraja, Anda dapat berlayar ke timur menuju Kepulauan Rempah Maluku.',
      skinColor: 0xb87d4e,
      topColor: 0x1e293b,
      sarungColor: 0x451a03,
      accentColor: 0xf87171,
      headwear: 'caping',
      prop: 'hoe',
      startLx: -2,
      startLz: 16,
      patrolLx: 4,
      patrolLz: 18,
      speed: 1.1
    }
  ],
  maluku: [
    {
      id: 'npc_maluku_hendrik',
      name: 'Opa Hendrik',
      role: 'Penjaga Benteng Banda',
      villageName: 'Kota Lama Banda Neira',
      greeting: 'Malam siang beta ucapkan selamat datang di Banda Neira, permata Laut Banda!',
      lore: 'Benteng batu karang ini menyaksikan perjalanan panjang rempah pala yang dulu lebih berharga daripada emas.',
      missionTip: 'Telusuri kebun pala di barat benteng untuk meraih Mustika Pala Banda dengan tombol [E].',
      skinColor: 0x9b643b,
      topColor: 0xf1f5f9,
      sarungColor: 0x1e3a8a,
      accentColor: 0xec4899,
      headwear: 'udeng',
      prop: 'lantern',
      startLx: -18,
      startLz: 21,
      patrolLx: -22,
      patrolLz: 17,
      speed: 0.95
    },
    {
      id: 'npc_maluku_yanti',
      name: 'Mama Yanti',
      role: 'Pedagang Kedai Pala Banda',
      villageName: 'Dusun Kebun Pala',
      greeting: 'Mari singgah, Nak! Coba sirup pala asli Banda, manisan pala, dan buah manggis segar!',
      lore: 'Gunung Api Banda di seberang selat menjulang langsung dari laut biru dalam dan menyuburkan tanah kepulauan.',
      missionTip: 'Amati Kakatua Maluku berjambul merah muda di tajuk pohon hutan pala.',
      skinColor: 0xa26a40,
      topColor: 0xbe185d,
      sarungColor: 0x312e81,
      accentColor: 0xfde047,
      headwear: 'selendang',
      prop: 'basket',
      startLx: -27.4,
      startLz: 20.5,
      patrolLx: -26.8,
      patrolLz: 21.2,
      speed: 0.72,
      isVendor: true,
      shopName: 'Kedai Sirup Pala & Rempah Banda',
      shopItems: [
        { id: 'maluku_sirup_pala', name: 'Sirup Pala Segar Banda', description: 'Harum rempah asli Maluku, menyegarkan stamina', pricePoints: 40, healAmount: 22, staminaAmount: 55 },
        { id: 'maluku_selai_pala', name: 'Roti Selai Kenari & Pala', description: 'Memulihkan kesehatan dan energi berlayar', pricePoints: 55, healAmount: 42, staminaAmount: 40 },
        { id: 'maluku_manggis', name: 'Manggis Kebun Banda', description: 'Tambah 1 Manggis ke keranjang buah', pricePoints: 45, healAmount: 15, staminaAmount: 24, rewardFruit: 'manggis' }
      ]
    },
    {
      id: 'npc_maluku_salmon',
      name: 'Opa Salmon Maluku',
      role: 'Penjual Papeda & Kue Kenari',
      villageName: 'Pasar Banda Neira',
      greeting: 'Beta punya papeda kuah kuning hangat dan kue kenari renyah untuk bekal melaut!',
      lore: 'Pohon kenari dan pala membentuk hutan rimbun yang menaungi Banda Neira dari terik matahari laut.',
      missionTip: 'Anda bisa menjual buah hutan di lapak ini untuk ditukar dengan Poin Nusantara.',
      skinColor: 0x976037,
      topColor: 0x0f766e,
      sarungColor: 0x1e293b,
      accentColor: 0xfacc15,
      headwear: 'caping',
      prop: 'basket',
      startLx: -20.8,
      startLz: 24.4,
      patrolLx: -21.4,
      patrolLz: 25.0,
      speed: 0.74,
      isVendor: true,
      shopName: 'Lapak Papeda & Kue Kenari Maluku',
      shopItems: [
        { id: 'maluku_papeda', name: 'Papeda Ikan Kuah Kuning', description: 'Kuliner khas Maluku pemulih kesehatan optimal', pricePoints: 65, healAmount: 48, staminaAmount: 48 },
        { id: 'maluku_pisang', name: 'Pisang Maluku Manis', description: 'Tambah 1 Pisang ke keranjang buah', pricePoints: 35, healAmount: 12, staminaAmount: 22, rewardFruit: 'pisang' }
      ]
    },
    {
      id: 'npc_maluku_rizal',
      name: 'Bung Rizal',
      role: 'Nakhoda Perahu Rempah',
      villageName: 'Pelabuhan Banda Neira',
      greeting: 'Laut Banda tenang hari ini, siap mengantar kapal Pinisi menuju Raja Ampat dan Papua!',
      lore: 'Pulau Neira dan Gunung Api dipisahkan selat sempit yang menjadi surga terumbu karang timur Indonesia.',
      missionTip: 'Tekan [B] untuk merapatkan Kapal Pinisi atau [P] untuk memanggil Pesawat Perintis.',
      skinColor: 0x935c34,
      topColor: 0x0f766e,
      sarungColor: 0x1e293b,
      accentColor: 0x22d3ee,
      headwear: 'caping',
      prop: 'scroll',
      startLx: -38,
      startLz: 33,
      patrolLx: -31,
      patrolLz: 36,
      speed: 1.12
    }
  ],
  papua: [
    {
      id: 'npc_papua_markus',
      name: 'Pace Markus',
      role: 'Kepala Kampung Baliem',
      villageName: 'Kampung Honai Lembah Baliem',
      greeting: 'Wa wa wa! Selamat datang di tanah Papua, dari Raja Ampat hingga salju Puncak Jaya.',
      lore: 'Honai beratap jerami bundar tanpa jendela tinggi dirancang khusus agar tetap hangat di malam pegunungan.',
      missionTip: 'Kunjungi Honai utama di tengah kampung untuk mengambil Cahaya Cenderawasih dengan tombol [E].',
      skinColor: 0x734427,
      topColor: 0x92400e,
      sarungColor: 0x3f2e1f,
      accentColor: 0x22d3ee,
      headwear: 'ikat_adat',
      prop: 'scroll',
      startLx: -6,
      startLz: 16,
      patrolLx: 2,
      patrolLz: 18,
      speed: 1.0
    },
    {
      id: 'npc_papua_yohana',
      name: 'Mama Yohana',
      role: 'Pedagang Lapak Noken & Pangan Baliem',
      villageName: 'Pasar Lembah Baliem',
      greeting: 'Selamat datang, Ade! Ada ubi bakar batu hangat, buah merah Papua, dan pisang manis Baliem!',
      lore: 'Noken telah diakui dunia sebagai warisan budaya takbenda yang melambangkan kesuburan dan kemandirian.',
      missionTip: 'Amati Burung Cenderawasih di kanopi dan Burung Kasuari biru di hutan timur Lembah Baliem.',
      skinColor: 0x7b4a2b,
      topColor: 0x0e7490,
      sarungColor: 0x451a03,
      accentColor: 0xfacc15,
      headwear: 'selendang',
      prop: 'basket',
      startLx: -10.5,
      startLz: 15.6,
      patrolLx: -9.8,
      patrolLz: 16.3,
      speed: 0.72,
      isVendor: true,
      shopName: 'Lapak Noken & Ubi Bakar Baliem',
      shopItems: [
        { id: 'papua_ubi_bakar', name: 'Ubi Bakar Batu Baliem', description: 'Hangat mengenyangkan, pulihkan stamina & HP', pricePoints: 45, healAmount: 32, staminaAmount: 45 },
        { id: 'papua_buah_merah', name: 'Sari Buah Merah Papua', description: 'Ramuan hutan Papua peningkat kebugaran penuh', pricePoints: 65, healAmount: 50, staminaAmount: 55 },
        { id: 'papua_pisang', name: 'Pisang Lembah Baliem', description: 'Tambah 1 Pisang ke keranjang buah', pricePoints: 35, healAmount: 14, staminaAmount: 24, rewardFruit: 'pisang' }
      ]
    },
    {
      id: 'npc_papua_yakob',
      name: 'Pace Yakob',
      role: 'Penjual Sagu & Air Pegunungan',
      villageName: 'Kios Kaki Puncak Jaya',
      greeting: 'Wa wa wa! Ambil air pegunungan segar dan lempeng sagu bakar sebelum mendaki salju Jaya!',
      lore: 'Hutan tropis Lembah Baliem perlahan menanjak menuju padang batu dan gletser Puncak Jaya.',
      missionTip: 'Jangan lewatkan Kasuari Papua yang berjalan gagah di pinggiran hutan timur kampung.',
      skinColor: 0x704124,
      topColor: 0xb45309,
      sarungColor: 0x1e293b,
      accentColor: 0x38bdf8,
      headwear: 'ikat_adat',
      prop: 'basket',
      startLx: 7.4,
      startLz: 21.4,
      patrolLx: 6.7,
      patrolLz: 20.8,
      speed: 0.75,
      isVendor: true,
      shopName: 'Kedai Sagu Bakar & Air Puncak Jaya',
      shopItems: [
        { id: 'papua_sagu_bakar', name: 'Sagu Bakar & Madu Rimba', description: 'Bekal energi tinggi pendakian Puncak Jaya', pricePoints: 50, healAmount: 30, staminaAmount: 55 },
        { id: 'papua_air_jaya', name: 'Air Mata Air Pegunungan Jaya', description: 'Menyegarkan dan memulihkan stamina penuh', pricePoints: 35, healAmount: 15, staminaAmount: 60 }
      ]
    },
    {
      id: 'npc_papua_petrus',
      name: 'Kaka Petrus',
      role: 'Penjaga Karst & Puncak',
      villageName: 'Gerbang Lembah Timur',
      greeting: 'Di barat berkilau karst batu kapur Raja Ampat, di timur berdiri salju abadi Puncak Jaya!',
      lore: 'Papua adalah satu-satunya tempat di Indonesia yang memiliki gletser salju tropis di ketinggian 4.884 meter.',
      missionTip: 'Selesaikan semua 9 misi dari Bali sampai Papua untuk membangunkan kekuatan penuh Keris Pusaka.',
      skinColor: 0x6c3e22,
      topColor: 0x166534,
      sarungColor: 0x1e293b,
      accentColor: 0x38bdf8,
      headwear: 'caping',
      prop: 'hoe',
      startLx: 6,
      startLz: 14,
      patrolLx: 12,
      patrolLz: 22,
      speed: 1.12
    }
  ]
};

export function createLocationVillageSystem(
  locId: IslandZoneId,
  scene: THREE.Scene,
  textures: { barkMap: THREE.Texture; rattanMap: THREE.Texture }
): LocationVillageSystem {
  const villageGroup = new THREE.Group();
  scene.add(villageGroup);

  const protectedTex = new Set<THREE.Texture>([textures.barkMap, textures.rattanMap]);
  const sharedNightWindows: THREE.MeshStandardMaterial[] = [];
  const sharedLanternBulbs: THREE.MeshStandardMaterial[] = [];
  const villageGlowLights: THREE.PointLight[] = [];

  const dest = getDestinationById(locId);
  const originX = dest.position[0];
  const originZ = dest.position[1];

  // 1. Mount Village Houses grounded safely on local dry terrain
  const houseSpecs = VILLAGE_HOUSES_BY_ZONE[locId] || [];
  houseSpecs.forEach((hSpec, idx) => {
    const gy = getLocationLocalHeightAt(locId, hSpec.lx, hSpec.lz);
    if (gy < WATER_LEVEL_Y + 0.35) return;

    const houseMesh = attachLocalBuildingWithFallback(
      'rumah_desa',
      createRumahDesaMesh(
        hSpec.style,
        textures.barkMap,
        textures.rattanMap,
        sharedNightWindows,
        sharedLanternBulbs
      )
    );
    houseMesh.position.set(originX + hSpec.lx, gy, originZ + hSpec.lz);
    houseMesh.rotation.y = hSpec.rotY;
    if (hSpec.scale) houseMesh.scale.setScalar(hSpec.scale);
    villageGroup.add(houseMesh);

    // Add gentle warm evening porch light on the first 2 main village houses (mobile/VR friendly)
    if (idx < 2) {
      const porchLight = new THREE.PointLight(0xfbbf24, 0, 14, 1.8);
      const frontOffX = Math.sin(hSpec.rotY) * 3.1;
      const frontOffZ = Math.cos(hSpec.rotY) * 3.1;
      porchLight.position.set(originX + hSpec.lx + frontOffX, gy + 2.4, originZ + hSpec.lz + frontOffZ);
      villageGroup.add(porchLight);
      villageGlowLights.push(porchLight);
    }
  });

  // 2. Mount Traditional Warung / Market Stalls & Village Lantern Posts
  const warungSpecs = VILLAGE_WARUNGS_BY_ZONE[locId] || [];
  warungSpecs.forEach((wSpec, idx) => {
    const gy = getLocationLocalHeightAt(locId, wSpec.lx, wSpec.lz);
    if (gy < WATER_LEVEL_Y + 0.35) return;

    const stallMesh = attachLocalBuildingWithFallback(
      'warung_desa',
      createWarungDesaMesh(
        wSpec.awningColor,
        textures.barkMap,
        textures.rattanMap,
        sharedLanternBulbs
      )
    );
    stallMesh.position.set(originX + wSpec.lx, gy, originZ + wSpec.lz);
    stallMesh.rotation.y = wSpec.rotY;
    villageGroup.add(stallMesh);

    const lampPost = createVillageLanternPost(textures.barkMap, sharedLanternBulbs);
    const lampLx = wSpec.lx + Math.cos(wSpec.rotY) * 2.55;
    const lampLz = wSpec.lz - Math.sin(wSpec.rotY) * 2.55;
    const lampGy = Math.max(WATER_LEVEL_Y + 0.35, getLocationLocalHeightAt(locId, lampLx, lampLz));
    lampPost.position.set(originX + lampLx, lampGy, originZ + lampLz);
    lampPost.rotation.y = wSpec.rotY;
    villageGroup.add(lampPost);

    if (idx === 0) {
      const marketLight = new THREE.PointLight(0xf59e0b, 0.35, 16, 1.7);
      marketLight.position.set(originX + wSpec.lx, gy + 2.4, originZ + wSpec.lz);
      villageGroup.add(marketLight);
      villageGlowLights.push(marketLight);
    }
  });

  // 3. Mount Articulated NPC Orang Desa Villagers & Merchants
  const npcSpecs = VILLAGE_NPCS_BY_ZONE[locId] || [];
  const actors: ActiveNpcActor[] = npcSpecs.map((spec, idx) => {
    const built = createVillageNpcActorMesh(spec);
    const sx = originX + spec.startLx;
    const sz = originZ + spec.startLz;
    const sy = Math.max(WATER_LEVEL_Y + 0.45, getWalkableSurfaceHeightAt(sx, sz));

    const px = originX + spec.patrolLx;
    const pz = originZ + spec.patrolLz;
    const py = Math.max(WATER_LEVEL_Y + 0.45, getWalkableSurfaceHeightAt(px, pz));

    const startPos = new THREE.Vector3(sx, sy, sz);
    const patrolPos = new THREE.Vector3(px, py, pz);
    built.group.position.copy(startPos);
    villageGroup.add(built.group);

    return {
      ...built,
      startPos,
      patrolPos,
      targetPos: patrolPos.clone(),
      goingToPatrol: true,
      pauseTimer: 0.6 + idx * 0.8,
      phaseOffset: idx * 2.1,
      greetingWave: 0
    };
  });

  return {
    zone: locId,
    update: (delta, elapsed, nightFactor, playerPos) => {
      // Warm evening house window & porch lantern illumination
      const winEmissive = 0.14 + nightFactor * 1.45;
      const lanternEmissive = 0.25 + nightFactor * 1.85;
      const porchIntensity = nightFactor > 0.22 ? (nightFactor - 0.22) * 3.8 : 0;

      for (let i = 0; i < sharedNightWindows.length; i++) {
        sharedNightWindows[i].emissiveIntensity = winEmissive;
      }
      for (let i = 0; i < sharedLanternBulbs.length; i++) {
        sharedLanternBulbs[i].emissiveIntensity = lanternEmissive;
      }
      for (let i = 0; i < villageGlowLights.length; i++) {
        villageGlowLights[i].intensity = porchIntensity;
      }

      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i];
        const pos = actor.group.position;
        const distToPlayer = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);

        // If player is close (< 5.8m), villager stops walking, turns toward player & waves warmly!
        if (distToPlayer < 5.8) {
          const faceYaw = Math.atan2(playerPos.x - pos.x, playerPos.z - pos.z);
          let yawDiff = faceYaw - actor.group.rotation.y;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          actor.group.rotation.y += yawDiff * Math.min(1, delta * 6.5);

          actor.greetingWave = Math.min(1, actor.greetingWave + delta * 3.5);

          // Relax legs to standing stance
          actor.leftLeg.rotation.x = THREE.MathUtils.damp(actor.leftLeg.rotation.x, 0, 8, delta);
          actor.rightLeg.rotation.x = THREE.MathUtils.damp(actor.rightLeg.rotation.x, 0, 8, delta);
          actor.leftArm.rotation.x = THREE.MathUtils.damp(actor.leftArm.rotation.x, -0.1, 8, delta);

          // Friendly wave with right arm + slight head nod
          const waveSwing = Math.sin(elapsed * 6.5 + actor.phaseOffset) * 0.28;
          actor.rightArm.rotation.x = THREE.MathUtils.damp(actor.rightArm.rotation.x, -2.35, 7, delta);
          actor.rightArm.rotation.z = THREE.MathUtils.damp(actor.rightArm.rotation.z, 0.35 + waveSwing, 9, delta);
          actor.head.rotation.x = Math.sin(elapsed * 2.4 + actor.phaseOffset) * 0.08;
          continue;
        }

        actor.greetingWave = Math.max(0, actor.greetingWave - delta * 2.5);
        actor.rightArm.rotation.z = THREE.MathUtils.damp(actor.rightArm.rotation.z, 0, 6, delta);
        actor.head.rotation.x = THREE.MathUtils.damp(actor.head.rotation.x, Math.sin(elapsed * 1.6 + actor.phaseOffset) * 0.04, 5, delta);

        if (actor.pauseTimer > 0) {
          actor.pauseTimer -= delta;
          actor.leftLeg.rotation.x = THREE.MathUtils.damp(actor.leftLeg.rotation.x, 0, 7, delta);
          actor.rightLeg.rotation.x = THREE.MathUtils.damp(actor.rightLeg.rotation.x, 0, 7, delta);
          actor.leftArm.rotation.x = THREE.MathUtils.damp(actor.leftArm.rotation.x, 0, 7, delta);
          actor.rightArm.rotation.x = THREE.MathUtils.damp(actor.rightArm.rotation.x, 0, 7, delta);
          continue;
        }

        _scratchDir.subVectors(actor.targetPos, pos);
        _scratchDir.y = 0;
        const distGoal = _scratchDir.length();
        if (distGoal < 0.45) {
          actor.goingToPatrol = !actor.goingToPatrol;
          actor.targetPos.copy(actor.goingToPatrol ? actor.patrolPos : actor.startPos);
          actor.pauseTimer = 2.2 + ((i * 1.3) % 2.4);
          continue;
        }

        _scratchDir.normalize();
        const stepDist = actor.spec.speed * delta;
        _scratchNext.set(pos.x + _scratchDir.x * stepDist, pos.y, pos.z + _scratchDir.z * stepDist);
        const nextGround = getWalkableSurfaceHeightAt(_scratchNext.x, _scratchNext.z);

        // Stay strictly on dry terrain
        if (nextGround > WATER_LEVEL_Y + 0.35) {
          pos.x = _scratchNext.x;
          pos.z = _scratchNext.z;
          pos.y = THREE.MathUtils.damp(pos.y, nextGround, 9, delta);
        } else {
          actor.goingToPatrol = !actor.goingToPatrol;
          actor.targetPos.copy(actor.goingToPatrol ? actor.patrolPos : actor.startPos);
          actor.pauseTimer = 1.5;
        }

        const walkYaw = Math.atan2(_scratchDir.x, _scratchDir.z);
        let diff = walkYaw - actor.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        actor.group.rotation.y += diff * Math.min(1, delta * 6.0);

        const stride = Math.sin(elapsed * 5.2 * actor.spec.speed + actor.phaseOffset) * 0.45;
        actor.leftLeg.rotation.x = stride;
        actor.rightLeg.rotation.x = -stride;
        actor.leftArm.rotation.x = -stride * 0.45;
        actor.rightArm.rotation.x = stride * 0.65;
      }
    },
    getNearestVillager: (playerPos, maxDist) => {
      let best: NearbyVillagerHit | null = null;
      let bestDist = maxDist;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const d = Math.hypot(
          playerPos.x - a.group.position.x,
          playerPos.z - a.group.position.z
        );
        if (d < bestDist) {
          bestDist = d;
          best = {
            id: a.spec.id,
            name: a.spec.name,
            role: a.spec.role,
            distance: d,
            position: a.group.position
          };
        }
      }
      return best;
    },
    talkToVillager: (npcId, alreadyRewarded) => {
      const found = actors.find((a) => a.spec.id === npcId);
      if (!found) return null;
      found.pauseTimer = Math.max(found.pauseTimer, 4.5);
      return {
        npcId: found.spec.id,
        name: found.spec.name,
        role: found.spec.role,
        villageName: found.spec.villageName,
        greeting: found.spec.greeting,
        lore: found.spec.lore,
        missionTip: found.spec.missionTip,
        rewardGranted: !alreadyRewarded,
        isVendor: !!found.spec.isVendor,
        shopName: found.spec.shopName,
        shopItems: found.spec.shopItems
      };
    },
    getShopItem: (npcId, itemId) => {
      const found = actors.find((a) => a.spec.id === npcId);
      if (!found || !found.spec.shopItems) return null;
      return found.spec.shopItems.find((item) => item.id === itemId) || null;
    },
    getVillagerWorldPosition: (npcId, out) => {
      const found = actors.find((a) => a.spec.id === npcId);
      if (!found) return false;
      out.copy(found.group.position);
      return true;
    },
    dispose: () => {
      scene.remove(villageGroup);
      disposeVillageTree(villageGroup, protectedTex);
    }
  };
}
