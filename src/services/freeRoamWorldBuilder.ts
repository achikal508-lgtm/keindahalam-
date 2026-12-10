import * as THREE from 'three';
import { buildRealisticVegetationAndTourists } from './touristsAndVegetationBuilder';
import { loadEnhancedPanoramaTexture } from './textureEnhancer';
import pianemoPanoramaImg from '../assets/images/scene_pianemo_panorama_1791772783712.jpg';

/**
 * Procedural 3D World Builder for Raja Ampat Free-Roam
 * Builds the beach, village, wooden jetty, karst cliffs, hiking stairs,
 * coral reef, water surface, vegetation, and cave formations.
 */

export interface WorldCollisionData {
  getTerrainHeight: (x: number, z: number) => number;
  isWalkable: (x: number, y: number, z: number) => boolean;
  isWater: (x: number, z: number) => boolean;
}

export function buildRajaAmpatWorld(scene: THREE.Scene): {
  collision: WorldCollisionData;
  waterMesh: THREE.Mesh;
  interactiveMeshes: THREE.Object3D[];
  updateWorld: (time: number) => void;
} {
  const interactiveMeshes: THREE.Object3D[] = [];

  // ==========================================
  // 1. TERRAIN & HEIGHTMAP GENERATION
  // ==========================================
  const getTerrainHeight = (x: number, z: number): number => {
    // 1. Pier & Wooden Boardwalk: Flat elevated surface
    if (x >= -4 && x <= 4 && z >= 25 && z <= 90) {
      return 2.2; // Deck height
    }

    // 2. Village Stilt House Platform
    if (x >= -35 && x <= -15 && z >= 75 && z <= 95) {
      return 2.8;
    }

    // 3. Karst Mountain & Stairs (West-Northwest quadrant)
    // Mountain center roughly at x = -100, z = -70
    const mDist = Math.sqrt((x + 100) ** 2 + (z + 70) ** 2);
    if (mDist < 75) {
      // Steep karst mountain cone
      const mountainH = Math.max(0, 36 * (1 - mDist / 75) ** 1.3);

      // Check if player is on the wooden stairway path to Pianemo peak
      // Path ascends from (x = -75, z = -25, h = 1) up to peak deck at (x = -95, z = -55, h = 26)
      const t = Math.max(0, Math.min(1, (-x - 75) / 20));
      const pathZ = -25 - t * 30;
      if (Math.abs(z - pathZ) < 3.2 && x <= -75 && x >= -100) {
        return 1.0 + t * 25.0; // Staircase elevation
      }

      return mountainH;
    }

    // 4. White sand beach (near village & shore)
    // Slopes gently into the ocean at z = 25
    if (z > 25 && x < 20) {
      const beachDist = z - 25;
      const inlandHeight = Math.min(2.5, beachDist * 0.08);
      return Math.max(0.2, inlandHeight);
    }

    // 5. Shallow coral lagoon to deep drop-off
    // Water level is at y = 0
    if (z <= 25 || x >= 20) {
      // Seabed slope
      const depthFactor = (25 - z) * 0.15 + (x - 20) * 0.12;
      const seaBed = -Math.min(22, Math.max(1.8, depthFactor));

      // Coral bommies / reef mounds
      const bump1 = Math.sin(x * 0.15) * Math.cos(z * 0.15) * 1.5;
      const bump2 = Math.sin(x * 0.08 + 1) * Math.cos(z * 0.08 + 2) * 2.2;
      return seaBed + bump1 + bump2;
    }

    return 0;
  };

  const isWater = (x: number, z: number): boolean => {
    return getTerrainHeight(x, z) < 0.2;
  };

  const isWalkable = (x: number, y: number, z: number): boolean => {
    // World boundary box
    if (x < -160 || x > 160 || z < -140 || z > 150) return false;

    // Avoid walking through sheer un-stepped karst cliff face (> 45 deg slope)
    const mDist = Math.sqrt((x + 100) ** 2 + (z + 70) ** 2);
    if (mDist < 70 && mDist > 10) {
      // Check if on staircase path
      const t = Math.max(0, Math.min(1, (-x - 75) / 20));
      const pathZ = -25 - t * 30;
      const isOnStairs = Math.abs(z - pathZ) < 3.5 && x <= -75 && x >= -100;
      if (!isOnStairs && y < 24) {
        // Too steep to climb outside designated stairs
        return false;
      }
    }

    return true;
  };

  // ==========================================
  // 2. PROCEDURAL TERRAIN MESH
  // ==========================================
  const terrainGeo = new THREE.PlaneGeometry(320, 300, 128, 128);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colorArray = new Float32Array(posAttr.count * 3);

  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const pz = posAttr.getZ(i);
    const py = getTerrainHeight(px, pz);
    posAttr.setY(i, py);

    // Vertex coloring based on biome & elevation
    if (py < -8) {
      // Deep sea trench (deep navy/slate)
      colorArray[i * 3] = 0.08;
      colorArray[i * 3 + 1] = 0.22;
      colorArray[i * 3 + 2] = 0.32;
    } else if (py < -0.5) {
      // Coral reef seabed (light aquamarine sand with coral flecks)
      colorArray[i * 3] = 0.25;
      colorArray[i * 3 + 1] = 0.65;
      colorArray[i * 3 + 2] = 0.60;
    } else if (py < 2.5) {
      // White/golden sand beach
      colorArray[i * 3] = 0.94;
      colorArray[i * 3 + 1] = 0.89;
      colorArray[i * 3 + 2] = 0.78;
    } else if (py < 12) {
      // Tropical jungle grass/canopy
      colorArray[i * 3] = 0.18;
      colorArray[i * 3 + 1] = 0.52;
      colorArray[i * 3 + 2] = 0.22;
    } else {
      // Karst limestone cliff grey & jungle crown
      colorArray[i * 3] = 0.38;
      colorArray[i * 3 + 1] = 0.44;
      colorArray[i * 3 + 2] = 0.36;
    }
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
  terrainGeo.computeVertexNormals();

  // Smooth terrain shading - eliminates polygon faceting and jagged edges
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
    flatShading: false
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // ==========================================
  // 2.1 HIGH-DEFINITION PANORAMIC SKY DOME
  // ==========================================
  const skyGeo = new THREE.SphereGeometry(650, 64, 32);
  skyGeo.scale(-1, 1, 1);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    fog: false
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(0, -20, 0);
  scene.add(skyDome);

  // Asynchronously load the high-res Pianemo sky & island horizon panorama
  const tempRenderer = new THREE.WebGLRenderer({ antialias: true });
  loadEnhancedPanoramaTexture(pianemoPanoramaImg, tempRenderer, (skyTex) => {
    skyMat.map = skyTex;
    skyMat.needsUpdate = true;
    tempRenderer.dispose();
  });

  // ==========================================
  // 3. OCEAN WATER SURFACE MESH
  // ==========================================
  const waterGeo = new THREE.PlaneGeometry(360, 360, 64, 64);
  waterGeo.rotateX(-Math.PI / 2);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    transparent: true,
    opacity: 0.72,
    roughness: 0.15,
    metalness: 0.1,
    depthWrite: false
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0.0;
  scene.add(waterMesh);

  // ==========================================
  // 4. WOODEN JETTY & PIER (Arborek Pier)
  // ==========================================
  const pierGroup = new THREE.Group();
  pierGroup.name = 'arborek_pier';

  // Jetty Deck Planks
  const deckGeo = new THREE.BoxGeometry(6.5, 0.4, 70);
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x785338,
    roughness: 0.75
  });
  const pierDeck = new THREE.Mesh(deckGeo, woodMat);
  pierDeck.position.set(0, 2.0, 58);
  pierGroup.add(pierDeck);

  // Support Pilings
  const pilingGeo = new THREE.CylinderGeometry(0.25, 0.25, 9, 8);
  const pilingMat = new THREE.MeshStandardMaterial({
    color: 0x4a3728,
    roughness: 0.9
  });

  for (let z = 28; z <= 90; z += 6) {
    const pLeft = new THREE.Mesh(pilingGeo, pilingMat);
    pLeft.position.set(-2.8, -1.5, z);
    pierGroup.add(pLeft);

    const pRight = new THREE.Mesh(pilingGeo, pilingMat);
    pRight.position.set(2.8, -1.5, z);
    pierGroup.add(pRight);
  }

  // Handrails
  const railGeo = new THREE.BoxGeometry(0.15, 0.15, 68);
  const railLeft = new THREE.Mesh(railGeo, woodMat);
  railLeft.position.set(-3.1, 3.0, 58);
  pierGroup.add(railLeft);

  const railRight = new THREE.Mesh(railGeo, woodMat);
  railRight.position.set(3.1, 3.0, 58);
  pierGroup.add(railRight);

  scene.add(pierGroup);

  // ==========================================
  // 5. TRADITIONAL PAPUAN LONGBOAT (Moored at pier)
  // ==========================================
  const boatGroup = new THREE.Group();
  boatGroup.name = 'traditional_longboat';
  boatGroup.position.set(6.2, 0.2, 70);
  boatGroup.rotation.y = -Math.PI / 16;

  // Boat Hull
  const hullGeo = new THREE.BoxGeometry(2.4, 1.2, 12);
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d2e,
    roughness: 0.7
  });
  const boatHull = new THREE.Mesh(hullGeo, hullMat);
  boatHull.position.y = 0.5;
  boatGroup.add(boatHull);

  // Bow wedge
  const bowGeo = new THREE.ConeGeometry(1.2, 3, 4);
  bowGeo.rotateZ(Math.PI / 2);
  const boatBow = new THREE.Mesh(bowGeo, hullMat);
  boatBow.position.set(0, 0.5, 7.2);
  boatGroup.add(boatBow);

  // Outrigger booms (Katir)
  const boomMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
  const boomLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7), boomMat);
  boomLeft.rotation.z = Math.PI / 2;
  boomLeft.position.set(-3.5, 0.8, 1);
  boatGroup.add(boomLeft);

  const floatLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 11), woodMat);
  floatLeft.rotation.x = Math.PI / 2;
  floatLeft.position.set(-7, 0.2, 1);
  boatGroup.add(floatLeft);

  boatGroup.userData = { entityId: 'wooden_longboat' };
  scene.add(boatGroup);
  interactiveMeshes.push(boatGroup);

  // ==========================================
  // 6. TRADITIONAL PAPUAN STILT HOUSES (Village)
  // ==========================================
  const houseGroup = new THREE.Group();
  houseGroup.name = 'honai_stilt_house';
  houseGroup.position.set(-25, 0, 85);

  // Pilings
  for (let hx = -6; hx <= 6; hx += 4) {
    for (let hz = -5; hz <= 5; hz += 5) {
      const hp = new THREE.Mesh(pilingGeo, pilingMat);
      hp.position.set(hx, 1.2, hz);
      houseGroup.add(hp);
    }
  }

  // Wooden Floor
  const floorGeo = new THREE.BoxGeometry(14, 0.4, 12);
  const houseFloor = new THREE.Mesh(floorGeo, woodMat);
  houseFloor.position.y = 2.6;
  houseGroup.add(houseFloor);

  // Thatched Walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
  const wallGeo = new THREE.BoxGeometry(13.2, 3.2, 11.2);
  const houseWalls = new THREE.Mesh(wallGeo, wallMat);
  houseWalls.position.y = 4.4;
  houseGroup.add(houseWalls);

  // High Sago Thatched Roof
  const roofGeo = new THREE.ConeGeometry(9.5, 5.5, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.95 });
  const houseRoof = new THREE.Mesh(roofGeo, roofMat);
  houseRoof.position.y = 8.5;
  houseGroup.add(houseRoof);

  houseGroup.userData = { entityId: 'honai_stilt_house' };
  scene.add(houseGroup);
  interactiveMeshes.push(houseGroup);

  // ==========================================
  // 7. PIANEMO BOARDWALK STAIRS & VIEWING DECK
  // ==========================================
  const stairsGroup = new THREE.Group();
  stairsGroup.name = 'pianemo_karst_stairs';

  const stepGeo = new THREE.BoxGeometry(3.5, 0.35, 1.2);
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const sx = -75 - t * 20;
    const sz = -25 - t * 30;
    const sy = 1.0 + t * 25.0;

    const step = new THREE.Mesh(stepGeo, woodMat);
    step.position.set(sx, sy, sz);
    step.rotation.y = Math.PI / 6;
    stairsGroup.add(step);
  }

  // Observation Platform at Peak
  const deckPeakGeo = new THREE.BoxGeometry(12, 0.5, 12);
  const peakDeck = new THREE.Mesh(deckPeakGeo, woodMat);
  peakDeck.position.set(-95, 25.8, -55);
  stairsGroup.add(peakDeck);

  // Platform Railing
  const peakRailGeo = new THREE.BoxGeometry(12.2, 1.2, 12.2);
  const peakRailWire = new THREE.Mesh(
    peakRailGeo,
    new THREE.MeshStandardMaterial({ color: 0x451a03, wireframe: true })
  );
  peakRailWire.position.set(-95, 26.6, -55);
  stairsGroup.add(peakRailWire);

  stairsGroup.userData = { entityId: 'pianemo_karst_stairs' };
  scene.add(stairsGroup);
  interactiveMeshes.push(stairsGroup);

  // ==========================================
  // 8. REALISTIC TROPICAL VEGETATION & TOURISTS
  // ==========================================
  const { interactiveEntities: touristEntities, update: updateFloraAndTourists } =
    buildRealisticVegetationAndTourists(scene, getTerrainHeight);
  interactiveMeshes.push(...touristEntities);

  // ==========================================
  // 9. UNDERWATER CORAL REEF BIO-STRUCTURES
  // ==========================================
  const coralGroup = new THREE.Group();

  // Vibrant Acropora Table Corals
  const tableCoralMat1 = new THREE.MeshStandardMaterial({ color: 0xd946ef, roughness: 0.8 }); // Pink
  const tableCoralMat2 = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.8 }); // Blue-teal
  const tableCoralMat3 = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8 }); // Amber

  const coralClusters = [
    { x: 35, y: -4.0, z: 15, r: 3.5, mat: tableCoralMat1 },
    { x: 48, y: -5.5, z: 8, r: 4.2, mat: tableCoralMat2 },
    { x: 62, y: -8.0, z: 25, r: 5.0, mat: tableCoralMat3 },
    { x: 25, y: -3.2, z: -10, r: 3.0, mat: tableCoralMat1 },
    { x: 55, y: -6.5, z: -18, r: 4.5, mat: tableCoralMat2 }
  ];

  coralClusters.forEach(({ x, y, z, r, mat }) => {
    // Coral Base Stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.6, 2.2, 8), mat);
    stem.position.set(x, y - 1, z);
    coralGroup.add(stem);

    // Coral Tier Disc
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.35, 16), mat);
    disc.position.set(x, y + 0.2, z);
    coralGroup.add(disc);
  });

  // Giant Clam (Tridacna gigas) at Sawandarek reef
  const clamGroup = new THREE.Group();
  clamGroup.name = 'giant_clam';
  clamGroup.position.set(28, -2.8, -5);

  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
  const mantleMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4, // Iridescent cyan mantle
    roughness: 0.3,
    metalness: 0.3
  });

  const shellLeft = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 12, 0, Math.PI), shellMat);
  shellLeft.rotation.z = Math.PI / 4;
  clamGroup.add(shellLeft);

  const mantle = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 1.2), mantleMat);
  mantle.position.y = 0.4;
  clamGroup.add(mantle);

  clamGroup.userData = { entityId: 'giant_clam' };
  scene.add(clamGroup);
  interactiveMeshes.push(clamGroup);

  scene.add(coralGroup);

  // ==========================================
  // 10. PREHISTORIC KARST SEA CAVE
  // ==========================================
  const caveGroup = new THREE.Group();
  caveGroup.name = 'karst_cave';
  caveGroup.position.set(-110, 0, 90);

  const caveArchMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
    flatShading: false
  });

  const caveArchGeo = new THREE.TorusGeometry(14, 6, 8, 16, Math.PI);
  const caveArch = new THREE.Mesh(caveArchGeo, caveArchMat);
  caveArch.position.set(0, 4, 0);
  caveArch.rotation.y = Math.PI / 4;
  caveGroup.add(caveArch);

  // Stalactites hanging from roof
  const stalactiteGeo = new THREE.ConeGeometry(0.8, 6, 6);
  stalactiteGeo.rotateX(Math.PI);
  for (let s = -6; s <= 6; s += 4) {
    const stal = new THREE.Mesh(stalactiteGeo, caveArchMat);
    stal.position.set(s, 11, s * 0.4);
    caveGroup.add(stal);
  }

  scene.add(caveGroup);

  // ==========================================
  // 11. UNDERWATER PARTICLES & VOLUMETRIC LIGHT
  // ==========================================
  const planktonCount = 600;
  const planktonGeo = new THREE.BufferGeometry();
  const pPositions = new Float32Array(planktonCount * 3);

  for (let i = 0; i < planktonCount * 3; i += 3) {
    pPositions[i] = (Math.random() - 0.5) * 220;
    pPositions[i + 1] = -Math.random() * 22 - 0.5; // Strictly underwater
    pPositions[i + 2] = (Math.random() - 0.5) * 220;
  }

  planktonGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const planktonMat = new THREE.PointsMaterial({
    color: 0x5eead4,
    size: 1.8,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending
  });
  const planktonPoints = new THREE.Points(planktonGeo, planktonMat);
  scene.add(planktonPoints);

  // World Animation Loop Hook
  const updateWorld = (time: number) => {
    // Gentle water surface oscillation
    const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
    const count = wPos.count;
    for (let i = 0; i < count; i += 4) {
      const u = wPos.getX(i);
      const v = wPos.getZ(i);
      const wave = Math.sin(u * 0.12 + time * 1.8) * Math.cos(v * 0.12 + time * 1.4) * 0.15;
      wPos.setY(i, wave);
    }
    wPos.needsUpdate = true;

    // Plankton floating drift
    const pPos = planktonGeo.attributes.position as THREE.BufferAttribute;
    const pArr = pPos.array as Float32Array;
    for (let i = 1; i < pArr.length; i += 3) {
      pArr[i] += 0.015; // Slow upward float
      if (pArr[i] > -0.4) pArr[i] = -22.0;
    }
    pPos.needsUpdate = true;

    // Animate realistic flora wind sway and tourist characters
    updateFloraAndTourists(time);
  };

  return {
    collision: {
      getTerrainHeight,
      isWalkable,
      isWater
    },
    waterMesh,
    interactiveMeshes,
    updateWorld
  };
}
