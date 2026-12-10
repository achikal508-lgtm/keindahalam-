import * as THREE from 'three';

export interface HorseRigRefs {
  rootGroup: THREE.Group;
  bodyGroup: THREE.Group;
  neckHeadGroup: THREE.Group;
  tailGroup: THREE.Group;
  legs: {
    frontLeft: THREE.Group;
    frontRight: THREE.Group;
    backLeft: THREE.Group;
    backRight: THREE.Group;
  };
  riderMeshGroup: THREE.Group;
}

/**
 * Creates a detailed articulated Nusantara Sandalwood / Sumba Horse ("Kuda Nusantara")
 * complete with woven crimson-gold Tenun saddle blanket, leather saddle, reins,
 * articulated 4-leg gallop pivots, flowing mane/tail, and an optional 3rd-person rider mesh.
 */
export function createMountableHorseMesh(): HorseRigRefs {
  const rootGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  rootGroup.add(bodyGroup);

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x6b3818,
    roughness: 0.56,
    metalness: 0.04
  });
  const muzzleMat = new THREE.MeshStandardMaterial({
    color: 0x2c1b12,
    roughness: 0.72
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0x161210,
    roughness: 0.85
  });
  const saddleLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x3f2312,
    roughness: 0.45,
    metalness: 0.08
  });
  const tenunBlanketMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.82
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.3,
    metalness: 0.78
  });

  // 1. Torso / Barrel (grounded so hooves sit at y = 0)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.05, 8, 16), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.24, 0);
  torso.scale.set(0.94, 1.06, 1.02);
  bodyGroup.add(torso);

  // Muscular Chest & Hindquarters
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), coatMat);
  chest.scale.set(0.92, 1.02, 1.08);
  chest.position.set(0, 1.26, -0.52);
  bodyGroup.add(chest);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.41, 12, 10), coatMat);
  rump.scale.set(0.94, 1.0, 1.12);
  rump.position.set(0, 1.27, 0.54);
  bodyGroup.add(rump);

  // Woven Indonesian Tenun Saddle Blanket & Leather Saddle
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.78), tenunBlanketMat);
  blanket.position.set(0, 1.61, 0.04);
  bodyGroup.add(blanket);

  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.04, 0.14), goldTrimMat);
  goldStripe.position.set(0, 1.63, 0.32);
  bodyGroup.add(goldStripe);

  const saddleSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.56), saddleLeatherMat);
  saddleSeat.position.set(0, 1.67, 0.02);
  bodyGroup.add(saddleSeat);

  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.14, 10), saddleLeatherMat);
  pommel.position.set(0, 1.75, -0.22);
  bodyGroup.add(pommel);

  // 2. Articulated Neck & Head Group (pivots at chest base -> faces forward -Z)
  const neckHeadGroup = new THREE.Group();
  neckHeadGroup.position.set(0, 1.42, -0.58);
  bodyGroup.add(neckHeadGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.27, 0.88, 12), coatMat);
  neck.rotation.x = 0.52;
  neck.position.set(0, 0.34, -0.24);
  neckHeadGroup.add(neck);

  // Flowing Black Mane along neck crest
  for (let m = 0; m < 6; m++) {
    const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.14), maneMat);
    const t = m / 5;
    tuft.position.set(0.03, 0.12 + t * 0.54, -0.02 - t * 0.36);
    tuft.rotation.x = 0.45;
    tuft.rotation.z = -0.18;
    neckHeadGroup.add(tuft);
  }

  // Head & Tapered Snout
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.34), coatMat);
  cranium.position.set(0, 0.72, -0.45);
  cranium.rotation.x = 0.38;
  neckHeadGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.145, 0.42, 10), muzzleMat);
  snout.rotation.x = Math.PI / 2 + 0.48;
  snout.position.set(0, 0.56, -0.68);
  neckHeadGroup.add(snout);

  // Pointed Ears (visible in First-Person Horse Riding!)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), coatMat);
    ear.position.set(side * 0.1, 0.89, -0.38);
    ear.rotation.x = 0.15;
    ear.rotation.z = -side * 0.15;
    neckHeadGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), maneMat);
    eye.position.set(side * 0.125, 0.75, -0.52);
    neckHeadGroup.add(eye);
  }

  // Leather Bridle & Reins reaching back toward saddle
  const bridleRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 14), saddleLeatherMat);
  bridleRing.position.set(0, 0.58, -0.66);
  bridleRing.rotation.x = 0.48;
  neckHeadGroup.add(bridleRing);

  for (const side of [-1, 1]) {
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.82, 6), saddleLeatherMat);
    rein.position.set(side * 0.15, 0.44, -0.25);
    rein.rotation.x = Math.PI / 2 - 0.32;
    neckHeadGroup.add(rein);
  }

  // 3. Articulated Tail Group
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.42, 0.92);
  bodyGroup.add(tailGroup);

  const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.85, 8), maneMat);
  tailBase.position.set(0, -0.38, 0.12);
  tailBase.rotation.x = 0.32;
  tailGroup.add(tailBase);

  // 4. Four Articulated Legs (shoulder/hip pivot -> upper leg -> cannon bone -> hoof)
  const makeLeg = (x: number, z: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.05, z);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.54, 8), coatMat);
    upper.position.y = -0.26;
    pivot.add(upper);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.48, 8), coatMat);
    lower.position.y = -0.74;
    pivot.add(lower);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.11, 8), maneMat);
    hoof.position.y = -0.995;
    pivot.add(hoof);

    bodyGroup.add(pivot);
    return pivot;
  };

  const frontLeft = makeLeg(-0.23, -0.54);
  const frontRight = makeLeg(0.23, -0.54);
  const backLeft = makeLeg(-0.24, 0.56);
  const backRight = makeLeg(0.24, 0.56);

  // 5. Optional 3rd-Person Penjelajah Rider Mesh (toggled visible only in Third-Person view!)
  const riderMeshGroup = new THREE.Group();
  riderMeshGroup.position.set(0, 1.69, 0.04);
  riderMeshGroup.visible = false;

  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb67b54, roughness: 0.62 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });

  const riderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.58, 10), tunicMat);
  riderTorso.position.y = 0.32;
  riderMeshGroup.add(riderTorso);

  const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skinMat);
  riderHead.position.y = 0.74;
  riderMeshGroup.add(riderHead);

  // Traditional Nusantara Udeng / Explorer Hat
  const riderBand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 12), hatMat);
  riderBand.position.y = 0.8;
  riderMeshGroup.add(riderBand);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.44, 5, 8), clothMat);
    leg.position.set(side * 0.27, -0.1, -0.04);
    leg.rotation.z = side * 0.28;
    leg.rotation.x = 0.22;
    riderMeshGroup.add(leg);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.34, 4, 8), skinMat);
    arm.position.set(side * 0.22, 0.36, -0.16);
    arm.rotation.x = 0.85;
    riderMeshGroup.add(arm);
  }
  bodyGroup.add(riderMeshGroup);

  rootGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    rootGroup,
    bodyGroup,
    neckHeadGroup,
    tailGroup,
    legs: { frontLeft, frontRight, backLeft, backRight },
    riderMeshGroup
  };
}

/**
 * Animates the horse legs, head nod, body gallop heave, and tail flow smoothly.
 */
export function animateHorseRig(
  rig: HorseRigRefs,
  speedMetersPerSec: number,
  gaitPhase: number,
  elapsedTime: number
) {
  const normalizedSpeed = Math.min(1.5, speedMetersPerSec / 14);
  if (speedMetersPerSec > 0.4) {
    const swingAmp = 0.48 + normalizedSpeed * 0.34;
    // Realistic diagonal trot -> bound gallop phase offsets
    rig.legs.frontLeft.rotation.x = Math.sin(gaitPhase) * swingAmp;
    rig.legs.frontRight.rotation.x = Math.sin(gaitPhase + 0.65) * swingAmp;
    rig.legs.backRight.rotation.x = Math.sin(gaitPhase + Math.PI) * swingAmp;
    rig.legs.backLeft.rotation.x = Math.sin(gaitPhase + Math.PI + 0.65) * swingAmp;

    rig.bodyGroup.position.y = Math.abs(Math.sin(gaitPhase)) * 0.14 * normalizedSpeed;
    rig.bodyGroup.rotation.x = Math.cos(gaitPhase) * 0.045 * normalizedSpeed;
    rig.neckHeadGroup.rotation.x = 0.08 + Math.sin(gaitPhase - 0.5) * 0.14 * normalizedSpeed;
    rig.tailGroup.rotation.x = 0.48 + Math.sin(gaitPhase * 1.5) * 0.22;
  } else {
    // Gentle idle breathing, ear/head graze nod, and tail swish
    rig.legs.frontLeft.rotation.x *= 0.85;
    rig.legs.frontRight.rotation.x *= 0.85;
    rig.legs.backLeft.rotation.x *= 0.85;
    rig.legs.backRight.rotation.x *= 0.85;
    rig.bodyGroup.position.y = Math.sin(elapsedTime * 2.2) * 0.015;
    rig.bodyGroup.rotation.x = 0;
    rig.neckHeadGroup.rotation.x = Math.sin(elapsedTime * 1.1) * 0.07;
    rig.tailGroup.rotation.x = 0.08;
    rig.tailGroup.rotation.z = Math.sin(elapsedTime * 2.6) * 0.12;
  }
}
