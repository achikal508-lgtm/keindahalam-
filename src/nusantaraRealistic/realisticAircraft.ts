import * as THREE from 'three';

export interface AircraftRig {
  root: THREE.Group;
  propLeft: THREE.Group;
  propRight: THREE.Group;
  navBeacon: THREE.Mesh;
}

/**
 * Builds a semi-realistic amphibious Twin-Prop Pesawat Perintis Nusantara
 * so players can fly smoothly across the entire Indonesian archipelago and land
 * on airstrips or coastal lagoons.
 */
export function createNusantaraAircraftMesh(): AircraftRig {
  const root = new THREE.Group();

  const bodyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.34,
    metalness: 0.18
  });
  const redStripeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.14
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.72
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.12,
    metalness: 0.6,
    transparent: true,
    opacity: 0.76
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.52,
    metalness: 0.65
  });

  // Fuselage facing -Z forward
  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.92, 5.2, 8, 16), bodyWhiteMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.scale.set(0.95, 1.0, 1.08);
  fuselage.position.set(0, 1.45, 0.2);
  root.add(fuselage);

  // Nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.5, 14), redStripeMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 1.38, -3.15);
  root.add(nose);

  // Nusantara Merah-Putih side fuselage accent bands
  for (const side of [-1, 1]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 4.4), redStripeMat);
    band.position.set(side * 0.88, 1.42, 0.3);
    root.add(band);

    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 4.2), goldMat);
    goldBand.position.set(side * 0.89, 1.24, 0.3);
    root.add(goldBand);
  }

  // Panoramic cockpit windshield
  const windshield = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10), glassMat);
  windshield.scale.set(1.06, 0.72, 1.55);
  windshield.position.set(0, 1.92, -1.65);
  root.add(windshield);

  // High STOL Main Wing (9.4m wingspan)
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.18, 1.65), bodyWhiteMat);
  mainWing.position.set(0, 2.32, -0.35);
  root.add(mainWing);

  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 1.5), redStripeMat);
    tip.position.set(side * 4.95, 2.34, -0.35);
    root.add(tip);

    // Diagonal wing struts
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.05, 8), darkMetalMat);
    strut.position.set(side * 1.9, 1.62, -0.3);
    strut.rotation.z = side * 0.72;
    root.add(strut);
  }

  // Twin Engine Nacelles & Spinning Propellers
  const makeProp = (xPos: number) => {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.45, 10), darkMetalMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(xPos, 2.22, -1.05);
    root.add(nacelle);

    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 10), goldMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.set(xPos, 2.22, -1.9);
    root.add(spinner);

    const propGroup = new THREE.Group();
    propGroup.position.set(xPos, 2.22, -1.82);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.48, 0.03), darkMetalMat);
      blade.rotation.z = (b * Math.PI) / 3;
      propGroup.add(blade);
    }
    root.add(propGroup);
    return propGroup;
  };

  const propLeft = makeProp(-2.05);
  const propRight = makeProp(2.05);

  // Tail stabilizer & vertical fin
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.95), bodyWhiteMat);
  hTail.position.set(0, 1.72, 3.15);
  root.add(hTail);

  const vFinShape = new THREE.Shape();
  vFinShape.moveTo(0, 0);
  vFinShape.lineTo(1.2, 0);
  vFinShape.lineTo(0.85, 1.55);
  vFinShape.lineTo(0.15, 1.55);
  vFinShape.closePath();
  const vFinGeo = new THREE.ExtrudeGeometry(vFinShape, { depth: 0.12, bevelEnabled: false });
  vFinGeo.rotateY(Math.PI / 2);
  vFinGeo.center();
  const vFin = new THREE.Mesh(vFinGeo, redStripeMat);
  vFin.position.set(0, 2.48, 3.05);
  root.add(vFin);

  const navBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  navBeacon.position.set(0, 3.3, 3.1);
  root.add(navBeacon);

  // Amphibious Twin Pontoons (allows smooth water & airstrip landings!)
  for (const side of [-1, 1]) {
    const pontoon = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 4.0, 6, 10), darkMetalMat);
    pontoon.rotation.x = Math.PI / 2;
    pontoon.position.set(side * 1.12, 0.28, -0.3);
    root.add(pontoon);

    for (const pz of [-1.2, 0.7]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), darkMetalMat);
      leg.position.set(side * 0.96, 0.78, pz);
      leg.rotation.z = -side * 0.25;
      root.add(leg);
    }
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return { root, propLeft, propRight, navBeacon };
}

export function animateAircraftRig(rig: AircraftRig, speedMs: number, delta: number, elapsed: number) {
  const spinRate = 10 + Math.min(48, speedMs * 1.6);
  rig.propLeft.rotation.z += spinRate * delta;
  rig.propRight.rotation.z -= spinRate * delta;
  const mat = rig.navBeacon.material as THREE.MeshBasicMaterial;
  mat.color.setHex(Math.sin(elapsed * 7) > 0.3 ? 0xff4444 : 0x7f1d1d);
}
