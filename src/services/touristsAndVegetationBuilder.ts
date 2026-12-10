import * as THREE from 'three';

export interface FloraAndTouristsSystem {
  interactiveEntities: THREE.Object3D[];
  update: (time: number) => void;
}

/**
 * Builds realistic Raja Ampat tropical trees (coconut palms, mangroves, karst hardwoods)
 * and animated tourist & local guide characters.
 */
export function buildRealisticVegetationAndTourists(
  scene: THREE.Scene,
  getTerrainHeight: (x: number, z: number) => number
): FloraAndTouristsSystem {
  const interactiveEntities: THREE.Object3D[] = [];
  const palmFrondsToAnimate: { frond: THREE.Group; baseAngle: number; phaseOffset: number }[] = [];
  const characterAnimators: ((time: number) => void)[] = [];

  // ========================================================
  // 1. REALISTIC COCONUT PALM TREES (Cocos nucifera)
  // ========================================================
  const trunkBarkMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    roughness: 0.85,
    metalness: 0.05,
    flatShading: false
  });
  const leafMatVibrant = new THREE.MeshStandardMaterial({
    color: 0x16a34a, // Vibrant tropical green
    roughness: 0.5,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const leafMatMature = new THREE.MeshStandardMaterial({
    color: 0x15803d, // Deep mature green
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const leafMatDry = new THREE.MeshStandardMaterial({
    color: 0xb45309, // Dried golden fronds at base
    roughness: 0.8,
    side: THREE.DoubleSide
  });
  const coconutMat = new THREE.MeshStandardMaterial({
    color: 0x78350f, // Amber-brown coconut husk
    roughness: 0.75
  });

  const createRealisticPalm = (px: number, pz: number, scale: number = 1, leanAngle: number = 0.15) => {
    const palm = new THREE.Group();
    const py = getTerrainHeight(px, pz);
    palm.position.set(px, py, pz);
    palm.scale.set(scale, scale, scale);

    // A. Flared Base Bulb
    const bulbGeo = new THREE.CylinderGeometry(0.75, 1.1, 1.5, 16);
    const bulb = new THREE.Mesh(bulbGeo, trunkBarkMat);
    bulb.position.y = 0.75;
    palm.add(bulb);

    // B. Segmented Curved Trunk (4 segments arching naturally toward light/ocean)
    const trunkSegments = 5;
    const segHeight = 2.4;
    let currentY = 1.4;
    let currentX = 0;
    const trunkCurveDir = Math.atan2(-pz, -px); // Leans gently towards lagoon center

    for (let i = 0; i < trunkSegments; i++) {
      const topR = 0.55 - i * 0.04;
      const botR = 0.65 - i * 0.04;
      const segGeo = new THREE.CylinderGeometry(topR, botR, segHeight, 14);
      const segMesh = new THREE.Mesh(segGeo, trunkBarkMat);

      // Curve offset
      const leanX = Math.cos(trunkCurveDir) * leanAngle * (i + 1);
      const leanZ = Math.sin(trunkCurveDir) * leanAngle * (i + 1);

      segMesh.position.set(currentX + leanX * 0.5, currentY + segHeight * 0.5, leanZ * 0.5);
      segMesh.rotation.z = Math.cos(trunkCurveDir) * -leanAngle;
      segMesh.rotation.x = Math.sin(trunkCurveDir) * leanAngle;
      palm.add(segMesh);

      currentX += leanX;
      currentY += segHeight * 0.95;
    }

    const crownY = currentY + 0.3;
    const crownX = currentX;

    // C. Coconut Fruit Cluster (5 coconuts nestled under fronds)
    const coconutGeo = new THREE.SphereGeometry(0.35, 12, 12);
    for (let c = 0; c < 5; c++) {
      const cAngle = (c / 5) * Math.PI * 2;
      const cMesh = new THREE.Mesh(coconutGeo, coconutMat);
      cMesh.position.set(
        crownX + Math.cos(cAngle) * 0.65,
        crownY - 0.35,
        Math.sin(cAngle) * 0.65
      );
      palm.add(cMesh);
    }

    // D. 16 Layered Arched Palm Fronds with Leaflets
    const frondCount = 16;
    for (let f = 0; f < frondCount; f++) {
      const frondGroup = new THREE.Group();
      const angle = (f / frondCount) * Math.PI * 2;
      const tier = f % 3; // 0 = top young, 1 = middle mature, 2 = lower drooping

      // Central Arched Stem (Rachis)
      const stemLength = 6.2 + (f % 4) * 0.4;
      const stemGeo = new THREE.CylinderGeometry(0.04, 0.12, stemLength, 6);
      stemGeo.rotateX(Math.PI / 2);
      stemGeo.translate(0, 0, stemLength * 0.5);

      const stemMat = tier === 0 ? leafMatVibrant : tier === 1 ? leafMatMature : leafMatDry;
      const stemMesh = new THREE.Mesh(stemGeo, stemMat);
      frondGroup.add(stemMesh);

      // Pinnate Leaflets (Feathered blades along stem)
      const leafletCount = 8;
      for (let l = 1; l <= leafletCount; l++) {
        const t = l / leafletCount;
        const leafWidth = 0.8 * Math.sin(t * Math.PI); // Widest in middle
        const leafLen = 1.4 * Math.sin(t * Math.PI);

        // Left leaflet
        const leftLeafGeo = new THREE.PlaneGeometry(leafLen, leafWidth);
        const leftLeaf = new THREE.Mesh(leftLeafGeo, stemMat);
        leftLeaf.position.set(-leafLen * 0.5, 0, t * stemLength);
        leftLeaf.rotation.x = 0.25;
        leftLeaf.rotation.z = -0.3;
        frondGroup.add(leftLeaf);

        // Right leaflet
        const rightLeafGeo = new THREE.PlaneGeometry(leafLen, leafWidth);
        const rightLeaf = new THREE.Mesh(rightLeafGeo, stemMat);
        rightLeaf.position.set(leafLen * 0.5, 0, t * stemLength);
        rightLeaf.rotation.x = 0.25;
        rightLeaf.rotation.z = 0.3;
        frondGroup.add(rightLeaf);
      }

      // Position at crown
      frondGroup.position.set(crownX, crownY, 0);
      frondGroup.rotation.y = angle;

      // Pitch angle based on tier (top upright, lower drooping)
      const droopPitch = tier === 0 ? 0.45 : tier === 1 ? 0.75 : 1.15;
      frondGroup.rotation.x = droopPitch;

      palm.add(frondGroup);

      // Register for wind sway animation
      palmFrondsToAnimate.push({
        frond: frondGroup,
        baseAngle: droopPitch,
        phaseOffset: f * 0.4 + px * 0.1
      });
    }

    return palm;
  };

  // Plant realistic coconut palms along the white sand beach & village borders
  const palmCoordinates = [
    [-42, 42, 1.15, 0.18],
    [-58, 38, 1.05, 0.14],
    [-72, 48, 1.25, 0.20],
    [-32, 58, 0.95, 0.12],
    [-65, 68, 1.10, 0.15],
    [-22, 62, 1.20, 0.16],
    [-82, 28, 1.05, 0.22],
    [-48, 82, 1.15, 0.12],
    [-78, 72, 1.00, 0.17]
  ];

  palmCoordinates.forEach(([px, pz, sc, lean]) => {
    scene.add(createRealisticPalm(px, pz, sc, lean));
  });

  // ========================================================
  // 2. COASTAL MANGROVE TREES (Rhizophora apiculata)
  // ========================================================
  const mangroveWoodMat = new THREE.MeshStandardMaterial({
    color: 0x452817,
    roughness: 0.85
  });
  const mangroveFoliageMat = new THREE.MeshStandardMaterial({
    color: 0x065f46, // Dark glossy coastal mangrove leaves
    roughness: 0.6
  });

  const createMangroveTree = (px: number, pz: number, scale: number = 1) => {
    const mangrove = new THREE.Group();
    const py = getTerrainHeight(px, pz);
    mangrove.position.set(px, py, pz);
    mangrove.scale.set(scale, scale, scale);

    // Arching Stilt Roots (Akar Tunjang) dipping into tidal shallows
    for (let r = 0; r < 7; r++) {
      const rAngle = (r / 7) * Math.PI * 2;
      const rootArchGeo = new THREE.TorusGeometry(1.6, 0.18, 6, 12, Math.PI * 0.65);
      const rootArch = new THREE.Mesh(rootArchGeo, mangroveWoodMat);
      rootArch.rotation.y = rAngle;
      rootArch.rotation.z = Math.PI * 0.45;
      rootArch.position.set(Math.cos(rAngle) * 0.8, 0.6, Math.sin(rAngle) * 0.8);
      mangrove.add(rootArch);
    }

    // Gnarled Main Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 3.2, 8), mangroveWoodMat);
    trunk.position.y = 2.4;
    mangrove.add(trunk);

    // Tiered Dome Canopies of Mangrove Leaves
    const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), mangroveFoliageMat);
    canopy1.position.y = 4.2;
    canopy1.scale.set(1.4, 0.8, 1.4);
    mangrove.add(canopy1);

    const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 1), mangroveFoliageMat);
    canopy2.position.set(0.6, 5.2, -0.4);
    mangrove.add(canopy2);

    return mangrove;
  };

  // Plant mangroves where beach sand meets tidal water & cave entrance
  const mangroveCoords = [
    [-18, 26, 1.1],
    [-28, 24, 0.95],
    [-70, 22, 1.2],
    [-102, 78, 1.3],
    [-118, 82, 1.15]
  ];
  mangroveCoords.forEach(([mx, mz, ms]) => {
    scene.add(createMangroveTree(mx, mz, ms));
  });

  // ========================================================
  // 3. TROPICAL KARST RAINFOREST HARDWOOD TREES
  // ========================================================
  const jungleWoodMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 });
  const jungleLeafMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.7 });
  const orchidMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, roughness: 0.4 }); // Wild purple orchids

  const createKarstJungleTree = (px: number, pz: number, scale: number = 1) => {
    const tree = new THREE.Group();
    const py = getTerrainHeight(px, pz);
    tree.position.set(px, py, pz);
    tree.scale.set(scale, scale, scale);

    // Tall Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 9, 8), jungleWoodMat);
    trunk.position.y = 4.5;
    tree.add(trunk);

    // Thick Epiphytic Orchid Cluster attached to trunk
    const orchid = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 6), orchidMat);
    orchid.position.set(0.6, 5.0, 0.2);
    tree.add(orchid);

    // Multi-Layered Jungle Canopy
    for (let c = 0; c < 4; c++) {
      const cGeo = new THREE.DodecahedronGeometry(2.6 + c * 0.4, 1);
      const cMesh = new THREE.Mesh(cGeo, jungleLeafMat);
      cMesh.position.set(
        Math.sin(c * 1.8) * 1.2,
        8.2 + c * 1.5,
        Math.cos(c * 1.8) * 1.2
      );
      cMesh.scale.set(1.2, 0.7, 1.2);
      tree.add(cMesh);
    }

    return tree;
  };

  const jungleCoords = [
    [-68, -12, 1.2],
    [-84, -20, 1.3],
    [-105, -35, 1.1],
    [-115, -60, 1.4],
    [-88, -75, 1.2]
  ];
  jungleCoords.forEach(([jx, jz, js]) => {
    scene.add(createKarstJungleTree(jx, jz, js));
  });

  // ========================================================
  // 4. ANIMATED 3D TOURISTS & LOCAL RESIDENTS / GUIDES
  // ========================================================

  const skinToneMat = new THREE.MeshStandardMaterial({ color: 0x935f42, roughness: 0.6 }); // Warm coastal Papuan skin
  const skinToneFairMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.6 }); // Fair tourist skin

  /**
   * Generates a high-resolution procedural Roblox face decal with expressive anime/cartoon expressions
   */
  const createRobloxFaceTexture = (
    expression: 'captain' | 'photographer' | 'snorkel' | 'hiker',
    skinHex: number = 0x935f42
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Fill base skin color
    ctx.fillStyle = `#${skinHex.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, 256, 256);

    ctx.save();

    if (expression === 'captain') {
      // 1. Kapten Markus: Cheerful, friendly smiling Roblox classic face
      // Eyebrows
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(80, 85, 26, Math.PI * 1.1, Math.PI * 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(176, 85, 26, Math.PI * 1.2, Math.PI * 1.9);
      ctx.stroke();

      // Big Round Shiny Roblox Eyes
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(82, 115, 18, 26, 0, 0, Math.PI * 2);
      ctx.ellipse(174, 115, 18, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      // White sparkle reflections
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(88, 105, 7, 0, Math.PI * 2);
      ctx.arc(180, 105, 7, 0, Math.PI * 2);
      ctx.fill();

      // Warm Cheerful Smile
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 160, 48, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();

      // Rosy cheeks
      ctx.fillStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.beginPath();
      ctx.arc(55, 140, 16, 0, Math.PI * 2);
      ctx.arc(201, 140, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'photographer') {
      // 2. Maya: Cute winking expressive photographer face (^_~)
      // Winking left eye
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(60, 115);
      ctx.lineTo(82, 98);
      ctx.lineTo(104, 115);
      ctx.stroke();

      // Right round sparkling eye with eyelashes
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(174, 110, 20, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyelashes
      ctx.beginPath();
      ctx.moveTo(194, 95);
      ctx.lineTo(210, 85);
      ctx.moveTo(180, 90);
      ctx.lineTo(192, 75);
      ctx.stroke();

      // Sparkle glints
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(180, 100, 8, 0, Math.PI * 2);
      ctx.arc(168, 122, 4, 0, Math.PI * 2);
      ctx.fill();

      // Sweet happy open smile with tongue
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(128, 155, 34, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(128, 175, 18, Math.PI, Math.PI * 2);
      ctx.fill();

      // Pink blush marks
      ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
      ctx.beginPath();
      ctx.ellipse(55, 138, 18, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(200, 138, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'snorkel') {
      // 3. Sarah & Alex: Ultra excited joyful smiling face :D
      // Raised happy eyebrows
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(78, 85, 20, Math.PI * 1.15, Math.PI * 1.85);
      ctx.arc(178, 85, 20, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Happy curved anime eyes
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(80, 118, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.arc(176, 118, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Wide ecstatic laughing mouth :D
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(128, 150, 46, 0, Math.PI);
      ctx.fill();

      // White teeth bar
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(96, 150, 64, 14);

      // Pink tongue
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(128, 182, 22, 0, Math.PI);
      ctx.fill();

      // Rosy blush
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.beginPath();
      ctx.arc(50, 145, 18, 0, Math.PI * 2);
      ctx.arc(206, 145, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'hiker') {
      // 4. David & Rina: Amazed starry-eyed wonder face (*O*) gazing at Pianemo
      // Starry eyes
      const drawStar = (cx: number, cy: number, spikes: number, outerR: number, innerR: number) => {
        let rot = (Math.PI / 2) * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.beginPath();
        ctx.moveTo(cx, cy - outerR);
        for (let i = 0; i < spikes; i++) {
          x = cx + Math.cos(rot) * outerR;
          y = cy + Math.sin(rot) * outerR;
          ctx.lineTo(x, y);
          rot += step;

          x = cx + Math.cos(rot) * innerR;
          y = cy + Math.sin(rot) * innerR;
          ctx.lineTo(x, y);
          rot += step;
        }
        ctx.lineTo(cx, cy - outerR);
        ctx.closePath();
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
      };

      drawStar(82, 115, 5, 26, 12);
      drawStar(174, 115, 5, 26, 12);

      // Little pupil centers
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(82, 115, 7, 0, Math.PI * 2);
      ctx.arc(174, 115, 7, 0, Math.PI * 2);
      ctx.fill();

      // Amazed round "O" mouth of wonder!
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(128, 168, 18, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Peach blush
      ctx.fillStyle = 'rgba(251, 146, 60, 0.5)';
      ctx.beginPath();
      ctx.arc(48, 140, 16, 0, Math.PI * 2);
      ctx.arc(208, 140, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  /**
   * Helper to build an authentic Roblox R6 Blocky Avatar Model
   */
  const createRobloxCharacter = (config: {
    skinHex: number;
    expression: 'captain' | 'photographer' | 'snorkel' | 'hiker';
    shirtColor: number;
    pantsColor: number;
    hatType?: 'captain' | 'sunhat' | 'cap' | 'none';
    accessory?: 'camera' | 'binoculars' | 'snorkel_fins' | 'wave_hand';
  }) => {
    const charGroup = new THREE.Group();

    const skinPlainMat = new THREE.MeshStandardMaterial({
      color: config.skinHex,
      roughness: 0.65
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: config.shirtColor,
      roughness: 0.7
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: config.pantsColor,
      roughness: 0.8
    });

    // 1. Roblox Blocky Head with Expressive Face Canvas Texture
    const faceTex = createRobloxFaceTexture(config.expression, config.skinHex);
    const headFrontMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.65
    });

    // Box has 6 face materials: [right, left, top, bottom, front, back]
    const headMaterials = [
      skinPlainMat, // Right
      skinPlainMat, // Left
      skinPlainMat, // Top
      skinPlainMat, // Bottom
      headFrontMat, // Front (Expressive Face!)
      skinPlainMat  // Back
    ];

    const headGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
    const head = new THREE.Mesh(headGeo, headMaterials);
    head.position.y = 1.95;
    charGroup.add(head);

    // 2. Roblox Hats & Accessories
    if (config.hatType === 'captain') {
      const capGroup = new THREE.Group();
      // Cap crown
      const capCrown = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.28, 0.78),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
      );
      capCrown.position.y = 2.42;
      capGroup.add(capCrown);

      // Gold badge emblem
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.14, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8 })
      );
      badge.position.set(0, 2.42, 0.41);
      capGroup.add(badge);

      // Visor visor bill
      const bill = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.06, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.3 })
      );
      bill.position.set(0, 2.28, 0.52);
      capGroup.add(bill);
      charGroup.add(capGroup);
    } else if (config.hatType === 'sunhat') {
      // Wide blocky Roblox straw hat
      const sunhat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.55, 0.22, 12),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.85 })
      );
      sunhat.position.y = 2.42;
      charGroup.add(sunhat);
    } else if (config.hatType === 'cap') {
      // Roblox blocky baseball cap
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.24, 0.76),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
      );
      cap.position.y = 2.4;
      // Cap visor
      const capVisor = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.05, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xb45309 })
      );
      capVisor.position.set(0, 2.3, 0.5);
      cap.add(capVisor);
      charGroup.add(cap);
    }

    // 3. Iconic Roblox Blocky Torso (2 x 2 x 1 ratio)
    const torsoGeo = new THREE.BoxGeometry(1.2, 1.25, 0.62);
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 1.15;
    charGroup.add(torso);

    // 4. Iconic Roblox Blocky Arms (1 x 2 x 1 ratio)
    const armGeo = new THREE.BoxGeometry(0.55, 1.2, 0.55);
    const armL = new THREE.Mesh(armGeo, shirtMat);
    const armR = new THREE.Mesh(armGeo, shirtMat);
    armL.position.set(-0.9, 1.15, 0);
    armR.position.set(0.9, 1.15, 0);
    charGroup.add(armL);
    charGroup.add(armR);

    // 5. Iconic Roblox Blocky Legs (1 x 2 x 1 ratio)
    const legGeo = new THREE.BoxGeometry(0.56, 1.15, 0.56);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    const legR = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(-0.3, 0.38, 0);
    legR.position.set(0.3, 0.38, 0);
    charGroup.add(legL);
    charGroup.add(legR);

    // 6. Accessories & Character Animations
    let animateAction: ((t: number) => void) | null = null;

    if (config.accessory === 'wave_hand') {
      // Captain Markus waving arm greeting
      armR.rotation.z = -Math.PI * 0.72;
      armR.position.set(0.95, 1.45, 0);

      animateAction = (time: number) => {
        armR.rotation.x = Math.sin(time * 4.0) * 0.32;
        torso.position.y = 1.15 + Math.sin(time * 2.0) * 0.03; // Roblox idle bob
        head.rotation.y = Math.sin(time * 0.8) * 0.2;
      };
    } else if (config.accessory === 'camera') {
      // Maya: Holding blocky camera
      const cameraBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3 })
      );
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.35, 12),
        new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.8 })
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.z = 0.25;
      cameraBox.add(lens);
      cameraBox.position.set(0, 1.4, 0.48);
      charGroup.add(cameraBox);

      armL.rotation.x = -Math.PI * 0.5;
      armR.rotation.x = -Math.PI * 0.5;

      animateAction = (time: number) => {
        cameraBox.position.y = 1.4 + Math.sin(time * 1.6) * 0.04;
        head.rotation.x = Math.sin(time * 1.4) * 0.08;
        torso.position.y = 1.15 + Math.sin(time * 2.0) * 0.02;
      };
    } else if (config.accessory === 'binoculars') {
      // David: Holding blocky binoculars
      const binocs = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.18, 0.35),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      binocs.position.set(0, 1.82, 0.42);
      charGroup.add(binocs);
      armL.rotation.x = -Math.PI * 0.65;
      armR.rotation.x = -Math.PI * 0.65;

      animateAction = (time: number) => {
        head.rotation.y = Math.sin(time * 0.5) * 0.4;
        torso.position.y = 1.15 + Math.sin(time * 1.8) * 0.02;
      };
    } else if (config.accessory === 'snorkel_fins') {
      // Sarah & Alex: Sitting on wooden jetty edge dangling legs with yellow swim fins
      legL.rotation.x = Math.PI / 2;
      legR.rotation.x = Math.PI / 2;
      legL.position.set(-0.3, 0.25, 0.48);
      legR.position.set(0.3, 0.25, 0.48);

      // Yellow Roblox Swim Fins
      const finMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.85), finMat);
      finL.position.set(-0.3, 0.1, 0.95);
      charGroup.add(finL);

      const finR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.85), finMat);
      finR.position.set(0.3, 0.1, 0.95);
      charGroup.add(finR);

      // Snorkel mask pushed up on forehead
      const mask = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.22, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.85 })
      );
      mask.position.set(0, 2.15, 0.38);
      charGroup.add(mask);

      animateAction = (time: number) => {
        legL.rotation.x = Math.PI / 2 + Math.sin(time * 2.2) * 0.18;
        legR.rotation.x = Math.PI / 2 + Math.cos(time * 2.2) * 0.18;
        torso.position.y = 1.15 + Math.sin(time * 1.5) * 0.02;
      };
    }

    if (animateAction) {
      characterAnimators.push(animateAction);
    }

    return charGroup;
  };

  // --------------------------------------------------------
  // Character 1: Kapten Markus (Roblox Avatar with Captain Cap)
  // Standing at the Arborek Jetty entrance near the traditional boat
  // --------------------------------------------------------
  const captainMarkus = createRobloxCharacter({
    skinHex: 0x935f42,
    expression: 'captain',
    shirtColor: 0x0284c7, // Coastal blue batik shirt
    pantsColor: 0x1e293b, // Navy trousers
    hatType: 'captain',
    accessory: 'wave_hand'
  });
  captainMarkus.position.set(2.5, 2.2, 58);
  captainMarkus.rotation.y = -Math.PI * 0.4;
  captainMarkus.name = 'tourist_captain_markus';
  captainMarkus.userData = { entityId: 'tourist_captain_markus' };
  scene.add(captainMarkus);
  interactiveEntities.push(captainMarkus);

  // --------------------------------------------------------
  // Character 2: Maya (Roblox Avatar with Winking Camera Face)
  // On the beach sands under coconut palms with camera tripod
  // --------------------------------------------------------
  const mayaPhotographer = createRobloxCharacter({
    skinHex: 0xd4a373,
    expression: 'photographer',
    shirtColor: 0xca8a04, // Khaki/mustard safari shirt
    pantsColor: 0x3f3f46, // Cargo shorts
    hatType: 'sunhat',
    accessory: 'camera'
  });
  mayaPhotographer.position.set(-52, 1.4, 40);
  mayaPhotographer.rotation.y = Math.PI * 0.7;
  mayaPhotographer.name = 'tourist_maya_photographer';
  mayaPhotographer.userData = { entityId: 'tourist_maya_photographer' };
  scene.add(mayaPhotographer);
  interactiveEntities.push(mayaPhotographer);

  // Tripod next to Maya
  const tripodMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.9 });
  const tripod = new THREE.Group();
  for (let leg = 0; leg < 3; leg++) {
    const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.4), tripodMat);
    lMesh.rotation.z = 0.2;
    lMesh.rotation.y = (leg / 3) * Math.PI * 2;
    tripod.add(lMesh);
  }
  tripod.position.set(-51.3, 1.4, 40.5);
  scene.add(tripod);

  // --------------------------------------------------------
  // Character 3: Sarah & Alex (Roblox Avatar with Snorkel Fins)
  // Sitting on the pier edge with legs dangling toward the sea
  // --------------------------------------------------------
  const sarahSnorkeler = createRobloxCharacter({
    skinHex: 0xd4a373,
    expression: 'snorkel',
    shirtColor: 0x06b6d4, // Cyan rashguard
    pantsColor: 0x0f172a, // Black swim shorts
    hatType: 'none',
    accessory: 'snorkel_fins'
  });
  sarahSnorkeler.position.set(-2.8, 2.0, 72);
  sarahSnorkeler.rotation.y = Math.PI / 2; // Facing the open water
  sarahSnorkeler.name = 'tourist_snorkelers_jetty';
  sarahSnorkeler.userData = { entityId: 'tourist_snorkelers_jetty' };
  scene.add(sarahSnorkeler);
  interactiveEntities.push(sarahSnorkeler);

  // --------------------------------------------------------
  // Character 4: David & Rina (Roblox Avatar with Starry-Eyed Face)
  // At the summit deck admiring the karst star lagoon
  // --------------------------------------------------------
  const davidHiker = createRobloxCharacter({
    skinHex: 0xd4a373,
    expression: 'hiker',
    shirtColor: 0xd97706, // Amber hiking shirt
    pantsColor: 0x1c1917, // Trekking cargo pants
    hatType: 'cap',
    accessory: 'binoculars'
  });
  davidHiker.position.set(-93, 26.0, -54);
  davidHiker.rotation.y = Math.PI * 0.9;
  davidHiker.name = 'tourist_hikers_pianemo';
  davidHiker.userData = { entityId: 'tourist_hikers_pianemo' };
  scene.add(davidHiker);
  interactiveEntities.push(davidHiker);

  // Backpack on deck next to hikers
  const backpack = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.65, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 })
  );
  backpack.position.set(-94.2, 26.2, -54);
  scene.add(backpack);

  // ========================================================
  // ANIMATION LOOP HOOK FOR FLORA WIND SWAY & CHARACTERS
  // ========================================================
  const update = (time: number) => {
    // 1. Palm Frond Wind Oscillation
    const windSpeed = 2.4;
    const windStrength = 0.08;
    palmFrondsToAnimate.forEach(({ frond, baseAngle, phaseOffset }) => {
      const sway = Math.sin(time * windSpeed + phaseOffset) * windStrength;
      frond.rotation.x = baseAngle + sway;
    });

    // 2. Character Idle Gestures
    characterAnimators.forEach((anim) => anim(time));
  };

  return {
    interactiveEntities,
    update
  };
}
