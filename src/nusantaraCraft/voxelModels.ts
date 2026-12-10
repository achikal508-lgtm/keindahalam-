import * as THREE from 'three';
import { BiomeId } from './types';

export function createGarudaMonument(): {
  group: THREE.Group;
  socketMeshes: Record<Exclude<BiomeId, 'garuda_center'>, THREE.Mesh>;
  auraLight: THREE.PointLight;
} {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x451a03,
    emissiveIntensity: 0.35
  });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45, metalness: 0.65 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5, metalness: 0.2 });

  // 1. Stepped Andesite Pedestal
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 3.2), stoneMat);
  base1.position.y = 0.4;
  base1.castShadow = true;
  base1.receiveShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 2.2), bronzeMat);
  base2.position.y = 1.25;
  base2.castShadow = true;
  group.add(base2);

  // 2. Garuda Torso & Shield
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 1.1), goldMat);
  torso.position.y = 2.75;
  torso.castShadow = true;
  group.add(torso);

  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.25), shieldMat);
  shield.position.set(0, 2.75, 0.62);
  group.add(shield);

  // 3. Garuda Head, Beak & Crown Crest
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), goldMat);
  head.position.set(0, 4.25, 0.1);
  head.castShadow = true;
  group.add(head);

  const beak = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.65), bronzeMat);
  beak.position.set(0, 4.15, 0.72);
  group.add(beak);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.45), goldMat);
  crown.position.set(0, 4.9, -0.05);
  group.add(crown);

  // 4. Majestic Stepped Voxel Wings (Left & Right)
  const wingLevels = [
    { x: 1.35, y: 3.3, w: 1.2, h: 1.5 },
    { x: 2.35, y: 3.7, w: 1.1, h: 1.8 },
    { x: 3.25, y: 4.1, w: 0.9, h: 1.4 }
  ];
  wingLevels.forEach((wl) => {
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(wl.w, wl.h, 0.35), goldMat);
    leftWing.position.set(-wl.x, wl.y, -0.15);
    leftWing.castShadow = true;
    group.add(leftWing);

    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(wl.w, wl.h, 0.35), goldMat);
    rightWing.position.set(wl.x, wl.y, -0.15);
    rightWing.castShadow = true;
    group.add(rightWing);
  });

  // 5. Tail Feathers
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 0.3), bronzeMat);
  tail.position.set(0, 1.9, -0.7);
  group.add(tail);

  // 6. 4 Crystal Altar Indicator Orbs around Monument
  const socketConfigs: Array<{ biome: Exclude<BiomeId, 'garuda_center'>; x: number; z: number; color: number }> = [
    { biome: 'bromo', x: -4, z: -4, color: 0xf97316 },
    { biome: 'raja_ampat', x: 4, z: -4, color: 0x06b6d4 },
    { biome: 'bali', x: -4, z: 4, color: 0x10b981 },
    { biome: 'kalimantan', x: 4, z: 4, color: 0xeab308 }
  ];

  const socketMeshes = {} as Record<Exclude<BiomeId, 'garuda_center'>, THREE.Mesh>;
  socketConfigs.forEach((cfg) => {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.6,
        transparent: true,
        opacity: 0.38
      })
    );
    orb.position.set(cfg.x, 2.2, cfg.z);
    group.add(orb);
    socketMeshes[cfg.biome] = orb;
  });

  const auraLight = new THREE.PointLight(0xfbbf24, 1.2, 22);
  auraLight.position.set(0, 4.5, 1.5);
  group.add(auraLight);

  return { group, socketMeshes, auraLight };
}

export function createKristalNusantaraMesh(biome: Exclude<BiomeId, 'garuda_center'>): THREE.Group {
  const colorMap: Record<Exclude<BiomeId, 'garuda_center'>, number> = {
    bromo: 0xff5722,
    raja_ampat: 0x00e5ff,
    bali: 0x10b981,
    kalimantan: 0xfacc15
  };
  const col = colorMap[biome];
  const group = new THREE.Group();

  const crystalMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 1.15,
    roughness: 0.15,
    metalness: 0.35
  });

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 0.65), crystalMat);
  core.rotation.y = Math.PI / 4;
  group.add(core);

  const ring = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.18, 1.05),
    new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.85, roughness: 0.2 })
  );
  group.add(ring);

  const topShard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.32), crystalMat);
  topShard.position.y = 0.78;
  group.add(topShard);

  const light = new THREE.PointLight(col, 2.2, 12);
  group.add(light);

  return group;
}

export function createAncientPearlMesh(): THREE.Group {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.5
  });

  const bottomShell = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.25, 0.85), shellMat);
  bottomShell.position.y = 0.12;
  group.add(bottomShell);

  const topShell = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.2, 0.75), shellMat);
  topShell.position.set(0, 0.55, -0.28);
  topShell.rotation.x = -0.65;
  group.add(topShell);

  const pearl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), pearlMat);
  pearl.position.y = 0.38;
  group.add(pearl);

  return group;
}

export function createVoxelSharkMesh(): THREE.Group {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 2.0), skinMat);
  body.position.y = 0.35;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 1.7), bellyMat);
  belly.position.y = 0.08;
  group.add(belly);

  const dorsalFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.5), skinMat);
  dorsalFin.position.set(0, 0.9, -0.1);
  group.add(dorsalFin);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.55), skinMat);
  tailFin.position.set(0, 0.45, -1.25);
  group.add(tailFin);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), eyeMat);
  eyeL.position.set(-0.36, 0.45, 0.75);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.36;
  group.add(eyeL, eyeR);

  return group;
}

export function createVoxelJellyfishMesh(): THREE.Group {
  const group = new THREE.Group();
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xa21caf,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.85,
    roughness: 0.2
  });
  const tentacleMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.6
  });

  const bell = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), domeMat);
  bell.position.y = 0.65;
  group.add(bell);

  for (const [tx, tz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), tentacleMat);
    t.position.set(tx, 0.15, tz);
    group.add(t);
  }

  return group;
}

export function createWildBeastMesh(): THREE.Group {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 1.2 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 1.4), furMat);
  body.position.y = 0.65;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.58, 0.65), furMat);
  head.position.set(0, 0.95, 0.85);
  group.add(head);

  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.12), spotMat);
  earL.position.set(-0.22, 1.3, 0.8);
  const earR = earL.clone();
  earR.position.x = 0.22;
  group.add(earL, earR);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.1), eyeMat);
  eyeL.position.set(-0.18, 1.0, 1.15);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;
  group.add(eyeL, eyeR);

  const legOffsets: [number, number][] = [[-0.25, 0.45], [0.25, 0.45], [-0.25, -0.45], [0.25, -0.45]];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), spotMat);
    leg.position.set(lx, 0.27, lz);
    group.add(leg);
  });

  return group;
}

export function createCampfireMesh(): THREE.Group {
  const group = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.2
  });

  // Ring of stones
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), stoneMat);
    stone.position.set(Math.cos(angle) * 0.45, 0.09, Math.sin(angle) * 0.45);
    group.add(stone);
  }

  // Crossed logs
  const log1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.18), logMat);
  log1.position.y = 0.15;
  log1.rotation.y = Math.PI / 4;
  const log2 = log1.clone();
  log2.rotation.y = -Math.PI / 4;
  group.add(log1, log2);

  // Flame voxel stack
  const flameBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.38), flameMat);
  flameBase.position.y = 0.42;
  const flameTip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), flameMat);
  flameTip.position.y = 0.78;
  group.add(flameBase, flameTip);

  const fireLight = new THREE.PointLight(0xff8c00, 3.0, 14);
  fireLight.position.y = 0.9;
  group.add(fireLight);

  return group;
}

export function createKlotokBoatMesh(): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.75 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.3 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.85 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 2.6), hullMat);
  hull.position.y = 0.1;
  group.add(hull);

  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 0.7), trimMat);
  bow.position.set(0, 0.22, 1.45);
  group.add(bow);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 2.2), trimMat);
  leftWall.position.set(-0.6, 0.36, 0);
  const rightWall = leftWall.clone();
  rightWall.position.x = 0.6;
  group.add(leftWall, rightWall);

  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.2), canopyMat);
  canopyRoof.position.set(0, 1.15, -0.35);
  group.add(canopyRoof);

  return group;
}
