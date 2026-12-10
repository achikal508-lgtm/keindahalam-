import * as THREE from 'three';

export interface FirstPersonRigRefs {
  rootGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  krisLight: THREE.PointLight;
  krisAuraMesh: THREE.Mesh;
  basketFruitCountMeshes: THREE.Object3D[];
  setKerisUnlocked: (unlocked: boolean) => void;
}

/**
 * Builds the immersive First-Person POV hands rig attached to the camera:
 * - Left hand holding an intricately detailed, glowing mystical Javanese Kris dagger (blue-white arcane glow)
 * - Right hand holding a woven rattan basket overflowing with exotic Indonesian tropical fruits
 *   (Salak, Manggis, Rambutan, Mangga).
 */
export function createFirstPersonHandsRig(textures: {
  rattanMap: THREE.Texture;
  rattanBump: THREE.Texture;
  krisPamorMap: THREE.Texture;
}): FirstPersonRigRefs {
  const rootGroup = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xb67b54,
    roughness: 0.62,
    metalness: 0.03
  });
  const wristbandMat = new THREE.MeshStandardMaterial({
    color: 0x4b321d,
    roughness: 0.8
  });

  // ===========================================================================
  // LEFT HAND: MYSTICAL JAVANESE KERIS DAGGER (EMITTING BLUE-WHITE ARCANE LIGHT)
  // ===========================================================================
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-0.27, -0.24, -0.46);
  leftArmGroup.rotation.set(0.18, 0.22, -0.14);

  // Forearm
  const leftForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.036, 0.24, 6, 12),
    skinMat
  );
  leftForearm.rotation.set(Math.PI / 2.25, 0, -0.18);
  leftForearm.position.set(-0.05, -0.09, 0.14);
  leftArmGroup.add(leftForearm);

  // Traditional woven cord wristband
  const wristband = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.006, 8, 18),
    wristbandMat
  );
  wristband.rotation.x = Math.PI / 2.2;
  wristband.position.set(-0.02, -0.04, 0.05);
  leftArmGroup.add(wristband);

  // Sculpted palm & gripping fingers
  const leftPalm = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.054, 0.072),
    skinMat
  );
  leftPalm.position.set(0, -0.01, 0);
  leftArmGroup.add(leftPalm);

  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0085, 0.034, 4, 8),
      skinMat
    );
    finger.rotation.z = Math.PI / 2.1;
    finger.position.set(0.024, 0.015 - f * 0.013, -0.024);
    leftArmGroup.add(finger);
  }
  const leftThumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.01, 0.032, 4, 8),
    skinMat
  );
  leftThumb.rotation.set(0.5, 0, -0.4);
  leftThumb.position.set(-0.02, 0.024, -0.015);
  leftArmGroup.add(leftThumb);

  // Keris Group anchored in hand
  const krisGroup = new THREE.Group();
  krisGroup.position.set(0.012, 0.01, -0.015);
  krisGroup.rotation.set(-0.22, -0.1, 0.08);

  // Carved Javanese wooden Ukiran hilt
  const hiltMat = new THREE.MeshStandardMaterial({
    color: 0x3b2313,
    roughness: 0.42,
    metalness: 0.08
  });
  const krisHilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.019, 0.095, 12),
    hiltMat
  );
  krisHilt.position.set(0, -0.02, 0);
  krisGroup.add(krisHilt);

  // Golden Mendak collar ring
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b942,
    roughness: 0.22,
    metalness: 0.9
  });
  const mendak = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.017, 0.016, 14),
    goldMat
  );
  mendak.position.set(0, 0.032, 0);
  krisGroup.add(mendak);

  // Ganja crossguard (distinct asymmetric Javanese Kris base)
  const ganjaShape = new THREE.Shape();
  ganjaShape.moveTo(-0.045, 0);
  ganjaShape.quadraticCurveTo(-0.02, 0.018, 0.052, 0.008);
  ganjaShape.lineTo(0.062, -0.004);
  ganjaShape.quadraticCurveTo(0, -0.012, -0.045, 0);
  const ganjaGeo = new THREE.ExtrudeGeometry(ganjaShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 2
  });
  ganjaGeo.center();
  const pamorMat = new THREE.MeshStandardMaterial({
    map: textures.krisPamorMap,
    color: 0xdbeafe,
    roughness: 0.2,
    metalness: 0.88,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.65
  });
  const ganjaMesh = new THREE.Mesh(ganjaGeo, pamorMat);
  ganjaMesh.position.set(0.004, 0.048, 0);
  krisGroup.add(ganjaMesh);

  // 7-Luk wavy Kris blade via ExtrudeGeometry
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.022, 0);
  const bladeLen = 0.36;
  const steps = 26;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = t * bladeLen;
    const wave = Math.sin(t * Math.PI * 6.5) * 0.016 * (1 - t * 0.45);
    const halfW = 0.021 * (1 - Math.pow(t, 0.85));
    bladeShape.lineTo(wave - halfW, y);
  }
  bladeShape.lineTo(0, bladeLen + 0.018);
  for (let i = steps; i >= 1; i--) {
    const t = i / steps;
    const y = t * bladeLen;
    const wave = Math.sin(t * Math.PI * 6.5) * 0.016 * (1 - t * 0.45);
    const halfW = 0.021 * (1 - Math.pow(t, 0.85));
    bladeShape.lineTo(wave + halfW, y);
  }
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2
  });
  bladeGeo.translate(0, 0, -0.0025);
  const bladeMesh = new THREE.Mesh(bladeGeo, pamorMat);
  bladeMesh.position.set(0, 0.052, 0);
  krisGroup.add(bladeMesh);

  // Mystical blue-white arcane energy halo around blade
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const krisAuraMesh = new THREE.Mesh(bladeGeo.clone(), auraMat);
  krisAuraMesh.scale.set(1.42, 1.04, 2.2);
  krisAuraMesh.position.set(0, 0.05, 0);
  krisGroup.add(krisAuraMesh);

  const krisLight = new THREE.PointLight(0x93c5fd, 1.25, 4.5);
  krisLight.position.set(0, 0.25, -0.05);
  krisGroup.add(krisLight);

  const setKerisUnlocked = (_unlocked: boolean) => {
    bladeMesh.visible = true;
    ganjaMesh.visible = true;
    krisAuraMesh.visible = true;
    krisLight.visible = true;
  };
  setKerisUnlocked(true);

  leftArmGroup.add(krisGroup);
  rootGroup.add(leftArmGroup);

  // ===========================================================================
  // RIGHT HAND: WOVEN RATTAN BASKET FILLED WITH EXOTIC TROPICAL FRUITS
  // ===========================================================================
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.28, -0.27, -0.48);
  rightArmGroup.rotation.set(0.12, -0.18, 0.06);

  // Right Forearm reaching to grip the basket handle
  const rightForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.036, 0.22, 6, 12),
    skinMat
  );
  rightForearm.rotation.set(Math.PI / 2.2, 0.1, 0.22);
  rightForearm.position.set(0.06, -0.04, 0.14);
  rightArmGroup.add(rightForearm);

  const rightHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.064, 0.046, 0.066),
    skinMat
  );
  rightHand.position.set(-0.01, 0.065, -0.02);
  rightArmGroup.add(rightHand);

  // Woven Rattan Basket Group suspended naturally below hand
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-0.02, -0.08, -0.04);

  const rattanMat = new THREE.MeshStandardMaterial({
    map: textures.rattanMap,
    bumpMap: textures.rattanBump,
    bumpScale: 0.032,
    roughness: 0.85,
    metalness: 0.03,
    side: THREE.DoubleSide
  });

  // Basket Lathe profile (open conical woven basket)
  const basketPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.115, 0.06),
    new THREE.Vector2(0.135, 0.125),
    new THREE.Vector2(0.142, 0.135)
  ];
  const basketMesh = new THREE.Mesh(new THREE.LatheGeometry(basketPts, 20), rattanMat);
  basketGroup.add(basketMesh);

  // Reinforced braided rattan rim & arch handle
  const rimMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.138, 0.011, 8, 24),
    rattanMat
  );
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 0.132;
  basketGroup.add(rimMesh);

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.134, 0.13, 0),
    new THREE.Vector3(-0.09, 0.23, 0),
    new THREE.Vector3(0.0, 0.255, 0),
    new THREE.Vector3(0.09, 0.23, 0),
    new THREE.Vector3(0.134, 0.13, 0)
  ]);
  const handleMesh = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 20, 0.011, 8, false),
    rattanMat
  );
  basketGroup.add(handleMesh);

  // Exotic Tropical Fruits inside the basket
  const basketFruitCountMeshes: THREE.Object3D[] = [];

  // 1. Manggis (Purple mangosteen + green calyx leaves)
  const manggisMat = new THREE.MeshStandardMaterial({ color: 0x4a1d44, roughness: 0.36, metalness: 0.04 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x366d20, roughness: 0.56 });
  const makeManggis = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), manggisMat));
    const calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.008, 0.01, 5), leafMat);
    calyx.position.y = 0.034;
    g.add(calyx);
    g.position.set(x, y, z);
    basketGroup.add(g);
    basketFruitCountMeshes.push(g);
  };
  makeManggis(-0.035, 0.125, 0.025);
  makeManggis(0.022, 0.12, -0.03);

  // 2. Salak (Reddish-brown scaly snake fruit teardrop)
  const salakMat = new THREE.MeshStandardMaterial({ color: 0x6b2c1a, roughness: 0.48, metalness: 0.05 });
  const makeSalak = (x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.068, 12), salakMat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(0.35, 0, -0.25);
    basketGroup.add(mesh);
    basketFruitCountMeshes.push(mesh);
  };
  makeSalak(-0.068, 0.135, -0.025);
  makeSalak(-0.018, 0.142, 0.055);

  // 3. Mangga Harumanis (Warm golden-amber oval mango)
  const mangoMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.34, metalness: 0.03 });
  const mango = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), mangoMat);
  mango.scale.set(1.22, 0.92, 0.95);
  mango.position.set(0.058, 0.132, 0.015);
  mango.rotation.z = -0.35;
  basketGroup.add(mango);
  basketFruitCountMeshes.push(mango);

  // 4. Rambutan (Bright crimson spherical fruit with short hair spikes)
  const rambutanMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.46 });
  const makeRambutan = (x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), rambutanMat));
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.016, 4), leafMat);
      sp.position.set(Math.cos(s) * 0.026, Math.sin(s * 1.7) * 0.02, Math.sin(s) * 0.026);
      sp.rotation.set(s, s * 0.5, 0);
      g.add(sp);
    }
    g.position.set(x, y, z);
    basketGroup.add(g);
    basketFruitCountMeshes.push(g);
  };
  makeRambutan(0.032, 0.138, 0.062);
  makeRambutan(0.075, 0.128, -0.038);

  rightArmGroup.add(basketGroup);
  rootGroup.add(rightArmGroup);

  // Self-shadowing & grounding on Hero Assets (First-Person Arms, Keris, Woven Basket & Fruits)
  rootGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== krisAuraMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    rootGroup,
    leftArmGroup,
    rightArmGroup,
    krisLight,
    krisAuraMesh,
    basketFruitCountMeshes,
    setKerisUnlocked
  };
}
