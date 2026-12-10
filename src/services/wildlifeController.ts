import * as THREE from 'three';

export interface WildlifeController {
  interactiveEntities: THREE.Object3D[];
  update: (delta: number, time: number, playerPos: THREE.Vector3) => void;
}

export function createWildlifeSystem(scene: THREE.Scene): WildlifeController {
  const interactiveEntities: THREE.Object3D[] = [];

  // ==========================================
  // 1. GIANT OCEANIC MANTA RAY (Mobula birostris)
  // ==========================================
  const mantaGroup = new THREE.Group();
  mantaGroup.name = 'manta_ray_giant';
  mantaGroup.position.set(90, -11, 80);

  const mantaMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b, // Dark dorsal back
    roughness: 0.6,
    metalness: 0.1
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, // White belly with spots
    roughness: 0.5
  });

  // Manta Disc Body
  const bodyGeo = new THREE.ConeGeometry(2.2, 5.0, 8);
  bodyGeo.rotateX(Math.PI / 2);
  const mantaBody = new THREE.Mesh(bodyGeo, mantaMat);
  mantaGroup.add(mantaBody);

  // Cephalic Lobes (head horns)
  const lobeGeo = new THREE.CylinderGeometry(0.2, 0.35, 1.4, 6);
  const lobeL = new THREE.Mesh(lobeGeo, mantaMat);
  lobeL.position.set(-0.8, 0, 2.6);
  lobeL.rotation.x = Math.PI / 6;
  mantaGroup.add(lobeL);

  const lobeR = new THREE.Mesh(lobeGeo, mantaMat);
  lobeR.position.set(0.8, 0, 2.6);
  lobeR.rotation.x = Math.PI / 6;
  mantaGroup.add(lobeR);

  // Long whip tail
  const tailGeo = new THREE.CylinderGeometry(0.08, 0.15, 6, 6);
  tailGeo.rotateX(Math.PI / 2);
  const mantaTail = new THREE.Mesh(tailGeo, mantaMat);
  mantaTail.position.set(0, 0.1, -5.0);
  mantaGroup.add(mantaTail);

  // Left & Right Wings (articulated for sine flap)
  const wingGeo = new THREE.BufferGeometry();
  // Triangular pectoral wing
  const wingVertices = new Float32Array([
    0, 0, 1.8,
    -4.2, 0, -0.6,
    0, 0, -2.2,
  ]);
  wingGeo.setAttribute('position', new THREE.BufferAttribute(wingVertices, 3));
  wingGeo.computeVertexNormals();

  const leftWing = new THREE.Mesh(wingGeo, mantaMat);
  const rightWing = new THREE.Mesh(wingGeo, mantaMat);
  rightWing.scale.x = -1; // Mirror for right side

  mantaGroup.add(leftWing);
  mantaGroup.add(rightWing);

  mantaGroup.userData = { entityId: 'manta_ray_giant' };
  scene.add(mantaGroup);
  interactiveEntities.push(mantaGroup);

  // ==========================================
  // 2. HAWKSBILL SEA TURTLE (Eretmochelys imbricata)
  // ==========================================
  const turtleGroup = new THREE.Group();
  turtleGroup.name = 'hawksbill_turtle';
  turtleGroup.position.set(38, -3.5, 12);

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xb45309, // Amber brown scutes
    roughness: 0.55
  });
  const turtleSkinMat = new THREE.MeshStandardMaterial({
    color: 0x78716c,
    roughness: 0.7
  });

  // Carapace Shell (oval dome)
  const shellGeo = new THREE.SphereGeometry(1.4, 12, 10);
  shellGeo.scale(1.0, 0.5, 1.4);
  const carapace = new THREE.Mesh(shellGeo, shellMat);
  turtleGroup.add(carapace);

  // Head with beak
  const headGeo = new THREE.ConeGeometry(0.4, 0.9, 6);
  headGeo.rotateX(-Math.PI / 2);
  const turtleHead = new THREE.Mesh(headGeo, turtleSkinMat);
  turtleHead.position.set(0, 0.1, 1.6);
  turtleGroup.add(turtleHead);

  // Front Flippers
  const flipperGeo = new THREE.BoxGeometry(1.6, 0.1, 0.6);
  const frontFlipL = new THREE.Mesh(flipperGeo, turtleSkinMat);
  frontFlipL.position.set(-1.4, -0.1, 0.8);
  turtleGroup.add(frontFlipL);

  const frontFlipR = new THREE.Mesh(flipperGeo, turtleSkinMat);
  frontFlipR.position.set(1.4, -0.1, 0.8);
  turtleGroup.add(frontFlipR);

  turtleGroup.userData = { entityId: 'hawksbill_turtle' };
  scene.add(turtleGroup);
  interactiveEntities.push(turtleGroup);

  // ==========================================
  // 3. BLACKTIP REEF SHARK (Carcharhinus melanopterus)
  // ==========================================
  const sharkGroup = new THREE.Group();
  sharkGroup.name = 'blacktip_shark';
  sharkGroup.position.set(70, -7, 45);

  const sharkMat = new THREE.MeshStandardMaterial({
    color: 0x64748b, // Slate dorsal
    roughness: 0.5
  });
  const blacktipMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a, // Black tip
    roughness: 0.4
  });

  // Torpedo Body
  const sBodyGeo = new THREE.ConeGeometry(0.8, 3.8, 8);
  sBodyGeo.rotateX(Math.PI / 2);
  const sharkBody = new THREE.Mesh(sBodyGeo, sharkMat);
  sharkGroup.add(sharkBody);

  // Dorsal fin with black tip
  const dorsalGeo = new THREE.ConeGeometry(0.35, 1.1, 4);
  const dorsalFin = new THREE.Mesh(dorsalGeo, blacktipMat);
  dorsalFin.position.set(0, 0.9, 0.2);
  dorsalFin.rotation.x = -Math.PI / 8;
  sharkGroup.add(dorsalFin);

  // Tail Fin (Caudal)
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.7), blacktipMat);
  tailFin.position.set(0, 0, -2.2);
  sharkGroup.add(tailFin);

  sharkGroup.userData = { entityId: 'blacktip_shark' };
  scene.add(sharkGroup);
  interactiveEntities.push(sharkGroup);

  // ==========================================
  // 4. REEF FISH SCHOOL (Anthias & Damselfish)
  // ==========================================
  const fishCount = 36;
  const fishGroup = new THREE.Group();
  const fishMatOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }); // Anthias
  const fishMatBlue = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 }); // Damselfish

  const fishList: { mesh: THREE.Mesh; angle: number; radius: number; speed: number; y: number }[] = [];

  for (let i = 0; i < fishCount; i++) {
    const isOrange = i % 2 === 0;
    const fMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.45, 5),
      isOrange ? fishMatOrange : fishMatBlue
    );
    fMesh.rotation.x = Math.PI / 2;

    const radius = 6 + Math.random() * 14;
    const angle = Math.random() * Math.PI * 2;
    const y = -2.5 - Math.random() * 5.0;

    fMesh.position.set(45 + Math.cos(angle) * radius, y, 10 + Math.sin(angle) * radius);
    fishGroup.add(fMesh);

    fishList.push({
      mesh: fMesh,
      angle,
      radius,
      speed: 0.8 + Math.random() * 0.6,
      y
    });
  }
  scene.add(fishGroup);

  // ==========================================
  // 5. COCONUT CRAB (Birgus latro)
  // ==========================================
  const crabGroup = new THREE.Group();
  crabGroup.name = 'coconut_crab';
  crabGroup.position.set(-62, 1.4, 28);

  const crabMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12, // Deep reddish-brown & blueish
    roughness: 0.7
  });

  // Crab Carapace
  const crabBody = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), crabMat);
  crabBody.scale.set(1.1, 0.6, 1.2);
  crabGroup.add(crabBody);

  // Large Pincers
  const pincerGeo = new THREE.BoxGeometry(0.4, 0.3, 0.9);
  const pincerL = new THREE.Mesh(pincerGeo, crabMat);
  pincerL.position.set(-0.7, 0.1, 0.9);
  crabGroup.add(pincerL);

  const pincerR = new THREE.Mesh(pincerGeo, crabMat);
  pincerR.position.set(0.7, 0.1, 0.9);
  crabGroup.add(pincerR);

  crabGroup.userData = { entityId: 'coconut_crab' };
  scene.add(crabGroup);
  interactiveEntities.push(crabGroup);

  // ==========================================
  // 6. RED BIRD OF PARADISE (Paradisaea rubra)
  // ==========================================
  const birdGroup = new THREE.Group();
  birdGroup.name = 'cendrawasih_bird';
  birdGroup.position.set(-85, 18, -40);

  const birdBodyMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
  const redPlumeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });

  // Body
  const birdBody = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 6), birdBodyMat);
  birdBody.rotation.x = Math.PI / 3;
  birdGroup.add(birdBody);

  // Crimson Tail Plumes
  const tailPlume = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 2.4, 4), redPlumeMat);
  tailPlume.position.set(0, -0.6, -1.0);
  tailPlume.rotation.x = -Math.PI / 4;
  birdGroup.add(tailPlume);

  birdGroup.userData = { entityId: 'cendrawasih_bird' };
  scene.add(birdGroup);
  interactiveEntities.push(birdGroup);

  // ==========================================
  // ANIMATION LOOP & ARTIFICIAL LIFE BEHAVIOR
  // ==========================================
  let mantaAngle = 0;
  let sharkAngle = 0;
  let turtleAngle = 0;

  const update = (delta: number, time: number, playerPos: THREE.Vector3) => {
    // 1. Manta Ray Patrol & Gentle Avoidance
    mantaAngle += 0.28 * delta;
    const mantaCenterX = 90;
    const mantaCenterZ = 85;
    const mantaRadius = 22;

    let targetX = mantaCenterX + Math.cos(mantaAngle) * mantaRadius;
    let targetZ = mantaCenterZ + Math.sin(mantaAngle) * mantaRadius;
    let targetY = -11 + Math.sin(time * 0.8) * 1.5;

    // Check distance to player
    const distToPlayer = mantaGroup.position.distanceTo(playerPos);
    if (distToPlayer < 6.0) {
      // Steer gently away from player
      const avoidDir = new THREE.Vector3().subVectors(mantaGroup.position, playerPos).normalize();
      targetX += avoidDir.x * 3.5;
      targetZ += avoidDir.z * 3.5;
    }

    mantaGroup.position.x += (targetX - mantaGroup.position.x) * 0.05;
    mantaGroup.position.z += (targetZ - mantaGroup.position.z) * 0.05;
    mantaGroup.position.y += (targetY - mantaGroup.position.y) * 0.05;

    // Look in direction of travel
    mantaGroup.rotation.y = -mantaAngle + Math.PI / 2;

    // Pectoral wing flap wave
    const wingFlap = Math.sin(time * 2.2) * 0.35;
    leftWing.rotation.z = wingFlap;
    rightWing.rotation.z = -wingFlap;

    // 2. Sea Turtle Swimming & Grazing
    turtleAngle += 0.22 * delta;
    const tX = 38 + Math.cos(turtleAngle) * 9;
    const tZ = 12 + Math.sin(turtleAngle) * 9;
    turtleGroup.position.x = tX;
    turtleGroup.position.z = tZ;
    turtleGroup.position.y = -3.5 + Math.sin(time * 0.5) * 0.8;
    turtleGroup.rotation.y = -turtleAngle + Math.PI / 2;

    // Flipper stroke
    const flipStroke = Math.sin(time * 1.8) * 0.45;
    frontFlipL.rotation.y = flipStroke;
    frontFlipR.rotation.y = -flipStroke;

    // 3. Shark Patrol
    sharkAngle += 0.4 * delta;
    sharkGroup.position.x = 70 + Math.cos(sharkAngle) * 16;
    sharkGroup.position.z = 45 + Math.sin(sharkAngle) * 16;
    sharkGroup.rotation.y = -sharkAngle + Math.PI / 2;
    // Tail wag
    tailFin.rotation.y = Math.sin(time * 5.0) * 0.35;

    // 4. Fish School Swarm
    fishList.forEach((fish) => {
      fish.angle += fish.speed * 0.3 * delta;
      fish.mesh.position.x = 45 + Math.cos(fish.angle) * fish.radius;
      fish.mesh.position.z = 10 + Math.sin(fish.angle) * fish.radius;
      fish.mesh.position.y = fish.y + Math.sin(time * 2.0 + fish.angle) * 0.4;
      fish.mesh.rotation.y = -fish.angle + Math.PI / 2;
    });

    // 5. Coconut Crab crawl
    crabGroup.position.x = -62 + Math.sin(time * 0.4) * 1.5;
    const crabPincerUp = Math.sin(time * 1.2) * 0.2;
    pincerL.rotation.x = crabPincerUp;
    pincerR.rotation.x = crabPincerUp;

    // 6. Cendrawasih Bird Head & Tail Sway
    birdGroup.rotation.y = Math.sin(time * 0.6) * 0.4;
    tailPlume.rotation.z = Math.sin(time * 1.5) * 0.15;
  };

  return {
    interactiveEntities,
    update
  };
}
