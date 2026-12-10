import * as THREE from 'three';
import { getTerrainHeightAt, getLocationLocalHeightAt, WATER_LEVEL_Y } from './realisticTerrain';
import { IslandZoneId, getDestinationById } from './types';
import {
  WildlifeSpeciesId,
  WildlifeAnimState,
  WildlifeModelHandle,
  loadWildlifeAssetWithFallback,
  updateGlbWildlifeAnimation
} from './wildlifeAssetLoader';

export type { WildlifeSpeciesId };

const _toPlayer = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _wanderTmp = new THREE.Vector3();

function createTigerStripeTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base warm Sumatran amber-orange coat gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#c2590c');
  grad.addColorStop(0.55, '#ea7b15');
  grad.addColorStop(1, '#f3e5c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Dark irregular tiger stripes
  ctx.fillStyle = '#1b1410';
  for (let i = 0; i < 16; i++) {
    const sx = (i / 16) * w + ((i % 3) - 1) * 4;
    const stripeW = 4 + (i % 3) * 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.quadraticCurveTo(sx + (i % 2 === 0 ? 12 : -10), h * 0.45, sx + 2, h * 0.84);
    ctx.lineTo(sx + stripeW, h * 0.84);
    ctx.quadraticCurveTo(sx + stripeW + (i % 2 === 0 ? 12 : -10), h * 0.45, sx + stripeW, 0);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

interface ProceduralRigParts {
  bodyGroup: THREE.Group;
  headNeckGroup?: THREE.Group;
  tailGroup?: THREE.Group;
  trunkGroup?: THREE.Group;
  earLeft?: THREE.Mesh;
  earRight?: THREE.Mesh;
  fl?: THREE.Group;
  fr?: THREE.Group;
  bl?: THREE.Group;
  br?: THREE.Group;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  plumeLeft?: THREE.Mesh;
  plumeRight?: THREE.Mesh;
}

function createOrangutanProceduralMesh(isBranchSwing: boolean): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xb44318, roughness: 0.88, metalness: 0.02 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.65 });
  const darkEyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 });

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.46, 6, 12), furMat);
  torso.position.set(0, 0.82, 0);
  torso.rotation.x = isBranchSwing ? 0.08 : 0.45;
  torso.scale.set(1.1, 1.0, 0.88);
  bodyGroup.add(torso);

  // Shaggy chest & shoulders
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), furMat);
  shoulders.position.set(0, 1.02, isBranchSwing ? 0 : -0.14);
  shoulders.scale.set(1.18, 0.86, 0.92);
  bodyGroup.add(shoulders);

  // Head + Adult Cheek Flanges
  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 1.24, isBranchSwing ? -0.06 : -0.24);
  bodyGroup.add(headNeckGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), furMat);
  headNeckGroup.add(cranium);

  const faceDisk = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), skinMat);
  faceDisk.scale.set(1.22, 1.08, 0.65);
  faceDisk.position.set(0, -0.02, -0.11);
  headNeckGroup.add(faceDisk);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), darkEyeMat);
    eye.position.set(side * 0.055, 0.02, -0.19);
    headNeckGroup.add(eye);
  }

  // Extra-long signature Orangutan Arms (pivot at shoulders)
  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 1.06, isBranchSwing ? 0 : -0.14);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.48, 8), furMat);
    upper.position.y = -0.22;
    pivot.add(upper);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.045, 0.48, 8), furMat);
    forearm.position.y = -0.64;
    pivot.add(forearm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
    hand.position.y = -0.9;
    pivot.add(hand);
    if (isBranchSwing) {
      pivot.rotation.x = Math.PI - 0.15; // Reaching UP overhead to grip vine/branch!
    }
    bodyGroup.add(pivot);
    return pivot;
  };

  const makeLeg = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.18, 0.52, isBranchSwing ? 0.04 : 0.14);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.48, 8), furMat);
    leg.position.y = -0.24;
    pivot.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    foot.position.y = -0.49;
    pivot.add(foot);
    bodyGroup.add(pivot);
    return pivot;
  };

  const fl = makeArm(-1);
  const fr = makeArm(1);
  const bl = makeLeg(-1);
  const br = makeLeg(1);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { group: root, parts: { bodyGroup, headNeckGroup, fl, fr, bl, br } };
}

function createTigerProceduralMesh(stripeTex: THREE.Texture): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const tigerFurMat = new THREE.MeshStandardMaterial({
    map: stripeTex,
    roughness: 0.65,
    metalness: 0.04
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.4 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  // Sleek muscular feline torso (hooves/paws sit at y = 0)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.96, 8, 14), tigerFurMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.86, 0);
  bodyGroup.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), tigerFurMat);
  chest.position.set(0, 0.88, -0.44);
  chest.scale.set(0.95, 1.04, 1.05);
  bodyGroup.add(chest);

  const underbelly = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.8, 6, 10), creamMat);
  underbelly.rotation.x = Math.PI / 2;
  underbelly.position.set(0, 0.7, 0);
  bodyGroup.add(underbelly);

  // Articulated Feline Head
  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 1.02, -0.66);
  bodyGroup.add(headNeckGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), tigerFurMat);
  cranium.scale.set(1.14, 0.96, 1.06);
  cranium.position.set(0, 0.04, -0.14);
  headNeckGroup.add(cranium);

  const cheekRuff = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), creamMat);
  cheekRuff.scale.set(1.22, 0.56, 0.52);
  cheekRuff.position.set(0, -0.02, -0.11);
  headNeckGroup.add(cheekRuff);

  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.12, 6, 10), creamMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.scale.set(1.06, 0.88, 1.0);
  muzzle.position.set(0, -0.04, -0.32);
  headNeckGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), noseMat);
  nose.scale.set(1.15, 0.8, 0.85);
  nose.position.set(0, -0.01, -0.43);
  headNeckGroup.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), tigerFurMat);
    ear.scale.set(0.85, 1.25, 0.55);
    ear.position.set(side * 0.16, 0.22, -0.09);
    ear.rotation.z = -side * 0.25;
    headNeckGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(side * 0.095, 0.08, -0.34);
    headNeckGroup.add(eye);
  }

  // Long Striped Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.95, 0.62);
  bodyGroup.add(tailGroup);

  const tailSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.036, 0.95, 8), tigerFurMat);
  tailSeg.rotation.x = 1.05;
  tailSeg.position.set(0, -0.18, 0.38);
  tailGroup.add(tailSeg);

  // 4 Articulated Prowling Legs
  const makeLeg = (x: number, z: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.72, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.42, 8), tigerFurMat);
    upper.position.y = -0.2;
    pivot.add(upper);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.058, 0.34, 8), creamMat);
    lower.position.y = -0.54;
    pivot.add(lower);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), creamMat);
    paw.scale.set(1.0, 0.65, 1.25);
    paw.position.set(0, -0.69, -0.02);
    pivot.add(paw);
    bodyGroup.add(pivot);
    return pivot;
  };

  const fl = makeLeg(-0.2, -0.44);
  const fr = makeLeg(0.2, -0.44);
  const bl = makeLeg(-0.21, 0.44);
  const br = makeLeg(0.21, 0.44);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { group: root, parts: { bodyGroup, headNeckGroup, tailGroup, fl, fr, bl, br } };
}

function createRusaTimorProceduralMesh(isStag: boolean): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0x7c502b, roughness: 0.78 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe7d6bd, roughness: 0.84 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0x3b2f28, roughness: 0.68 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });

  // Slender deer body
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.78, 6, 12), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.94, 0);
  bodyGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.66, 6, 10), bellyMat);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, 0.84, 0);
  bodyGroup.add(belly);

  // Articulated Neck + Head for Grazing & Alert Raising
  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 1.04, -0.44);
  bodyGroup.add(headNeckGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.145, 0.56, 8), coatMat);
  neck.rotation.x = 0.42;
  neck.position.set(0, 0.24, -0.14);
  headNeckGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), coatMat);
  head.scale.set(0.84, 0.88, 1.32);
  head.position.set(0, 0.48, -0.28);
  head.rotation.x = 0.25;
  headNeckGroup.add(head);

  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 6, 8), coatMat);
  snout.rotation.x = Math.PI / 2 + 0.26;
  snout.position.set(0, 0.43, -0.42);
  headNeckGroup.add(snout);

  const deerNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), hoofMat);
  deerNose.position.set(0, 0.41, -0.5);
  headNeckGroup.add(deerNose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), hoofMat);
    eye.position.set(side * 0.072, 0.51, -0.34);
    headNeckGroup.add(eye);
  }

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 5), coatMat);
    ear.position.set(side * 0.09, 0.58, -0.22);
    ear.rotation.z = -side * 0.42;
    headNeckGroup.add(ear);

    if (isStag) {
      const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.42, 6), antlerMat);
      mainBeam.position.set(side * 0.09, 0.72, -0.24);
      mainBeam.rotation.z = -side * 0.28;
      mainBeam.rotation.x = -0.18;
      headNeckGroup.add(mainBeam);

      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.18, 5), antlerMat);
      tine.position.set(side * 0.14, 0.76, -0.32);
      tine.rotation.x = 0.65;
      headNeckGroup.add(tine);
    }
  }

  // Short white-tipped tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.04, 0.5);
  bodyGroup.add(tailGroup);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), bellyMat);
  tail.rotation.x = -0.45;
  tail.position.set(0, -0.06, 0.06);
  tailGroup.add(tail);

  const makeLeg = (x: number, z: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.84, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.032, 0.76, 7), coatMat);
    leg.position.y = -0.38;
    pivot.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.09, 6), hoofMat);
    hoof.position.y = -0.79;
    pivot.add(hoof);
    bodyGroup.add(pivot);
    return pivot;
  };

  const fl = makeLeg(-0.14, -0.36);
  const fr = makeLeg(0.14, -0.36);
  const bl = makeLeg(-0.15, 0.36);
  const br = makeLeg(0.15, 0.36);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { group: root, parts: { bodyGroup, headNeckGroup, tailGroup, fl, fr, bl, br } };
}

function createCenderawasihProceduralMesh(): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const chestMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.25 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 });
  const plumeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xca8a04,
    emissiveIntensity: 0.2,
    roughness: 0.45,
    side: THREE.DoubleSide
  });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 6, 10), crimsonMat);
  torso.rotation.x = Math.PI / 2;
  bodyGroup.add(torso);

  const emeraldBreast = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), chestMat);
  emeraldBreast.position.set(0, -0.02, -0.13);
  bodyGroup.add(emeraldBreast);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), goldMat);
  head.position.set(0, 0.08, -0.25);
  bodyGroup.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), goldMat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 0.07, -0.37);
  bodyGroup.add(beak);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -0.1);
  wingShape.quadraticCurveTo(0.26, -0.16, 0.58, -0.05);
  wingShape.quadraticCurveTo(0.42, 0.14, 0, 0.12);
  wingShape.closePath();
  const cendWingGeo = new THREE.ShapeGeometry(wingShape, 8);
  cendWingGeo.rotateX(-Math.PI / 2);

  const makeWing = (side: number) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.11, 0.06, -0.04);
    const bladeMat = crimsonMat.clone();
    bladeMat.side = THREE.DoubleSide;
    const blade = new THREE.Mesh(cendWingGeo, bladeMat);
    if (side < 0) blade.scale.x = -1;
    wing.add(blade);
    const goldEdge = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.36, 4, 6), goldMat);
    goldEdge.rotation.z = Math.PI / 2;
    goldEdge.position.set(side * 0.26, 0.01, -0.08);
    wing.add(goldEdge);
    bodyGroup.add(wing);
    return wing;
  };

  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);

  // Flowing twin Cenderawasih ribbon tail plumes
  const plumeGeo = new THREE.PlaneGeometry(0.09, 0.95, 1, 6);
  plumeGeo.rotateX(-Math.PI / 2);
  const plumeLeft = new THREE.Mesh(plumeGeo, plumeMat);
  plumeLeft.position.set(-0.08, 0.02, 0.65);
  plumeLeft.rotation.y = -0.14;
  bodyGroup.add(plumeLeft);

  const plumeRight = new THREE.Mesh(plumeGeo, plumeMat);
  plumeRight.position.set(0.08, 0.02, 0.65);
  plumeRight.rotation.y = 0.14;
  bodyGroup.add(plumeRight);

  return { group: root, parts: { bodyGroup, leftWing, rightWing, plumeLeft, plumeRight } };
}

function createRangkongProceduralMesh(): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72, side: THREE.DoubleSide });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.65, side: THREE.DoubleSide });
  const beakGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
  const casqueRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });

  // Broad black hornbill torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.5, 6, 10), blackMat);
  torso.rotation.x = Math.PI / 2;
  bodyGroup.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 8), creamMat);
  neck.rotation.x = 1.1;
  neck.position.set(0, 0.08, -0.32);
  bodyGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), creamMat);
  head.position.set(0, 0.14, -0.45);
  bodyGroup.add(head);

  // Signature Curved Beak & Sculpted Top Casque (Enggang)
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42, 8), beakGoldMat);
  beak.rotation.x = -Math.PI / 2 - 0.12;
  beak.position.set(0, 0.11, -0.68);
  bodyGroup.add(beak);

  const casque = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.16, 6, 8), casqueRedMat);
  casque.rotation.x = Math.PI / 2 + 0.16;
  casque.position.set(0, 0.22, -0.57);
  bodyGroup.add(casque);

  // Curved feathered broad hornbill wings
  const hornbillWingShape = new THREE.Shape();
  hornbillWingShape.moveTo(0, -0.14);
  hornbillWingShape.quadraticCurveTo(0.45, -0.24, 0.9, -0.05);
  hornbillWingShape.quadraticCurveTo(0.76, 0.18, 0.4, 0.19);
  hornbillWingShape.quadraticCurveTo(0.15, 0.18, 0, 0.14);
  hornbillWingShape.closePath();
  const hornbillWingGeo = new THREE.ShapeGeometry(hornbillWingShape, 10);
  hornbillWingGeo.rotateX(-Math.PI / 2);

  const tipShape = new THREE.Shape();
  tipShape.moveTo(0.56, -0.1);
  tipShape.quadraticCurveTo(0.78, -0.12, 0.9, -0.04);
  tipShape.quadraticCurveTo(0.76, 0.14, 0.56, 0.14);
  tipShape.closePath();
  const hornbillTipGeo = new THREE.ShapeGeometry(tipShape, 6);
  hornbillTipGeo.rotateX(-Math.PI / 2);

  const makeWing = (side: number) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.16, 0.08, -0.05);
    const blade = new THREE.Mesh(hornbillWingGeo, blackMat);
    const tip = new THREE.Mesh(hornbillTipGeo, creamMat);
    tip.position.y = 0.004;
    if (side < 0) {
      blade.scale.x = -1;
      tip.scale.x = -1;
    }
    wing.add(blade, tip);
    bodyGroup.add(wing);
    return wing;
  };

  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);

  const tailFanGeo = new THREE.CircleGeometry(0.38, 10, Math.PI * 0.35, Math.PI * 0.3);
  tailFanGeo.rotateX(-Math.PI / 2);
  const tailWhite = new THREE.Mesh(tailFanGeo, creamMat);
  tailWhite.position.set(0, 0.0, 0.36);
  bodyGroup.add(tailWhite);
  const tailBand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.025, 10, 1, false, -0.5, 1.0), blackMat);
  tailBand.position.set(0, 0.01, 0.56);
  bodyGroup.add(tailBand);

  return { group: root, parts: { bodyGroup, leftWing, rightWing } };
}

function createKomodoProceduralMesh(): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const scaleMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.78, metalness: 0.08 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x857863, roughness: 0.86 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  const tongueMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

  // Heavy low-slung monitor lizard torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.05, 6, 12), scaleMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.15, 0.76, 1.0);
  torso.position.set(0, 0.42, 0);
  bodyGroup.add(torso);

  const underbelly = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.92, 6, 10), bellyMat);
  underbelly.rotation.x = Math.PI / 2;
  underbelly.position.set(0, 0.3, 0);
  bodyGroup.add(underbelly);

  // Armored reptilian neck + flat snout + forked tongue
  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 0.48, -0.68);
  bodyGroup.add(headNeckGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.42, 8), scaleMat);
  neck.rotation.x = Math.PI / 2 - 0.14;
  neck.position.set(0, 0.02, -0.14);
  headNeckGroup.add(neck);

  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.3, 6, 10), scaleMat);
  head.rotation.x = Math.PI / 2;
  head.scale.set(1.1, 0.72, 1.0);
  head.position.set(0, 0.04, -0.44);
  headNeckGroup.add(head);

  const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.008, 0.22, 5), tongueMat);
  tongue.rotation.x = Math.PI / 2;
  tongue.position.set(0, 0.01, -0.74);
  headNeckGroup.add(tongue);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), eyeMat);
    eye.position.set(side * 0.11, 0.08, -0.45);
    headNeckGroup.add(eye);
  }

  // Thick muscular swaying Komodo tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.4, 0.68);
  bodyGroup.add(tailGroup);
  const tailSeg = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.55, 8), scaleMat);
  tailSeg.rotation.x = Math.PI / 2 + 0.08;
  tailSeg.position.set(0, -0.05, 0.72);
  tailGroup.add(tailSeg);

  // 4 sprawling heavy clawed legs
  const makeLeg = (x: number, z: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.36, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.32, 7), scaleMat);
    upper.position.set(x > 0 ? 0.06 : -0.06, -0.12, 0);
    upper.rotation.z = x > 0 ? 0.45 : -0.45;
    pivot.add(upper);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 7), scaleMat);
    foot.scale.set(1.2, 0.55, 1.45);
    foot.position.set(x > 0 ? 0.12 : -0.12, -0.29, -0.02);
    pivot.add(foot);
    bodyGroup.add(pivot);
    return pivot;
  };

  const fl = makeLeg(-0.24, -0.44);
  const fr = makeLeg(0.24, -0.44);
  const bl = makeLeg(-0.25, 0.44);
  const br = makeLeg(0.25, 0.44);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { group: root, parts: { bodyGroup, headNeckGroup, tailGroup, fl, fr, bl, br } };
}

function createGajahSumateraProceduralMesh(): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x575b63, roughness: 0.88 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0x6e6a6a, roughness: 0.85, side: THREE.DoubleSide });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.82, 1.35, 8, 14), skinMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.65, 0);
  bodyGroup.add(torso);

  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 1.95, -0.95);
  bodyGroup.add(headNeckGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 12), skinMat);
  head.scale.set(0.96, 1.08, 1.02);
  head.position.set(0, 0.14, -0.2);
  headNeckGroup.add(head);

  const earGeo = new THREE.CircleGeometry(0.48, 10);
  const earLeft = new THREE.Mesh(earGeo, earInnerMat);
  earLeft.position.set(-0.5, 0.16, -0.05);
  earLeft.rotation.y = Math.PI * 0.35;
  headNeckGroup.add(earLeft);

  const earRight = new THREE.Mesh(earGeo, earInnerMat);
  earRight.position.set(0.5, 0.16, -0.05);
  earRight.rotation.y = -Math.PI * 0.35;
  headNeckGroup.add(earRight);

  const trunkGroup = new THREE.Group();
  trunkGroup.position.set(0, -0.05, -0.66);
  headNeckGroup.add(trunkGroup);
  const trunkUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.72, 8), skinMat);
  trunkUpper.position.set(0, -0.34, -0.08);
  trunkUpper.rotation.x = 0.2;
  const trunkTip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.55, 8), skinMat);
  trunkTip.position.set(0, -0.92, -0.2);
  trunkTip.rotation.x = -0.25;
  trunkGroup.add(trunkUpper, trunkTip);

  for (const side of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.52, 8), tuskMat);
    tusk.rotation.x = -Math.PI / 2 - 0.35;
    tusk.position.set(side * 0.2, -0.14, -0.62);
    headNeckGroup.add(tusk);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eye.position.set(side * 0.34, 0.22, -0.54);
    headNeckGroup.add(eye);
  }

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.65, 1.05);
  bodyGroup.add(tailGroup);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.78, 6), skinMat);
  tail.position.set(0, -0.36, 0.06);
  tail.rotation.x = 0.15;
  tailGroup.add(tail);

  const makeLeg = (x: number, z: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.25, z);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 1.24, 9), skinMat);
    col.position.y = -0.62;
    pivot.add(col);
    bodyGroup.add(pivot);
    return pivot;
  };
  const fl = makeLeg(-0.44, -0.64);
  const fr = makeLeg(0.44, -0.64);
  const bl = makeLeg(-0.44, 0.64);
  const br = makeLeg(0.44, 0.64);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group: root, parts: { bodyGroup, headNeckGroup, tailGroup, trunkGroup, earLeft, earRight, fl, fr, bl, br } };
}

function createBekantanProceduralMesh(): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const gingerMat = new THREE.MeshStandardMaterial({ color: 0xc2591b, roughness: 0.8 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.82 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xd99b7e, roughness: 0.65 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 6, 10), gingerMat);
  torso.position.set(0, 0.68, 0);
  torso.rotation.x = 0.28;
  bodyGroup.add(torso);

  const potBelly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), creamMat);
  potBelly.position.set(0, 0.62, -0.06);
  bodyGroup.add(potBelly);

  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 1.02, -0.14);
  bodyGroup.add(headNeckGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), gingerMat);
  headNeckGroup.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), noseMat);
  face.position.set(0, -0.02, -0.1);
  headNeckGroup.add(face);

  // Signature Long Bulbous Bekantan Nose!
  const bigNose = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.1, 6, 8), noseMat);
  bigNose.position.set(0, -0.05, -0.2);
  bigNose.rotation.x = 0.35;
  headNeckGroup.add(bigNose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    eye.position.set(side * 0.048, 0.02, -0.17);
    headNeckGroup.add(eye);
  }

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.55, 0.2);
  bodyGroup.add(tailGroup);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.72, 6), creamMat);
  tail.rotation.x = 0.85;
  tail.position.set(0, -0.16, 0.3);
  tailGroup.add(tail);

  const makeLimb = (x: number, y: number, z: number, len: number) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, len, 7), creamMat);
    m.position.y = -len * 0.5;
    p.add(m);
    bodyGroup.add(p);
    return p;
  };
  const fl = makeLimb(-0.22, 0.84, -0.12, 0.45);
  const fr = makeLimb(0.22, 0.84, -0.12, 0.45);
  const bl = makeLimb(-0.14, 0.46, 0.06, 0.45);
  const br = makeLimb(0.14, 0.46, 0.06, 0.45);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group: root, parts: { bodyGroup, headNeckGroup, tailGroup, fl, fr, bl, br } };
}

function createBantengJawaProceduralMesh(isAnoa = false): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const coatColor = isAnoa ? 0x292524 : 0x3b1d14;
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 });
  const sockMat = new THREE.MeshStandardMaterial({ color: isAnoa ? 0x57534e : 0xf8fafc, roughness: 0.75 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.45 });

  const s = isAnoa ? 0.72 : 1.05;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42 * s, 1.02 * s, 7, 12), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.05 * s, 0);
  bodyGroup.add(torso);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.38 * s, 10, 8), coatMat);
  hump.position.set(0, 1.24 * s, -0.32 * s);
  bodyGroup.add(hump);

  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 1.12 * s, -0.68 * s);
  bodyGroup.add(headNeckGroup);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.34 * s, 0.46 * s), coatMat);
  head.position.set(0, -0.02 * s, -0.18 * s);
  headNeckGroup.add(head);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.2 * s, 0.16 * s), sockMat);
  muzzle.position.set(0, -0.06 * s, -0.42 * s);
  headNeckGroup.add(muzzle);

  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.46 * s, 7), hornMat);
    horn.position.set(side * 0.2 * s, 0.22 * s, -0.12 * s);
    horn.rotation.z = -side * (isAnoa ? 0.22 : 0.65);
    horn.rotation.x = isAnoa ? -0.65 : -0.1;
    headNeckGroup.add(horn);
  }

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.12 * s, 0.68 * s);
  bodyGroup.add(tailGroup);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.02 * s, 0.56 * s, 6), coatMat);
  tail.position.set(0, -0.25 * s, 0.04 * s);
  tailGroup.add(tail);

  const makeLeg = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.92 * s, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * s, 0.075 * s, 0.48 * s, 7), coatMat);
    upper.position.y = -0.24 * s;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * s, 0.058 * s, 0.42 * s, 7), sockMat);
    lower.position.y = -0.68 * s;
    p.add(upper, lower);
    bodyGroup.add(p);
    return p;
  };
  const fl = makeLeg(-0.24 * s, -0.46 * s);
  const fr = makeLeg(0.24 * s, -0.46 * s);
  const bl = makeLeg(-0.24 * s, 0.46 * s);
  const br = makeLeg(0.24 * s, 0.46 * s);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group: root, parts: { bodyGroup, headNeckGroup, tailGroup, fl, fr, bl, br } };
}

function createKasuariProceduralMesh(): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const blackFeatherMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });
  const blueNeckMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48 });
  const wattleRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
  const casqueMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.5 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), blackFeatherMat);
  body.scale.set(0.88, 0.92, 1.32);
  body.position.set(0, 1.05, 0.05);
  bodyGroup.add(body);

  const headNeckGroup = new THREE.Group();
  headNeckGroup.position.set(0, 1.25, -0.34);
  bodyGroup.add(headNeckGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 0.56, 8), blueNeckMat);
  neck.position.set(0, 0.25, -0.04);
  neck.rotation.x = 0.14;
  headNeckGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), blueNeckMat);
  head.position.set(0, 0.55, -0.08);
  headNeckGroup.add(head);

  const casque = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), casqueMat);
  casque.position.set(0, 0.69, -0.08);
  casque.rotation.x = -0.18;
  headNeckGroup.add(casque);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.18, 6), casqueMat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 0.53, -0.24);
  headNeckGroup.add(beak);

  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), wattleRedMat);
  wattle.scale.set(0.8, 1.5, 0.7);
  wattle.position.set(0, 0.28, -0.14);
  headNeckGroup.add(wattle);

  const makeLeg = (x: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.88, 0.04);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.88, 7), legMat);
    leg.position.y = -0.44;
    p.add(leg);
    bodyGroup.add(p);
    return p;
  };
  const fl = makeLeg(-0.15);
  const fr = makeLeg(0.15);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group: root, parts: { bodyGroup, headNeckGroup, fl, fr } };
}

function createRegionalFlyingBirdProceduralMesh(
  variant: 'jalak_bali' | 'elang_jawa' | 'kakatua_maluku'
): {
  group: THREE.Group;
  parts: ProceduralRigParts;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primaryColor =
    variant === 'jalak_bali' ? 0xf8fafc : variant === 'kakatua_maluku' ? 0xfff1f2 : 0x78350f;
  const accentColor =
    variant === 'jalak_bali' ? 0x0284c7 : variant === 'kakatua_maluku' ? 0xf43f5e : 0xfbbf24;
  const wingTipColor =
    variant === 'jalak_bali' ? 0x18181b : variant === 'kakatua_maluku' ? 0xfda4af : 0x451a03;

  const bodyMat = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.65, side: THREE.DoubleSide });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, side: THREE.DoubleSide });
  const tipMat = new THREE.MeshStandardMaterial({ color: wingTipColor, roughness: 0.65, side: THREE.DoubleSide });

  const scaleFactor = variant === 'elang_jawa' ? 1.28 : 0.92;
  bodyGroup.scale.setScalar(scaleFactor);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.38, 6, 10), bodyMat);
  torso.rotation.x = Math.PI / 2;
  bodyGroup.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), bodyMat);
  head.position.set(0, 0.08, -0.26);
  bodyGroup.add(head);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 6), accentMat);
  crest.position.set(0, 0.2, -0.22);
  crest.rotation.x = 0.55;
  bodyGroup.add(crest);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 6), tipMat);
  beak.rotation.x = -Math.PI / 2 - 0.15;
  beak.position.set(0, 0.06, -0.38);
  bodyGroup.add(beak);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -0.12);
  wingShape.quadraticCurveTo(0.35, -0.2, 0.72, -0.04);
  wingShape.quadraticCurveTo(0.55, 0.16, 0, 0.14);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape, 8);
  wingGeo.rotateX(-Math.PI / 2);

  const makeWing = (side: number) => {
    const w = new THREE.Group();
    w.position.set(side * 0.12, 0.06, -0.04);
    const blade = new THREE.Mesh(wingGeo, bodyMat);
    if (side < 0) blade.scale.x = -1;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.16), tipMat);
    tip.position.set(side * 0.58, 0.01, -0.02);
    w.add(blade, tip);
    bodyGroup.add(w);
    return w;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);

  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34), tipMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.02, 0.34);
  bodyGroup.add(tail);

  return { group: root, parts: { bodyGroup, leftWing, rightWing } };
}

interface TropicalButterflyActor {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  center: THREE.Vector3;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
}

export interface WildlifeActor {
  id: string;
  species: WildlifeSpeciesId;
  displayName: string;
  wrapperGroup: THREE.Group;
  modelHandle: WildlifeModelHandle;
  proceduralParts: ProceduralRigParts;
  mode: 'ground_roam' | 'branch_swing' | 'canopy_fly' | 'tiger_patrol' | 'deer_herd';
  homePos: THREE.Vector3;
  targetPos: THREE.Vector3;
  yaw: number;
  speed: number;
  gaitPhase: number;
  state: WildlifeAnimState;
  stateTimer: number;
  /** Cooldown suara per individu */
  soundCooldown: number;
  /** Cooldown serangan/sergahan harimau */
  attackCooldown: number;
  /** Offset fase unik */
  phaseOffset: number;
  /** Parameter jalur terbang burung */
  orbitRadiusX: number;
  orbitRadiusZ: number;
  baseAltitude: number;
  isStag?: boolean;
}

export interface WildlifeUpdateCallbacks {
  onTigerWarning: (distance: number) => void;
  onTigerChallengeHit: (damage: number, pushDirX: number, pushDirZ: number) => void;
  onPlayTigerRoar: (intensity: number) => void;
  onPlayElephantCall?: () => void;
  onPlayDeerStartle: () => void;
  onPlayBirdCall: (species: WildlifeSpeciesId) => void;
  onPlayOrangutanCall: () => void;
}

export interface DenseForestWildlifeSystem {
  actors: WildlifeActor[];
  setActive: (active: boolean) => void;
  dispose: () => void;
  update: (
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    playerSpeedMs: number,
    callbacks: WildlifeUpdateCallbacks
  ) => void;
  getNearestObservable: (
    playerPos: THREE.Vector3,
    maxDist: number
  ) => { id: string; species: WildlifeSpeciesId; displayName: string; distance: number } | null;
}

export function createLocationWildlifeSystem(
  locId: IslandZoneId,
  parentGroup: THREE.Object3D
): DenseForestWildlifeSystem {
  const wildlifeGroup = new THREE.Group();
  parentGroup.add(wildlifeGroup);
  let isSystemActive = true;

  const dest = getDestinationById(locId);
  const originX = dest.position[0];
  const originZ = dest.position[1];
  const toWorldXZ = (lx: number, lz: number): [number, number] => [originX + lx, originZ + lz];
  const localGround = (lx: number, lz: number) => getLocationLocalHeightAt(locId, lx, lz);

  const stripeTex = createTigerStripeTexture();
  const actors: WildlifeActor[] = [];

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.92 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x2c5e24, roughness: 0.85 });

  const addSwingBranchPerch = (wx: number, groundY: number, wz: number) => {
    const branchGroup = new THREE.Group();
    const perchY = groundY + 11.4;
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 9.5, 7), barkMat);
    limb.rotation.z = Math.PI / 2;
    limb.position.set(wx, perchY, wz);
    limb.castShadow = true;
    branchGroup.add(limb);

    for (const vx of [-2.4, 2.4]) {
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 5), vineMat);
      vine.position.set(wx + vx, perchY - 1.5, wz);
      branchGroup.add(vine);
    }
    wildlifeGroup.add(branchGroup);
  };

  // 1. ORANGUTAN (Sumatera Utara & Kalimantan)
  const orangutanSpecs: Array<{ id: string; name: string; lx: number; lz: number; branch: boolean }> =
    locId === 'sumatera_utara'
      ? [
          { id: 'orangutan_sum_1', name: 'Orangutan Sumatera (Kanopi)', lx: 34, lz: 18, branch: true },
          { id: 'orangutan_sum_2', name: 'Orangutan Sumatera', lx: 22, lz: -18, branch: false }
        ]
      : locId === 'kalimantan'
        ? [
            { id: 'orangutan_kal_1', name: 'Orangutan Kalimantan (Kanopi)', lx: 24, lz: 12, branch: true },
            { id: 'orangutan_kal_2', name: 'Orangutan Kalimantan', lx: -24, lz: -22, branch: false },
            { id: 'orangutan_kal_3', name: 'Orangutan Kalimantan (Dahan)', lx: -18, lz: 14, branch: true }
          ]
        : [];

  orangutanSpecs.forEach((spec, idx) => {
    const [wx, wz] = toWorldXZ(spec.lx, spec.lz);
    const gy = localGround(spec.lx, spec.lz);
    if (spec.branch) addSwingBranchPerch(wx, gy, wz);

    const { group, parts } = createOrangutanProceduralMesh(spec.branch);
    const modelHandle = loadWildlifeAssetWithFallback('orangutan', group);
    const wrapper = new THREE.Group();
    wrapper.add(modelHandle.container);
    const startY = spec.branch ? gy + 9.85 : gy;
    wrapper.position.set(wx, startY, wz);
    wildlifeGroup.add(wrapper);

    actors.push({
      id: spec.id,
      species: 'orangutan',
      displayName: spec.name,
      wrapperGroup: wrapper,
      modelHandle,
      proceduralParts: parts,
      mode: spec.branch ? 'branch_swing' : 'ground_roam',
      homePos: new THREE.Vector3(wx, startY, wz),
      targetPos: new THREE.Vector3(wx + 4, startY, wz - 4),
      yaw: idx * 1.4,
      speed: spec.branch ? 1.8 : 1.5,
      gaitPhase: idx * 1.7,
      state: 'walk',
      stateTimer: 4 + idx,
      soundCooldown: 4 + idx * 2,
      attackCooldown: 0,
      phaseOffset: idx * 2.1,
      orbitRadiusX: 3.4,
      orbitRadiusZ: 0,
      baseAltitude: startY
    });
  });

  // 2. HARIMAU SUMATERA (Sumatera Utara)
  const tigerSpecs: Array<{ id: string; name: string; lx: number; lz: number }> =
    locId === 'sumatera_utara'
      ? [{ id: 'harimau_sumut_1', name: 'Harimau Sumatera', lx: 22, lz: -28 }]
      : [];

  tigerSpecs.forEach((spec, idx) => {
    const [wx, wz] = toWorldXZ(spec.lx, spec.lz);
    const gy = localGround(spec.lx, spec.lz);
    const { group, parts } = createTigerProceduralMesh(stripeTex);
    const modelHandle = loadWildlifeAssetWithFallback('sumatran_tiger', group);

    const wrapper = new THREE.Group();
    wrapper.add(modelHandle.container);
    wrapper.position.set(wx, gy, wz);
    wildlifeGroup.add(wrapper);

    actors.push({
      id: spec.id,
      species: 'sumatran_tiger',
      displayName: spec.name,
      wrapperGroup: wrapper,
      modelHandle,
      proceduralParts: parts,
      mode: 'tiger_patrol',
      homePos: new THREE.Vector3(wx, gy, wz),
      targetPos: new THREE.Vector3(wx + 10, gy, wz - 6),
      yaw: idx * 2.2,
      speed: 2.3,
      gaitPhase: idx * 1.3,
      state: 'walk',
      stateTimer: 5,
      soundCooldown: 0,
      attackCooldown: 0,
      phaseOffset: idx * 3.1,
      orbitRadiusX: 13,
      orbitRadiusZ: 12,
      baseAltitude: gy
    });
  });

  // 3. KOMODO DRAGON (Pulau Padar & Komodo - NTT)
  const komodoSpecs: Array<{ id: string; name: string; lx: number; lz: number }> =
    locId === 'ntt'
      ? [
          { id: 'komodo_1', name: 'Komodo Pulau Padar', lx: -8, lz: 16 },
          { id: 'komodo_2', name: 'Komodo Savana NTT', lx: 16, lz: 10 },
          { id: 'komodo_3', name: 'Komodo Pesisir Timur', lx: -20, lz: -6 }
        ]
      : [];

  komodoSpecs.forEach((spec, idx) => {
    const [wx, wz] = toWorldXZ(spec.lx, spec.lz);
    const gy = localGround(spec.lx, spec.lz);
    const { group, parts } = createKomodoProceduralMesh();
    const modelHandle = loadWildlifeAssetWithFallback('komodo', group);

    const wrapper = new THREE.Group();
    wrapper.add(modelHandle.container);
    wrapper.position.set(wx, gy, wz);
    wildlifeGroup.add(wrapper);

    actors.push({
      id: spec.id,
      species: 'komodo',
      displayName: spec.name,
      wrapperGroup: wrapper,
      modelHandle,
      proceduralParts: parts,
      mode: 'ground_roam',
      homePos: new THREE.Vector3(wx, gy, wz),
      targetPos: new THREE.Vector3(wx + 6, gy, wz - 5),
      yaw: idx * 1.8,
      speed: 1.65,
      gaitPhase: idx * 1.5,
      state: 'walk',
      stateTimer: 5,
      soundCooldown: 4,
      attackCooldown: 0,
      phaseOffset: idx * 2.3,
      orbitRadiusX: 12,
      orbitRadiusZ: 12,
      baseAltitude: gy
    });
  });

  // 4. RUSA TIMOR (NTT, Sumatera Utara, Bali, Jawa Tengah, Jawa Timur, Sulawesi Selatan, Maluku)
  const deerSpecs: Array<{ id: string; name: string; lx: number; lz: number; stag: boolean }> =
    locId === 'ntt'
      ? [
          { id: 'rusa_ntt_1', name: 'Rusa Timor Savana', lx: -36, lz: 12, stag: true },
          { id: 'rusa_ntt_2', name: 'Rusa Timor', lx: -40, lz: 16, stag: false }
        ]
      : locId === 'sumatera_utara'
        ? [
            { id: 'rusa_sum_1', name: 'Rusa Timor Toba', lx: 56, lz: 8, stag: true },
            { id: 'rusa_sum_2', name: 'Rusa Timor', lx: 58, lz: 14, stag: false }
          ]
        : locId === 'bali'
          ? [
              { id: 'rusa_bali_1', name: 'Rusa Menjangan Bali Barat', lx: -42, lz: -10, stag: true },
              { id: 'rusa_bali_2', name: 'Rusa Menjangan', lx: 32, lz: 2, stag: false }
            ]
          : locId === 'jawa_tengah'
            ? [
                { id: 'rusa_jateng_1', name: 'Kijang Lereng Merapi', lx: -34, lz: -12, stag: true },
                { id: 'rusa_jateng_2', name: 'Rusa Jawa Kedu', lx: 34, lz: -10, stag: false }
              ]
            : locId === 'jawa_timur'
              ? [{ id: 'rusa_jatim_1', name: 'Rusa Pegunungan Tengger', lx: 50, lz: -12, stag: true }]
              : locId === 'sulawesi_selatan'
                ? [{ id: 'rusa_sulsel_1', name: 'Rusa Dataran Toraja', lx: 28, lz: 22, stag: true }]
                : locId === 'maluku'
                  ? [{ id: 'rusa_maluku_1', name: 'Rusa Banda Neira', lx: -46, lz: 24, stag: true }]
                  : [];

  deerSpecs.forEach((spec, idx) => {
    const [wx, wz] = toWorldXZ(spec.lx, spec.lz);
    const gy = localGround(spec.lx, spec.lz);
    const { group, parts } = createRusaTimorProceduralMesh(spec.stag);
    const modelHandle = loadWildlifeAssetWithFallback('rusa_timor', group);

    const wrapper = new THREE.Group();
    wrapper.add(modelHandle.container);
    wrapper.position.set(wx, gy, wz);
    wildlifeGroup.add(wrapper);

    actors.push({
      id: spec.id,
      species: 'rusa_timor',
      displayName: spec.name,
      wrapperGroup: wrapper,
      modelHandle,
      proceduralParts: parts,
      mode: 'deer_herd',
      homePos: new THREE.Vector3(wx, gy, wz),
      targetPos: new THREE.Vector3(wx + 5, gy, wz + 3),
      yaw: idx * 1.1,
      speed: 2.1,
      gaitPhase: idx * 0.9,
      state: idx % 2 === 0 ? 'eat' : 'walk',
      stateTimer: 3 + (idx % 3) * 2,
      soundCooldown: 0,
      attackCooldown: 0,
      phaseOffset: idx * 1.6,
      orbitRadiusX: 11,
      orbitRadiusZ: 11,
      baseAltitude: gy,
      isStag: spec.stag
    });
  });

  // 4b. SATWA DARAT KHAS TIAP PULAU (Gajah Sumatera, Bekantan, Banteng Jawa, Anoa, Kasuari)
  const endemicGroundSpecs: Array<{
    id: string;
    species: 'gajah_sumatera' | 'bekantan' | 'banteng_jawa' | 'anoa' | 'kasuari';
    name: string;
    lx: number;
    lz: number;
    speed: number;
  }> =
    locId === 'sumatera_utara'
      ? [
          { id: 'gajah_sumut_1', species: 'gajah_sumatera', name: 'Gajah Sumatera Bukit Barisan', lx: 30, lz: -14, speed: 1.45 },
          { id: 'gajah_sumut_2', species: 'gajah_sumatera', name: 'Gajah Sumatera', lx: -56, lz: 8, speed: 1.4 }
        ]
      : locId === 'kalimantan'
        ? [
            { id: 'bekantan_kal_1', species: 'bekantan', name: 'Bekantan Sungai Kapuas', lx: 18, lz: -18, speed: 1.85 },
            { id: 'bekantan_kal_2', species: 'bekantan', name: 'Bekantan Kalimantan', lx: -18, lz: 20, speed: 1.75 }
          ]
        : locId === 'jawa_timur'
          ? [
              { id: 'banteng_jatim_1', species: 'banteng_jawa', name: 'Banteng Jawa Tengger', lx: 38, lz: -22, speed: 1.6 },
              { id: 'banteng_jatim_2', species: 'banteng_jawa', name: 'Banteng Jawa Timur', lx: -50, lz: 28, speed: 1.55 }
            ]
          : locId === 'sulawesi_selatan'
            ? [
                { id: 'anoa_sulsel_1', species: 'anoa', name: 'Anoa Pegunungan Sulawesi', lx: -32, lz: -16, speed: 1.65 },
                { id: 'anoa_sulsel_2', species: 'anoa', name: 'Anoa Tana Toraja', lx: 28, lz: -18, speed: 1.6 }
              ]
            : locId === 'papua'
              ? [
                  { id: 'kasuari_papua_1', species: 'kasuari', name: 'Kasuari Gelambir Papua', lx: 16, lz: -16, speed: 2.0 },
                  { id: 'kasuari_papua_2', species: 'kasuari', name: 'Kasuari Rimba Baliem', lx: -20, lz: -20, speed: 1.95 }
                ]
              : [];

  endemicGroundSpecs.forEach((spec, idx) => {
    const [wx, wz] = toWorldXZ(spec.lx, spec.lz);
    const gy = localGround(spec.lx, spec.lz);
    const built =
      spec.species === 'gajah_sumatera'
        ? createGajahSumateraProceduralMesh()
        : spec.species === 'bekantan'
          ? createBekantanProceduralMesh()
          : spec.species === 'kasuari'
            ? createKasuariProceduralMesh()
            : createBantengJawaProceduralMesh(spec.species === 'anoa');
    const modelHandle = loadWildlifeAssetWithFallback(spec.species, built.group);
    const wrapper = new THREE.Group();
    wrapper.add(modelHandle.container);
    wrapper.position.set(wx, gy, wz);
    wildlifeGroup.add(wrapper);

    actors.push({
      id: spec.id,
      species: spec.species,
      displayName: spec.name,
      wrapperGroup: wrapper,
      modelHandle,
      proceduralParts: built.parts,
      mode: 'ground_roam',
      homePos: new THREE.Vector3(wx, gy, wz),
      targetPos: new THREE.Vector3(wx + 6, gy, wz + 4),
      yaw: idx * 2.1,
      speed: spec.speed,
      gaitPhase: idx * 1.3,
      state: idx % 2 === 0 ? 'walk' : 'eat',
      stateTimer: 4 + idx,
      soundCooldown: 4 + idx * 3,
      attackCooldown: 0,
      phaseOffset: idx * 1.9,
      orbitRadiusX: 11,
      orbitRadiusZ: 11,
      baseAltitude: gy
    });
  });

  // 5. BURUNG ENDEMIK TIAP PULAU (Jalak Bali, Elang Jawa, Rangkong, Kakatua Maluku, Cenderawasih)
  const birdSpecs: Array<{
    id: string;
    species: 'cenderawasih' | 'rangkong' | 'jalak_bali' | 'elang_jawa' | 'kakatua_maluku';
    name: string;
    lx: number;
    lz: number;
    rx: number;
    rz: number;
    alt: number;
  }> =
    locId === 'bali'
      ? [
          { id: 'jalak_bali_1', species: 'jalak_bali', name: 'Jalak Bali Putih', lx: 18, lz: -8, rx: 22, rz: 16, alt: 13.5 },
          { id: 'jalak_bali_2', species: 'jalak_bali', name: 'Jalak Bali Jatiluwih', lx: -24, lz: -6, rx: 20, rz: 16, alt: 15.0 }
        ]
      : locId === 'jawa_tengah'
        ? [
            { id: 'elang_jateng_1', species: 'elang_jawa', name: 'Elang Jawa (Garuda Nusantara)', lx: -18, lz: -18, rx: 26, rz: 20, alt: 19.5 },
            { id: 'elang_jateng_2', species: 'elang_jawa', name: 'Elang Jawa Merapi', lx: 22, lz: -12, rx: 22, rz: 18, alt: 17.5 }
          ]
        : locId === 'jawa_timur'
          ? [
              { id: 'elang_jatim_1', species: 'elang_jawa', name: 'Elang Jawa Kaldera Bromo', lx: 12, lz: -18, rx: 26, rz: 20, alt: 19.0 }
            ]
          : locId === 'maluku'
            ? [
                { id: 'kakatua_maluku_1', species: 'kakatua_maluku', name: 'Kakatua Maluku Seram', lx: -28, lz: 8, rx: 22, rz: 16, alt: 14.5 },
                { id: 'kakatua_maluku_2', species: 'kakatua_maluku', name: 'Kakatua Jambul Banda', lx: -16, lz: 18, rx: 20, rz: 14, alt: 16.0 }
              ]
            : locId === 'papua'
              ? [
                  { id: 'cend_papua_1', species: 'cenderawasih', name: 'Burung Cenderawasih Papua', lx: -6, lz: 4, rx: 22, rz: 16, alt: 14.5 },
                  { id: 'cend_papua_2', species: 'cenderawasih', name: 'Burung Cenderawasih Raja Ampat', lx: -48, lz: -8, rx: 24, rz: 18, alt: 16.0 }
                ]
              : locId === 'kalimantan' || locId === 'sumatera_utara' || locId === 'sulawesi_selatan'
                ? [
                    { id: `rangkong_${locId}_1`, species: 'rangkong', name: 'Burung Rangkong (Enggang)', lx: 12, lz: 0, rx: 24, rz: 20, alt: 17.5 },
                    { id: `rangkong_${locId}_2`, species: 'rangkong', name: 'Burung Rangkong Nusantara', lx: -18, lz: -14, rx: 22, rz: 18, alt: 19.0 }
                  ]
                : [
                    { id: `bird_${locId}_1`, species: 'rangkong', name: 'Burung Rangkong Nusantara', lx: 0, lz: 0, rx: 26, rz: 20, alt: 18.0 }
                  ];

  birdSpecs.forEach((spec, idx) => {
    const isCend = spec.species === 'cenderawasih';
    const { group, parts } =
      spec.species === 'cenderawasih'
        ? createCenderawasihProceduralMesh()
        : spec.species === 'rangkong'
          ? createRangkongProceduralMesh()
          : createRegionalFlyingBirdProceduralMesh(spec.species);
    const modelHandle = loadWildlifeAssetWithFallback(spec.species, group);

    const [wx, wz] = toWorldXZ(spec.lx, spec.lz);
    const wrapper = new THREE.Group();
    wrapper.add(modelHandle.container);
    const groundAtCenter = localGround(spec.lx, spec.lz);
    wrapper.position.set(wx + spec.rx, groundAtCenter + spec.alt, wz);
    wildlifeGroup.add(wrapper);

    actors.push({
      id: spec.id,
      species: spec.species,
      displayName: spec.name,
      wrapperGroup: wrapper,
      modelHandle,
      proceduralParts: parts,
      mode: 'canopy_fly',
      homePos: new THREE.Vector3(wx, groundAtCenter + spec.alt, wz),
      targetPos: new THREE.Vector3(wx, groundAtCenter + spec.alt, wz),
      yaw: 0,
      speed: isCend || spec.species === 'jalak_bali' ? 0.44 : 0.34,
      gaitPhase: idx * 2.4,
      state: 'fly',
      stateTimer: 99,
      soundCooldown: 3 + idx * 2.5,
      attackCooldown: 0,
      phaseOffset: idx * 1.85,
      orbitRadiusX: spec.rx,
      orbitRadiusZ: spec.rz,
      baseAltitude: spec.alt
    });
  });

  // 6. KUPU-KUPU TROPIS INDONESIA (di sekitar jalur jalan aktif)
  const butterflyWingShape = new THREE.Shape();
  butterflyWingShape.moveTo(0, -0.02);
  butterflyWingShape.quadraticCurveTo(0.11, -0.12, 0.16, -0.05);
  butterflyWingShape.quadraticCurveTo(0.14, 0.02, 0.07, 0.03);
  butterflyWingShape.quadraticCurveTo(0.13, 0.09, 0.08, 0.13);
  butterflyWingShape.quadraticCurveTo(0.02, 0.11, 0, 0.04);
  butterflyWingShape.closePath();
  const butterflyWingGeo = new THREE.ShapeGeometry(butterflyWingShape, 8);
  butterflyWingGeo.rotateX(-Math.PI / 2);

  const butterflyPalettes = [
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      side: THREE.DoubleSide
    }),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.3,
      roughness: 0.38,
      side: THREE.DoubleSide
    }),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.32,
      roughness: 0.35,
      side: THREE.DoubleSide
    })
  ];
  const butterflyBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.6 });
  const butterflyBodyGeo = new THREE.CapsuleGeometry(0.012, 0.08, 4, 6);
  butterflyBodyGeo.rotateX(Math.PI / 2);

  const butterflies: TropicalButterflyActor[] = [];
  if (locId !== 'jawa_timur') {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const ox = Math.cos(ang) * (8 + (i % 3) * 6);
      const oz = Math.sin(ang) * (8 + (i % 3) * 6);
      const [wx, wz] = toWorldXZ(ox, oz);
      const gy = localGround(ox, oz);
      if (gy < WATER_LEVEL_Y + 0.5) continue;
      const mat = butterflyPalettes[i % butterflyPalettes.length];
      const root = new THREE.Group();
      const body = new THREE.Mesh(butterflyBodyGeo, butterflyBodyMat);
      const leftWing = new THREE.Mesh(butterflyWingGeo, mat);
      leftWing.scale.x = -1;
      const rightWing = new THREE.Mesh(butterflyWingGeo, mat);
      root.add(body, leftWing, rightWing);
      const center = new THREE.Vector3(wx, gy + 1.4 + (i % 3) * 0.4, wz);
      root.position.copy(center);
      wildlifeGroup.add(root);
      butterflies.push({
        root,
        leftWing,
        rightWing,
        center,
        radiusX: 2.0 + (i % 3) * 0.8,
        radiusZ: 1.8 + ((i + 1) % 3) * 0.7,
        speed: 0.85 + (i % 4) * 0.22,
        phase: i * 1.37
      });
    }
  }

  const pickNewWaypoint = (actor: WildlifeActor, maxRadius: number) => {
    const ang = Math.random() * Math.PI * 2;
    const rad = 3 + Math.random() * maxRadius;
    const nx = actor.homePos.x + Math.cos(ang) * rad;
    const nz = actor.homePos.z + Math.sin(ang) * rad;
    const ny = getTerrainHeightAt(nx, nz);
    if (ny > WATER_LEVEL_Y + 0.5) {
      actor.targetPos.set(nx, ny, nz);
    }
  };

  return {
    actors,
    setActive: (active) => {
      isSystemActive = active;
      wildlifeGroup.visible = active;
    },
    dispose: () => {
      wildlifeGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      stripeTex.dispose();
      parentGroup.remove(wildlifeGroup);
    },
    update: (delta, elapsed, playerPos, playerSpeedMs, callbacks) => {
      if (!isSystemActive) return;

      // Animate sunlit tropical butterflies along forest clearings
      for (let b = 0; b < butterflies.length; b++) {
        const bf = butterflies[b];
        const t = elapsed * bf.speed + bf.phase;
        const bx = bf.center.x + Math.sin(t) * bf.radiusX;
        const bz = bf.center.z + Math.sin(t * 1.6) * bf.radiusZ;
        const by = bf.center.y + Math.sin(elapsed * 2.9 + bf.phase) * 0.42;
        const dx = Math.cos(t) * bf.radiusX * bf.speed;
        const dz = Math.cos(t * 1.6) * bf.radiusZ * bf.speed * 1.6;
        bf.root.position.set(bx, by, bz);
        bf.root.rotation.y = Math.atan2(-dx, -dz);
        const flap = Math.sin(elapsed * 18.5 + bf.phase) * 0.95;
        bf.leftWing.rotation.z = flap;
        bf.rightWing.rotation.z = -flap;
      }

      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.soundCooldown > 0) a.soundCooldown -= delta;
        if (a.attackCooldown > 0) a.attackCooldown -= delta;
        a.stateTimer -= delta;

        _toPlayer.subVectors(playerPos, a.wrapperGroup.position);
        const distSq = _toPlayer.x * _toPlayer.x + _toPlayer.z * _toPlayer.z;
        const dist = Math.sqrt(distSq);

        // ============================================================
        // A. BURUNG CENDERAWASIH & RANGKONG (TERBANG KANOPI POHON)
        // ============================================================
        if (a.mode === 'canopy_fly') {
          const theta = elapsed * a.speed + a.phaseOffset;
          const nx = a.homePos.x + Math.cos(theta) * a.orbitRadiusX;
          const nz = a.homePos.z + Math.sin(theta * 1.5) * a.orbitRadiusZ;
          const groundBelow = getTerrainHeightAt(nx, nz);
          const ny = groundBelow + a.baseAltitude + Math.sin(theta * 2.0) * 1.4;

          const dx = nx - a.wrapperGroup.position.x;
          const dz = nz - a.wrapperGroup.position.z;
          const targetYaw = Math.atan2(-dx, -dz);
          a.yaw = THREE.MathUtils.lerp(a.yaw, targetYaw, Math.min(1, delta * 4.5));

          a.wrapperGroup.position.set(nx, ny, nz);
          a.wrapperGroup.rotation.y = targetYaw;
          a.wrapperGroup.rotation.z = Math.sin(theta * 1.5) * 0.24; // Natural banking angle in turns

          if (!a.modelHandle.isGlbActive) {
            const flapSpeed = a.species === 'cenderawasih' ? 11.5 : 7.2;
            const glideWave = Math.sin(elapsed * 0.8 + a.phaseOffset);
            const flapAmp = glideWave > 0.4 ? 0.14 : 0.72; // Alternate flapping & gliding!
            const flap = Math.sin(elapsed * flapSpeed + a.phaseOffset) * flapAmp;
            if (a.proceduralParts.leftWing) a.proceduralParts.leftWing.rotation.z = flap;
            if (a.proceduralParts.rightWing) a.proceduralParts.rightWing.rotation.z = -flap;
            if (a.proceduralParts.plumeLeft) {
              a.proceduralParts.plumeLeft.rotation.x = Math.sin(elapsed * 5 + a.phaseOffset) * 0.16;
            }
            if (a.proceduralParts.plumeRight) {
              a.proceduralParts.plumeRight.rotation.x = -Math.sin(elapsed * 5 + a.phaseOffset) * 0.16;
            }
          } else {
            updateGlbWildlifeAnimation(a.modelHandle, 'fly', delta);
          }

          if (dist < 46 && a.soundCooldown <= 0) {
            a.soundCooldown = 8 + Math.random() * 7;
            callbacks.onPlayBirdCall(a.species);
          }
          continue;
        }

        // ============================================================
        // B. ORANGUTAN BERGELANTUNGAN DI DAHAN TINGGI
        // ============================================================
        if (a.mode === 'branch_swing') {
          const swingPhase = elapsed * 1.35 + a.phaseOffset;
          const xOffset = Math.sin(swingPhase) * a.orbitRadiusX;
          const yArc = Math.cos(swingPhase * 2) * 0.18;
          const nx = a.homePos.x + xOffset;
          const gy = getTerrainHeightAt(nx, a.homePos.z);
          a.wrapperGroup.position.set(nx, gy + 9.75 + yArc, a.homePos.z);
          a.wrapperGroup.rotation.y = Math.cos(swingPhase) > 0 ? -Math.PI / 2 : Math.PI / 2;

          if (!a.modelHandle.isGlbActive) {
            const armSwing = Math.sin(swingPhase * 2) * 0.42;
            if (a.proceduralParts.fl) a.proceduralParts.fl.rotation.x = Math.PI - 0.15 + armSwing;
            if (a.proceduralParts.fr) a.proceduralParts.fr.rotation.x = Math.PI - 0.15 - armSwing;
            if (a.proceduralParts.bl) a.proceduralParts.bl.rotation.x = Math.sin(swingPhase) * 0.25;
            if (a.proceduralParts.br) a.proceduralParts.br.rotation.x = -Math.sin(swingPhase) * 0.25;
            if (a.proceduralParts.headNeckGroup) {
              a.proceduralParts.headNeckGroup.rotation.y = Math.sin(elapsed * 1.1 + a.phaseOffset) * 0.35;
            }
          } else {
            updateGlbWildlifeAnimation(a.modelHandle, 'run', delta);
          }

          if (dist < 32 && a.soundCooldown <= 0) {
            a.soundCooldown = 14 + Math.random() * 10;
            callbacks.onPlayOrangutanCall();
          }
          continue;
        }

        // ============================================================
        // C. HARIMAU SUMATERA (WASPADA + MENGAUM + TANTANGAN JAGA JARAK)
        // ============================================================
        if (a.mode === 'tiger_patrol') {
          let desiredSpeed = 2.2;
          if (dist < 22.0) {
            // Player entered tiger territory!
            const targetYaw = Math.atan2(-_toPlayer.x, -_toPlayer.z);
            a.yaw = targetYaw;
            a.wrapperGroup.rotation.y = targetYaw;

            if (a.soundCooldown <= 0) {
              a.soundCooldown = 4.8;
              callbacks.onPlayTigerRoar(dist < 12 ? 1.1 : 0.72);
              callbacks.onTigerWarning(Math.round(dist));
            }

            if (dist < 13.5 && dist > 3.6) {
              // Stalk slowly toward intruder
              a.state = 'run';
              desiredSpeed = 4.4;
              _moveDir.set(_toPlayer.x, 0, _toPlayer.z).normalize();
              const nx = a.wrapperGroup.position.x + _moveDir.x * desiredSpeed * delta;
              const nz = a.wrapperGroup.position.z + _moveDir.z * desiredSpeed * delta;
              const ny = getTerrainHeightAt(nx, nz);
              a.wrapperGroup.position.set(nx, ny, nz);
            } else {
              a.state = 'warn';
              desiredSpeed = 0;
            }

            if (dist < 5.2 && a.attackCooldown <= 0) {
              a.attackCooldown = 3.4;
              callbacks.onPlayTigerRoar(1.25);
              _moveDir.set(_toPlayer.x, 0, _toPlayer.z).normalize();
              callbacks.onTigerChallengeHit(10, _moveDir.x * 4.5, _moveDir.z * 4.5);
            }
          } else {
            // Calm misty forest patrol
            if (a.stateTimer <= 0 || a.wrapperGroup.position.distanceTo(a.targetPos) < 1.5) {
              if (a.state === 'walk' && Math.random() < 0.35) {
                a.state = 'idle';
                a.stateTimer = 2.5 + Math.random() * 2.5;
              } else {
                a.state = 'walk';
                a.stateTimer = 5 + Math.random() * 4;
                pickNewWaypoint(a, a.orbitRadiusX);
              }
            }

            if (a.state === 'walk') {
              _moveDir.subVectors(a.targetPos, a.wrapperGroup.position);
              _moveDir.y = 0;
              if (_moveDir.lengthSq() > 0.05) {
                _moveDir.normalize();
                const targetYaw = Math.atan2(-_moveDir.x, -_moveDir.z);
                a.wrapperGroup.rotation.y = targetYaw;
                const nx = a.wrapperGroup.position.x + _moveDir.x * desiredSpeed * delta;
                const nz = a.wrapperGroup.position.z + _moveDir.z * desiredSpeed * delta;
                a.wrapperGroup.position.set(nx, getTerrainHeightAt(nx, nz), nz);
              }
            } else {
              desiredSpeed = 0;
            }
          }

          if (!a.modelHandle.isGlbActive) {
            a.gaitPhase += desiredSpeed * delta * 2.6;
            const swing = desiredSpeed > 0.2 ? Math.sin(a.gaitPhase) * 0.45 : 0;
            const crouchDrop = a.state === 'warn' || dist < 20 ? -0.14 : 0;
            a.proceduralParts.bodyGroup.position.y = crouchDrop + (desiredSpeed > 0.2 ? Math.abs(Math.sin(a.gaitPhase)) * 0.05 : 0);
            if (a.proceduralParts.fl) a.proceduralParts.fl.rotation.x = swing;
            if (a.proceduralParts.fr) a.proceduralParts.fr.rotation.x = -swing;
            if (a.proceduralParts.bl) a.proceduralParts.bl.rotation.x = -swing;
            if (a.proceduralParts.br) a.proceduralParts.br.rotation.x = swing;
            if (a.proceduralParts.tailGroup) {
              a.proceduralParts.tailGroup.rotation.y = Math.sin(elapsed * 3.4 + a.phaseOffset) * 0.34;
            }
          } else {
            updateGlbWildlifeAnimation(a.modelHandle, a.state, delta);
          }
          continue;
        }

        // ============================================================
        // D. RUSA TIMOR / KANCIL & ORANGUTAN LANTAI HUTAN
        // ============================================================
        const spookThreshold = playerSpeedMs > 8.0 ? 20.5 : 14.0;
        let currentSpeed = 0;

        if (a.mode === 'deer_herd' && dist < spookThreshold) {
          // Shy deer herd bolts away from approaching player!
          if (a.state !== 'run') {
            a.state = 'run';
            a.stateTimer = 4.0;
            if (a.soundCooldown <= 0) {
              a.soundCooldown = 5.0;
              callbacks.onPlayDeerStartle();
            }
          }
          _moveDir.set(-_toPlayer.x, 0, -_toPlayer.z).normalize();
          currentSpeed = 9.4;
          const nx = a.wrapperGroup.position.x + _moveDir.x * currentSpeed * delta;
          const nz = a.wrapperGroup.position.z + _moveDir.z * currentSpeed * delta;
          const ny = getTerrainHeightAt(nx, nz);
          if (ny > WATER_LEVEL_Y + 0.45) {
            a.wrapperGroup.position.set(nx, ny, nz);
          }
          a.wrapperGroup.rotation.y = Math.atan2(-_moveDir.x, -_moveDir.z);
        } else {
          if (a.state === 'run' && dist > 26.0) {
            a.state = 'eat';
            a.stateTimer = 4.0;
          } else if (a.stateTimer <= 0 || (a.state === 'walk' && a.wrapperGroup.position.distanceTo(a.targetPos) < 1.2)) {
            const roll = Math.random();
            if (roll < 0.42) {
              a.state = 'eat';
              a.stateTimer = 3.5 + Math.random() * 4.0;
            } else if (roll < 0.85) {
              a.state = 'walk';
              a.stateTimer = 5.0 + Math.random() * 4.0;
              pickNewWaypoint(a, a.mode === 'deer_herd' ? 12 : 9);
            } else {
              a.state = 'idle';
              a.stateTimer = 2.5 + Math.random() * 2.5;
            }
          }

          if (a.state === 'walk') {
            currentSpeed = a.mode === 'deer_herd' ? 2.2 : 1.5;
            _moveDir.subVectors(a.targetPos, a.wrapperGroup.position);
            _moveDir.y = 0;
            if (_moveDir.lengthSq() > 0.04) {
              _moveDir.normalize();
              a.wrapperGroup.rotation.y = Math.atan2(-_moveDir.x, -_moveDir.z);
              const nx = a.wrapperGroup.position.x + _moveDir.x * currentSpeed * delta;
              const nz = a.wrapperGroup.position.z + _moveDir.z * currentSpeed * delta;
              const ny = getTerrainHeightAt(nx, nz);
              if (ny > WATER_LEVEL_Y + 0.4) {
                a.wrapperGroup.position.set(nx, ny, nz);
              }
            }
          } else if (a.state === 'run') {
            // Continue bounding away until clear
            currentSpeed = 8.0;
            _wanderTmp.set(-Math.sin(a.wrapperGroup.rotation.y), 0, -Math.cos(a.wrapperGroup.rotation.y));
            const nx = a.wrapperGroup.position.x + _wanderTmp.x * currentSpeed * delta;
            const nz = a.wrapperGroup.position.z + _wanderTmp.z * currentSpeed * delta;
            const ny = getTerrainHeightAt(nx, nz);
            if (ny > WATER_LEVEL_Y + 0.4) {
              a.wrapperGroup.position.set(nx, ny, nz);
            }
          }
        }

        if (!a.modelHandle.isGlbActive) {
          a.gaitPhase += currentSpeed * delta * 2.8;
          const swing = currentSpeed > 0.2 ? Math.sin(a.gaitPhase) * (a.state === 'run' ? 0.72 : 0.42) : 0;
          if (a.proceduralParts.fl) a.proceduralParts.fl.rotation.x = swing;
          if (a.proceduralParts.fr) a.proceduralParts.fr.rotation.x = a.state === 'run' ? swing * 0.9 : -swing;
          if (a.proceduralParts.bl) a.proceduralParts.bl.rotation.x = a.state === 'run' ? -swing * 0.9 : -swing;
          if (a.proceduralParts.br) a.proceduralParts.br.rotation.x = swing;

          a.proceduralParts.bodyGroup.position.y =
            a.state === 'run' ? Math.abs(Math.sin(a.gaitPhase)) * 0.14 : 0;

          if (a.proceduralParts.tailGroup && (a.species === 'komodo' || a.species === 'bekantan')) {
            a.proceduralParts.tailGroup.rotation.y = Math.sin(elapsed * 2.8 + a.phaseOffset) * 0.28;
          }

          if (a.proceduralParts.trunkGroup) {
            a.proceduralParts.trunkGroup.rotation.x = Math.sin(elapsed * 1.8 + a.phaseOffset) * 0.28 + (a.state === 'eat' ? 0.35 : 0);
            a.proceduralParts.trunkGroup.rotation.z = Math.cos(elapsed * 1.2 + a.phaseOffset) * 0.14;
          }
          if (a.proceduralParts.earLeft && a.proceduralParts.earRight) {
            const earFlap = Math.sin(elapsed * 2.6 + a.phaseOffset) * 0.16;
            a.proceduralParts.earLeft.rotation.y = Math.PI * 0.35 + earFlap;
            a.proceduralParts.earRight.rotation.y = -Math.PI * 0.35 - earFlap;
          }
          if (a.species === 'gajah_sumatera' && dist < 36 && a.soundCooldown <= 0) {
            a.soundCooldown = 14 + Math.random() * 9;
            callbacks.onPlayElephantCall?.();
          }

          if (a.proceduralParts.headNeckGroup) {
            const targetHeadPitch =
              a.state === 'eat' ? 0.78 + Math.sin(elapsed * 3.5 + a.phaseOffset) * 0.1 : 0.05;
            a.proceduralParts.headNeckGroup.rotation.x = THREE.MathUtils.lerp(
              a.proceduralParts.headNeckGroup.rotation.x,
              targetHeadPitch,
              Math.min(1, delta * 5.0)
            );
          }
        } else {
          updateGlbWildlifeAnimation(a.modelHandle, a.state, delta);
        }
      }
    },

    getNearestObservable: (playerPos, maxDist) => {
      if (!isSystemActive) return null;
      let best: { id: string; species: WildlifeSpeciesId; displayName: string; distance: number } | null = null;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const d = a.wrapperGroup.position.distanceTo(playerPos);
        const effMax = a.mode === 'canopy_fly' || a.mode === 'branch_swing' ? maxDist + 14 : maxDist;
        if (d < effMax && (!best || d < best.distance)) {
          best = {
            id: a.id,
            species: a.species,
            displayName: a.displayName,
            distance: d
          };
        }
      }
      return best;
    }
  };
}
