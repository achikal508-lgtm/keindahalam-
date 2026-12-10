import * as THREE from 'three';
import {
  WATER_LEVEL_Y,
  DANAU_TOBA_WATER_Y,
  KALIMANTAN_BRIDGE_LOCAL_Z,
  KALIMANTAN_BRIDGE_DECK_Y,
  getLocationLocalHeightAt,
  getBaliStonePathLocalX,
  getKalimantanRiverLocalX,
  createActiveLocationTerrainMesh,
  setActiveTerrainLocation
} from './realisticTerrain';
import {
  FruitBasketCounts,
  IslandZoneId,
  RealisticRelicState,
  getDestinationById
} from './types';
import { attachLocalBuildingWithFallback } from './localModelAssets';

export interface WorldPickableFruit {
  id: string;
  fruitType: keyof FruitBasketCounts;
  label: string;
  zone: IslandZoneId;
  position: THREE.Vector3;
  mesh: THREE.Group;
  collected: boolean;
}

export interface WorldSignpost {
  id: string;
  title: string;
  zone: IslandZoneId;
  position: THREE.Vector3;
  mesh: THREE.Group;
}

export interface WorldTexturesBundle {
  stonePathMap: THREE.Texture;
  stonePathBump: THREE.Texture;
  terrainDetailBump: THREE.Texture;
  candiMap: THREE.Texture;
  candiBump: THREE.Texture;
  rattanMap: THREE.Texture;
  barkMap: THREE.Texture;
  palmBark: {
    map: THREE.Texture;
    normalMap: THREE.Texture;
    roughnessMap: THREE.Texture;
    aoMap: THREE.Texture;
  };
  rainforestBark: {
    map: THREE.Texture;
    normalMap: THREE.Texture;
    roughnessMap: THREE.Texture;
    aoMap: THREE.Texture;
  };
  rainforestFloor: {
    map: THREE.Texture;
    roughnessMap: THREE.Texture;
  };
  leafClusterMap: THREE.Texture;
  fernFrondMap: THREE.Texture;
  wildGrassMap: THREE.Texture;
  pollenGlowMap: THREE.Texture;
}

export interface RealisticWorldController {
  activeLocationGroup: THREE.Group;
  pinisiShip: THREE.Group;
  pinisiAnchorPos: THREE.Vector3;
  candiPortalGlow: THREE.Mesh | null;
  candiPortalLight: THREE.PointLight | null;
  campFireLight: THREE.PointLight | null;
  cloudSprites: THREE.Mesh[];
  smokePlumes: THREE.Mesh[];
  relicMeshes: Map<string, THREE.Group>;
  fruits: WorldPickableFruit[];
  signposts: WorldSignpost[];
  sunbeamShafts: THREE.Mesh[];
  valleyMistLayers: THREE.Mesh[];
  windTimeUniform: { value: number };
  sunDirUniform: { value: THREE.Vector3 };
  pollenPoints: THREE.Points | null;
  pollenBasePositions: Float32Array | null;
  getLoadedLocation: () => IslandZoneId;
  loadLocation: (locId: IslandZoneId, relicStates: RealisticRelicState[]) => void;
  dispose: () => void;
}

function disposeObjectTree(root: THREE.Object3D, protectedTextures: Set<THREE.Texture>) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map && !protectedTextures.has(std.map)) std.map.dispose();
        if (std.normalMap && !protectedTextures.has(std.normalMap)) std.normalMap.dispose();
        if (std.roughnessMap && !protectedTextures.has(std.roughnessMap)) std.roughnessMap.dispose();
        if (std.aoMap && !protectedTextures.has(std.aoMap)) std.aoMap.dispose();
        if (std.bumpMap && !protectedTextures.has(std.bumpMap)) std.bumpMap.dispose();
        m.dispose();
      });
    }
  });
}

function applyFoliageWindAndSSS(
  mat: THREE.MeshStandardMaterial,
  windTimeUniform: { value: number },
  sunDirUniform: { value: THREE.Vector3 },
  amplitude: number,
  heightScale: number,
  yOffset: number,
  sssTint: THREE.Color
) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.uniforms.uSunDir = sunDirUniform;
    shader.uniforms.uSssTint = { value: sssTint };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWindTime;
        varying vec3 vFoliageWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 windPivot = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 windPivot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float tipFactor = clamp((transformed.y + ${yOffset.toFixed(2)}) / ${heightScale.toFixed(2)}, 0.0, 1.35);
        tipFactor = tipFactor * tipFactor;
        float gustPhase = uWindTime * 1.85 + windPivot.x * 0.37 + windPivot.z * 0.29;
        float microFlutter = sin(uWindTime * 3.8 + windPivot.x * 1.15 + transformed.x * 2.2) * 0.38;
        float windWave = (sin(gustPhase) + microFlutter) * ${amplitude.toFixed(3)} * tipFactor;
        transformed.x += windWave;
        transformed.z += windWave * 0.68;
        transformed.y -= abs(windWave) * 0.14;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        #ifdef USE_INSTANCING
          vFoliageWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vFoliageWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSssTint;
        varying vec3 vFoliageWorldPos;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 foliageViewDir = normalize(cameraPosition - vFoliageWorldPos);
        float backlit = pow(clamp(dot(foliageViewDir, -normalize(uSunDir)), 0.0, 1.0), 2.8);
        gl_FragColor.rgb += uSssTint * backlit * 0.56;
        #include <dithering_fragment>`
      );
  };
  mat.customProgramCacheKey = () => `foliage-wind-sss-${amplitude}-${heightScale}-${yOffset}`;
}

function createWildGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const planes = 3;
  const halfW = 0.42;
  const h = 0.78;
  let vIdx = 0;

  for (let p = 0; p < planes; p++) {
    const ang = (p / planes) * Math.PI + 0.2;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const tilt = 0.12 * (p - 1);

    positions.push(
      -halfW * cos, 0, -halfW * sin,
      halfW * cos, 0, halfW * sin,
      halfW * cos + tilt * sin, h, halfW * sin - tilt * cos,
      -halfW * cos + tilt * sin, h, -halfW * sin - tilt * cos
    );
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(vIdx, vIdx + 1, vIdx + 2, vIdx, vIdx + 2, vIdx + 3);
    vIdx += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createArchingFernClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const frondCount = 7;
  const segs = 4;
  let vIdx = 0;

  for (let f = 0; f < frondCount; f++) {
    const ang = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.22;
    const dirX = Math.cos(ang);
    const dirZ = Math.sin(ang);
    const perpX = -dirZ;
    const perpZ = dirX;
    const len = 1.05 + (f % 3) * 0.22;
    const archPeak = 0.48 + (f % 2) * 0.16;

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const r = t * len;
      const y = Math.sin(t * Math.PI * 0.86) * archPeak + t * 0.14;
      const halfW = 0.34 * (0.65 + 0.35 * Math.sin(t * Math.PI));

      const cx = dirX * r;
      const cz = dirZ * r;
      positions.push(
        cx - perpX * halfW, y - 0.04 * (1 - t), cz - perpZ * halfW,
        cx + perpX * halfW, y - 0.04 * (1 - t), cz + perpZ * halfW
      );
      uvs.push(0, t, 1, t);
    }

    for (let s = 0; s < segs; s++) {
      const a = vIdx + s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, d, a, d, c);
    }
    vIdx += (segs + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLeafSprayClusterGeometry(radius = 1.8): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cards = 5;
  let vIdx = 0;

  for (let c = 0; c < cards; c++) {
    const yaw = (c / cards) * Math.PI * 2;
    const tilt = 0.32 + (c % 2) * 0.24;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const w = radius * 0.95;
    const h = radius * 1.15;

    const pts = [
      [-w, -h * 0.35, -tilt * 0.3],
      [w, -h * 0.35, -tilt * 0.3],
      [w * 0.92, h * 0.2, tilt * 0.35],
      [-w * 0.92, h * 0.2, tilt * 0.35],
      [w * 0.72, h * 0.72, -tilt * 0.15],
      [-w * 0.72, h * 0.72, -tilt * 0.15]
    ];

    const rotPts = pts.map(([lx, ly, lz]) => [
      lx * cosY - lz * sinY,
      ly + (c % 2 === 0 ? 0.12 : -0.1),
      lx * sinY + lz * cosY
    ]);

    rotPts.forEach((p) => positions.push(p[0], p[1], p[2]));
    uvs.push(0, 0, 1, 0, 1, 0.55, 0, 0.55, 1, 1, 0, 1);

    indices.push(
      vIdx + 0, vIdx + 1, vIdx + 2,
      vIdx + 0, vIdx + 2, vIdx + 3,
      vIdx + 3, vIdx + 2, vIdx + 4,
      vIdx + 3, vIdx + 4, vIdx + 5
    );
    vIdx += 6;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createVolumetricSunbeamMaterial(windTimeUniform: { value: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: windTimeUniform,
      uColor: { value: new THREE.Color(0xfff1ba) },
      uOpacity: { value: 0.15 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float edgeFade = pow(abs(dot(n, v)), 1.65);
        float verticalFade = smoothstep(0.02, 0.35, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float streaks = 0.72 + 0.28 * sin(vUv.x * 26.0 + uTime * 0.45) * cos(vUv.x * 13.0 - uTime * 0.3);
        float alpha = edgeFade * verticalFade * streaks * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}

function createSoftMistTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(232, 240, 224, 0.56)');
  grad.addColorStop(0.45, 'rgba(214, 228, 210, 0.28)');
  grad.addColorStop(1, 'rgba(200, 220, 200, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGiantMerantiTree(
  barkMat: THREE.MeshStandardMaterial,
  canopyMat: THREE.MeshStandardMaterial,
  leafSprayGeo: THREE.BufferGeometry,
  seed: number
): THREE.Group {
  const tree = new THREE.Group();
  const height = 15.0 + (seed % 5) * 1.7;
  const leanX = Math.sin(seed * 1.9) * 1.0;
  const leanZ = Math.cos(seed * 2.3) * 0.9;

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(leanX * 0.25, height * 0.35, leanZ * 0.25),
    new THREE.Vector3(leanX * 0.72, height * 0.72, leanZ * 0.65),
    new THREE.Vector3(leanX, height, leanZ)
  ]);

  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 12, 0.6, 8, false);
  const posAttr = trunkGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vy = posAttr.getY(i);
    const t = THREE.MathUtils.clamp(vy / height, 0, 1);
    const cp = trunkCurve.getPoint(t);
    const flare = t < 0.16 ? 1.0 + Math.pow(1 - t / 0.16, 1.5) * 0.75 : 1.0 - t * 0.58;
    posAttr.setX(i, cp.x + (posAttr.getX(i) - cp.x) * flare);
    posAttr.setZ(i, cp.z + (posAttr.getZ(i) - cp.z) * flare);
  }
  trunkGeo.setAttribute('uv2', trunkGeo.attributes.uv);
  trunkGeo.computeVertexNormals();

  const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  tree.add(trunkMesh);

  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2 + seed * 0.7;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 0.4, 2.2, sin * 0.4),
      new THREE.Vector3(cos * 1.1, 0.9, sin * 1.1),
      new THREE.Vector3(cos * 2.0, -0.4, sin * 2.0)
    ]);
    const rootGeo = new THREE.TubeGeometry(rootCurve, 6, 0.22, 5, false);
    rootGeo.setAttribute('uv2', rootGeo.attributes.uv);
    const rootMesh = new THREE.Mesh(rootGeo, barkMat);
    rootMesh.castShadow = true;
    tree.add(rootMesh);
  }

  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2 + seed * 1.3;
    const startPt = trunkCurve.getPoint(0.68 + (b % 2) * 0.12);
    const spread = 3.1 + (b % 2) * 1.1;
    const endPt = new THREE.Vector3(
      startPt.x + Math.cos(ang) * spread,
      startPt.y + 2.1 + (b % 2) * 0.8,
      startPt.z + Math.sin(ang) * spread
    );
    const bCurve = new THREE.CatmullRomCurve3([
      startPt,
      new THREE.Vector3((startPt.x + endPt.x) * 0.5, startPt.y + 1.0, (startPt.z + endPt.z) * 0.5),
      endPt
    ]);
    const bGeo = new THREE.TubeGeometry(bCurve, 5, 0.18, 5, false);
    bGeo.setAttribute('uv2', bGeo.attributes.uv);
    tree.add(new THREE.Mesh(bGeo, barkMat));

    const spray = new THREE.Mesh(leafSprayGeo, canopyMat);
    spray.position.copy(endPt);
    spray.scale.setScalar(1.35 + (b % 2) * 0.25);
    spray.rotation.y = ang;
    spray.castShadow = true;
    spray.receiveShadow = true;
    tree.add(spray);
  }

  for (let k = 0; k < 2; k++) {
    const crown = new THREE.Mesh(leafSprayGeo, canopyMat);
    crown.position.set(leanX + (k - 0.5) * 0.7, height + 0.5 + k * 1.35, leanZ);
    crown.scale.setScalar(1.7 - k * 0.25);
    crown.rotation.y = seed + k * 1.1;
    crown.castShadow = true;
    tree.add(crown);
  }

  return tree;
}

function createBanyanTree(
  barkMat: THREE.MeshStandardMaterial,
  canopyMat: THREE.MeshStandardMaterial,
  leafSprayGeo: THREE.BufferGeometry,
  seed: number
): THREE.Group {
  const banyan = new THREE.Group();
  const height = 10.6 + (seed % 3) * 1.3;

  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2 + seed;
    const twist = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.55, -0.3, Math.sin(a) * 0.55),
      new THREE.Vector3(Math.cos(a + 0.6) * 0.32, height * 0.45, Math.sin(a + 0.6) * 0.32),
      new THREE.Vector3(Math.cos(a + 1.1) * 0.24, height * 0.85, Math.sin(a + 1.1) * 0.24)
    ]);
    const stGeo = new THREE.TubeGeometry(twist, 9, 0.36, 6, false);
    stGeo.setAttribute('uv2', stGeo.attributes.uv);
    const st = new THREE.Mesh(stGeo, barkMat);
    st.castShadow = true;
    banyan.add(st);
  }

  for (let b = 0; b < 5; b++) {
    const ang = (b / 5) * Math.PI * 2 + seed * 0.85;
    const reach = 4.4 + (b % 2) * 1.2;
    const endX = Math.cos(ang) * reach;
    const endZ = Math.sin(ang) * reach;
    const limbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, height * 0.68, 0),
      new THREE.Vector3(endX * 0.55, height * 0.86, endZ * 0.55),
      new THREE.Vector3(endX, height * 0.94, endZ)
    ]);
    const limbGeo = new THREE.TubeGeometry(limbCurve, 7, 0.22, 5, false);
    limbGeo.setAttribute('uv2', limbGeo.attributes.uv);
    banyan.add(new THREE.Mesh(limbGeo, barkMat));

    const attach = limbCurve.getPoint(0.68);
    const dropLen = attach.y + 0.2;
    const rootStrand = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, dropLen, 5), barkMat);
    rootStrand.position.set(attach.x, attach.y - dropLen * 0.5, attach.z);
    banyan.add(rootStrand);

    const spray = new THREE.Mesh(leafSprayGeo, canopyMat);
    spray.position.set(endX * 0.92, height * 0.98, endZ * 0.92);
    spray.scale.setScalar(1.5);
    spray.rotation.y = ang;
    spray.castShadow = true;
    banyan.add(spray);
  }

  const crown = new THREE.Mesh(leafSprayGeo, canopyMat);
  crown.position.set(0, height * 1.04, 0);
  crown.scale.set(1.85, 1.35, 1.85);
  crown.castShadow = true;
  banyan.add(crown);

  return banyan;
}

function createPalmTreeGroup(
  palmBark: WorldTexturesBundle['palmBark'],
  frondMat: THREE.MeshStandardMaterial,
  rngSeed: number
): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: palmBark.map,
    normalMap: palmBark.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: palmBark.roughnessMap,
    roughness: 1.0,
    aoMap: palmBark.aoMap,
    aoMapIntensity: 0.9,
    color: 0xffffff,
    metalness: 0.0
  });

  const height = 5.6 + (rngSeed % 5) * 0.65;
  const leanX = Math.sin(rngSeed * 3.1) * 1.1;
  const leanZ = Math.cos(rngSeed * 2.7) * 1.0;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.3, height * 0.42, leanZ * 0.3),
    new THREE.Vector3(leanX, height, leanZ)
  ]);

  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.23, 7, false);
  const posAttr = trunkGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vy = posAttr.getY(i);
    const t = Math.min(1, Math.max(0, vy / height));
    const cp = curve.getPoint(t);
    const taper = 1.24 * (1 - t * 0.54) + Math.sin(t * 40.0) * 0.035;
    posAttr.setX(i, cp.x + (posAttr.getX(i) - cp.x) * taper);
    posAttr.setZ(i, cp.z + (posAttr.getZ(i) - cp.z) * taper);
  }
  trunkGeo.setAttribute('uv2', trunkGeo.attributes.uv);
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  group.add(trunk);

  const greenCocoMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.42 });
  for (let c = 0; c < 5; c++) {
    const ang = (c / 5) * Math.PI * 2 + rngSeed * 0.5;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), greenCocoMat);
    coco.position.set(leanX + Math.cos(ang) * 0.25, height - 0.14, leanZ + Math.sin(ang) * 0.25);
    group.add(coco);
  }

  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  const fLen = 2.65;
  for (let s = 1; s <= 10; s++) {
    const u = s / 10;
    const w = Math.sin(u * Math.PI) * 0.54 * (1 - u * 0.2);
    frondShape.lineTo(w, u * fLen);
  }
  frondShape.lineTo(0, fLen + 0.12);
  for (let s = 10; s >= 1; s--) {
    const u = s / 10;
    const w = Math.sin(u * Math.PI) * 0.54 * (1 - u * 0.2);
    frondShape.lineTo(-w, u * fLen);
  }
  frondShape.closePath();

  const frondGeo = new THREE.ShapeGeometry(frondShape, 2);
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i);
    const fx = fPos.getX(i);
    const u = fy / fLen;
    fPos.setZ(i, -Math.pow(u, 1.8) * 0.9 - Math.abs(fx) * 0.26);
  }
  frondGeo.computeVertexNormals();

  for (let f = 0; f < 9; f++) {
    const upperTier = f < 4;
    const angle = (f / (upperTier ? 4 : 5)) * Math.PI * 2 + rngSeed;
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.position.set(leanX, height + (upperTier ? 0.14 : 0.03), leanZ);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = angle;
    frond.rotation.x = upperTier ? 0.72 : 1.15;
    frond.castShadow = true;
    group.add(frond);
  }

  return group;
}

/**
 * Highland Mountain Casuarina / Cemara Gunung (for Bromo, Merapi, Toraja ridges).
 */
function createHighlandCemaraTree(
  barkMat: THREE.MeshStandardMaterial,
  windTimeUniform: { value: number },
  sunDirUniform: { value: THREE.Vector3 },
  seed: number
): THREE.Group {
  const tree = new THREE.Group();
  const height = 10.5 + (seed % 4) * 1.4;
  const leanX = Math.sin(seed * 2.1) * 0.45;
  const leanZ = Math.cos(seed * 1.7) * 0.4;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, height, 7), barkMat);
  trunk.position.set(leanX * 0.4, height * 0.5, leanZ * 0.4);
  trunk.rotation.z = -leanX * 0.04;
  trunk.rotation.x = leanZ * 0.04;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const needleMat = new THREE.MeshStandardMaterial({
    color: seed % 2 === 0 ? 0x1e4d2b : 0x285b32,
    roughness: 0.78
  });
  applyFoliageWindAndSSS(needleMat, windTimeUniform, sunDirUniform, 0.12, 4.0, 1.0, new THREE.Color(0x4d7c0f));

  const tiers = 5;
  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const radius = 2.6 * (1 - frac * 0.68) + (t % 2) * 0.2;
    const coneH = 2.9 - frac * 0.9;
    const tierMesh = new THREE.Mesh(new THREE.ConeGeometry(radius, coneH, 8), needleMat);
    tierMesh.position.set(leanX * (0.4 + frac * 0.4), height * (0.36 + frac * 0.58), leanZ * (0.4 + frac * 0.4));
    tierMesh.rotation.y = seed + t * 0.8;
    tierMesh.castShadow = true;
    tierMesh.receiveShadow = true;
    tree.add(tierMesh);
  }
  return tree;
}

/**
 * Dry Savanna Acacia / Cendana Tree (wide flat umbrella canopy for NTT Padar & Komodo).
 */
function createSavannaAcaciaTree(
  barkMat: THREE.MeshStandardMaterial,
  canopyMat: THREE.MeshStandardMaterial,
  leafSprayGeo: THREE.BufferGeometry,
  seed: number
): THREE.Group {
  const tree = new THREE.Group();
  const height = 6.2 + (seed % 3) * 0.9;
  const leanX = Math.sin(seed * 1.4) * 0.85;
  const leanZ = Math.cos(seed * 1.9) * 0.75;

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.25, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.42, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.7, height * 0.75, leanZ * 0.7)
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 8, 0.28, 7, false);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  tree.add(trunk);

  const savannaFoliageMat = canopyMat.clone();
  savannaFoliageMat.color.setHex(0xc4b550);

  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2 + seed * 0.7;
    const spread = 2.7 + (b % 2) * 0.75;
    const startPt = trunkCurve.getPoint(0.88);
    const endPt = new THREE.Vector3(
      startPt.x + Math.cos(ang) * spread,
      height + (b % 2) * 0.35,
      startPt.z + Math.sin(ang) * spread
    );
    const limbCurve = new THREE.CatmullRomCurve3([startPt, endPt]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 4, 0.11, 5, false), barkMat);
    tree.add(limb);

    const canopy = new THREE.Mesh(leafSprayGeo, savannaFoliageMat);
    canopy.position.copy(endPt);
    canopy.scale.set(1.45, 0.55, 1.45);
    canopy.rotation.y = ang;
    canopy.castShadow = true;
    tree.add(canopy);
  }

  const centerCrown = new THREE.Mesh(leafSprayGeo, savannaFoliageMat);
  centerCrown.position.set(leanX * 0.7, height + 0.45, leanZ * 0.7);
  centerCrown.scale.set(1.75, 0.55, 1.75);
  centerCrown.castShadow = true;
  tree.add(centerCrown);
  return tree;
}

function createRealisticFruitStation(
  type: keyof FruitBasketCounts,
  barkMat: THREE.MeshStandardMaterial
): { hostGroup: THREE.Group; pickableMesh: THREE.Group; pickOffsetY: number } {
  const hostGroup = new THREE.Group();
  const pickableMesh = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a22,
    roughness: 0.42,
    side: THREE.DoubleSide
  });

  if (type === 'pisang') {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4d7c2b, roughness: 0.58 });
    const pseudostem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 3.0, 8), stemMat);
    pseudostem.position.y = 1.5;
    pseudostem.castShadow = true;
    hostGroup.add(pseudostem);

    const bLeafGeo = new THREE.PlaneGeometry(0.64, 2.2, 2, 5);
    const blPos = bLeafGeo.attributes.position;
    for (let i = 0; i < blPos.count; i++) {
      const y = blPos.getY(i) + 1.1;
      blPos.setY(i, y);
      blPos.setZ(i, -Math.pow(y / 2.2, 1.7) * 0.8);
    }
    bLeafGeo.computeVertexNormals();
    for (let l = 0; l < 6; l++) {
      const leaf = new THREE.Mesh(bLeafGeo, leafMat);
      leaf.position.y = 2.8;
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = (l / 6) * Math.PI * 2;
      leaf.rotation.x = 0.9;
      hostGroup.add(leaf);
    }

    const bananaMat = new THREE.MeshPhysicalMaterial({ color: 0xeadb3a, roughness: 0.28, clearcoat: 0.35 });
    const bananaGeo = new THREE.CapsuleGeometry(0.042, 0.2, 4, 7);
    for (let tier = 0; tier < 3; tier++) {
      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 1.4 - Math.PI * 0.7;
        const banana = new THREE.Mesh(bananaGeo, bananaMat);
        banana.position.set(Math.cos(ang) * 0.12, 0.26 - tier * 0.16, Math.sin(ang) * 0.12);
        banana.rotation.set(Math.sin(ang) * 0.55, ang, -0.55);
        pickableMesh.add(banana);
      }
    }
    pickableMesh.position.set(0.45, 1.85, 0);
    hostGroup.add(pickableMesh);
    return { hostGroup, pickableMesh, pickOffsetY: 1.85 };
  }

  const bushTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 2.2, 7), barkMat);
  bushTrunk.position.y = 1.1;
  bushTrunk.castShadow = true;
  hostGroup.add(bushTrunk);
  for (let l = 0; l < 4; l++) {
    const sprig = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), leafMat);
    sprig.scale.set(1.2, 0.6, 1.2);
    sprig.position.set(Math.cos(l * 1.6) * 0.35, 2.0 + (l % 2) * 0.28, Math.sin(l * 1.6) * 0.35);
    hostGroup.add(sprig);
  }

  const fruitColors: Record<keyof FruitBasketCounts, number> = {
    pisang: 0xeadb3a,
    durian: 0x849129,
    nangka: 0x7b9c28,
    manggis: 0x4b1248,
    rambutan: 0xdc2626,
    salak: 0x6b2c1a,
    mangga: 0xeab308
  };
  const fruitMat = new THREE.MeshPhysicalMaterial({
    color: fruitColors[type],
    roughness: 0.28,
    clearcoat: 0.36
  });
  for (let i = 0; i < 3; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(type === 'durian' || type === 'nangka' ? 0.2 : 0.15, 10, 8), fruitMat);
    orb.position.set((i - 1) * 0.22, (i % 2) * 0.12, i === 1 ? 0.16 : -0.08);
    pickableMesh.add(orb);
  }

  pickableMesh.position.set(0.28, 1.45, 0.22);
  hostGroup.add(pickableMesh);
  return { hostGroup, pickableMesh, pickOffsetY: 1.45 };
}

function createCandiBentarGateway(
  candiMap: THREE.Texture,
  candiBump: THREE.Texture
): { group: THREE.Group; portalGlow: THREE.Mesh; portalLight: THREE.PointLight } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: candiMap,
    bumpMap: candiBump,
    bumpScale: 0.08,
    color: 0x9b9082,
    roughness: 0.78,
    metalness: 0.08
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.28,
    metalness: 0.82
  });

  const archGroup = new THREE.Group();
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10.5 - s * 1.1, 0.38, 5.2 - s * 0.8), stoneMat);
    step.position.y = 0.18 + s * 0.36;
    step.receiveShadow = true;
    step.castShadow = true;
    archGroup.add(step);
  }

  for (const side of [-1, 1]) {
    const tower = new THREE.Group();
    tower.position.set(side * 2.85, 1.05, 0);

    const tiers = [
      { w: 2.5, h: 1.6, d: 2.5, y: 0.8 },
      { w: 2.15, h: 1.5, d: 2.15, y: 2.3 },
      { w: 1.8, h: 1.4, d: 1.8, y: 3.7 },
      { w: 1.45, h: 1.3, d: 1.45, y: 5.0 },
      { w: 1.1, h: 1.2, d: 1.1, y: 6.2 },
      { w: 0.75, h: 1.1, d: 0.75, y: 7.3 }
    ];
    tiers.forEach((t, idx) => {
      const innerShift = side * ((2.5 - t.w) * 0.48);
      const block = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), stoneMat);
      block.position.set(innerShift, t.y, 0);
      block.castShadow = true;
      block.receiveShadow = true;
      tower.add(block);

      if (idx % 2 === 1) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.55, 0.24, t.d + 0.55), stoneMat);
        wing.position.set(innerShift, t.y + t.h * 0.45, 0);
        tower.add(wing);
      }
    });

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 4), goldTrimMat);
    tip.position.set(side * 0.85, 8.25, 0);
    tip.rotation.y = Math.PI / 4;
    tower.add(tip);

    archGroup.add(tower);
  }

  group.add(attachLocalBuildingWithFallback('candi_bentar', archGroup));

  const portalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 7.6),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  portalGlow.position.set(0, 4.7, 0);
  group.add(portalGlow);

  const portalLight = new THREE.PointLight(0xfbbf24, 3.2, 24);
  portalLight.position.set(0, 3.8, 0.5);
  group.add(portalLight);

  return { group, portalGlow, portalLight };
}

function createWoodenBaleHut(rattanTex: THREE.Texture, barkTex: THREE.Texture): THREE.Group {
  const hut = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x593a22, roughness: 0.85 });
  const bambooMat = new THREE.MeshStandardMaterial({ map: rattanTex, color: 0x9b703d, roughness: 0.82 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x4b3b27, roughness: 0.95 });

  for (const [sx, sz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 7), woodMat);
    post.position.set(sx, 1.6, sz);
    post.castShadow = true;
    hut.add(post);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 3.6), woodMat);
  deck.position.y = 0.85;
  hut.add(deck);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 0.12), bambooMat);
  wall.position.set(0, 1.65, -1.5);
  hut.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.4, 4), thatchMat);
  roof.position.y = 3.55;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  hut.add(roof);
  return hut;
}

/**
 * Architectural Rumah Bolon (Batak Toba - Sumatera Utara): saddleback timber roof + stilts + carved gorga gables.
 */
function createRumahBolon(barkTex: THREE.Texture, rattanTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x4a2e1a, roughness: 0.86 });
  const panelMat = new THREE.MeshStandardMaterial({ map: rattanTex, color: 0x7c2d12, roughness: 0.8 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });

  for (const sx of [-2.2, 0, 2.2]) {
    for (const sz of [-1.6, 1.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.3, 8), woodMat);
      post.position.set(sx, 1.15, sz);
      post.castShadow = true;
      g.add(post);
    }
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 4.2), woodMat);
  floor.position.set(0, 2.25, 0);
  g.add(floor);

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.1, 3.6), panelMat);
  body.position.set(0, 3.45, 0);
  body.castShadow = true;
  g.add(body);

  const gableBanner = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.45, 0.14), trimMat);
  gableBanner.position.set(0, 4.35, 1.82);
  g.add(gableBanner);

  // Sweeping Batak saddle roof curving upward at both ends
  for (let i = -3; i <= 3; i++) {
    const t = i / 3;
    const z = t * 2.55;
    const h = 3.2 + Math.pow(Math.abs(t), 1.7) * 1.45;
    const seg = new THREE.Mesh(new THREE.ConeGeometry(3.45, h, 4), thatchMat);
    seg.scale.set(1.0, 1.0, 0.34);
    seg.position.set(0, 5.75 + Math.pow(Math.abs(t), 1.7) * 0.45, z);
    seg.rotation.y = Math.PI / 4;
    seg.castShadow = true;
    g.add(seg);
  }
  return attachLocalBuildingWithFallback('rumah_bolon', g);
}

/**
 * Multi-tiered Andesite Candi Borobudur Monument (Jawa Tengah):
 * 4 square balustrade terraces + 3 circular stupa rings + Great Central Main Stupa!
 */
function createBorobudurMonument(candiMap: THREE.Texture, candiBump: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: candiMap,
    bumpMap: candiBump,
    bumpScale: 0.08,
    color: 0x7c746a,
    roughness: 0.84,
    metalness: 0.06
  });

  // 4 Stepped Square Kamadhatu/Rupadhatu Base Terraces
  const tiers = [
    { size: 22.0, h: 1.5, y: 0.75 },
    { size: 17.5, h: 1.4, y: 2.2 },
    { size: 13.5, h: 1.3, y: 3.55 },
    { size: 10.0, h: 1.2, y: 4.8 }
  ];
  tiers.forEach((t) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(t.size, t.h, t.size), stoneMat);
    box.position.y = t.y;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);
  });

  // Cardinal Staircases facing South (+Z) and North (-Z)
  for (const dir of [-1, 1]) {
    for (let s = 0; s < 10; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 1.4), stoneMat);
      step.position.set(0, 0.4 + s * 0.48, dir * (11.0 - s * 0.65));
      g.add(step);
    }
  }

  // 2 Circular Arupadhatu Terraces + Bell-shaped Stupas
  const circRings = [
    { r: 6.4, y: 5.75, stupas: 12, stupaR: 4.8 },
    { r: 4.3, y: 6.35, stupas: 8, stupaR: 3.2 }
  ];
  circRings.forEach((ring) => {
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(ring.r, ring.r + 0.3, 0.6, 24), stoneMat);
    platform.position.y = ring.y;
    platform.receiveShadow = true;
    g.add(platform);

    for (let s = 0; s < ring.stupas; s++) {
      const a = (s / ring.stupas) * Math.PI * 2;
      const stupa = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.45, 10), stoneMat);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.4, 0.72, 10), stoneMat);
      bell.position.y = 0.56;
      const pinnacle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.45, 8), stoneMat);
      pinnacle.position.y = 1.1;
      stupa.add(base, bell, pinnacle);
      stupa.position.set(Math.cos(a) * ring.stupaR, ring.y + 0.48, Math.sin(a) * ring.stupaR);
      stupa.castShadow = true;
      g.add(stupa);
    }
  });

  // Great Central Main Stupa
  const mainBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1.2, 20), stoneMat);
  mainBase.position.y = 7.25;
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(1.95, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), stoneMat);
  mainDome.position.y = 8.15;
  const mainSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 2.1, 10), stoneMat);
  mainSpire.position.y = 10.2;
  g.add(mainBase, mainDome, mainSpire);

  return attachLocalBuildingWithFallback('candi_borobudur', g);
}

/**
 * Dayak Longhouse (Rumah Panjang / Betang - Kalimantan) raised on ironwood ulin stilts.
 */
function createRumahPanjang(barkTex: THREE.Texture, rattanTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const ulinMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x452a16, roughness: 0.88 });
  const wallMat = new THREE.MeshStandardMaterial({ map: rattanTex, color: 0x8c5a2b, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.94 });

  for (let x = -7; x <= 7; x += 3.5) {
    for (const z of [-2.4, 0, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 2.6, 7), ulinMat);
      post.position.set(x, 1.3, z);
      post.castShadow = true;
      g.add(post);
    }
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.32, 6.2), ulinMat);
  deck.position.set(0, 2.6, 0);
  g.add(deck);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(14.6, 2.4, 4.6), wallMat);
  hall.position.set(0, 3.9, -0.4);
  hall.castShadow = true;
  g.add(hall);

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 16.4, 3), roofMat);
  roof.rotation.z = Math.PI / 2;
  roof.rotation.x = Math.PI / 6;
  roof.scale.set(0.65, 1.0, 1.15);
  roof.position.set(0, 5.85, -0.2);
  roof.castShadow = true;
  g.add(roof);

  // Carved Dayak entry ladder on front veranda
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.9, 0.18), ulinMat);
  ladder.rotation.x = 0.48;
  ladder.position.set(0, 1.35, 3.6);
  g.add(ladder);

  return attachLocalBuildingWithFallback('rumah_panjang', g);
}

/**
 * Torajan Rumah Tongkonan (Sulawesi Selatan): Iconic dramatic boat-prow curved roof + buffalo horn column!
 */
function createRumahTongkonan(barkTex: THREE.Texture, rattanTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x3b2214, roughness: 0.85 });
  const carvedRedMat = new THREE.MeshStandardMaterial({ map: rattanTex, color: 0x991b1b, roughness: 0.78 });
  const bambooRoofMat = new THREE.MeshStandardMaterial({ color: 0x33302c, roughness: 0.94 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45 });

  for (const sx of [-1.6, 1.6]) {
    for (const sz of [-1.8, 1.8]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.1, 7), woodMat);
      p.position.set(sx, 1.05, sz);
      g.add(p);
    }
  }
  const frontPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.8, 8), woodMat);
  frontPillar.position.set(0, 2.4, 2.65);
  g.add(frontPillar);

  for (let h = 0; h < 4; h++) {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 12, Math.PI * 0.9), hornMat);
    horn.rotation.x = Math.PI;
    horn.position.set(0, 2.3 + h * 0.48, 2.82);
    g.add(horn);
  }

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.9, 4.0), carvedRedMat);
  body.position.set(0, 2.95, 0);
  body.castShadow = true;
  g.add(body);

  // Iconic swooping boat-shaped saddle roof overhanging front & rear
  for (let i = -4; i <= 4; i++) {
    const t = i / 4;
    const z = t * 3.1;
    const tipLift = Math.pow(Math.abs(t), 1.9) * 2.1;
    const seg = new THREE.Mesh(new THREE.ConeGeometry(2.65, 2.5, 4), bambooRoofMat);
    seg.scale.set(0.95, 1.0, 0.34);
    seg.position.set(0, 4.95 + tipLift, z);
    seg.rotation.y = Math.PI / 4;
    seg.castShadow = true;
    g.add(seg);
  }
  return attachLocalBuildingWithFallback('rumah_tongkonan', g);
}

/**
 * Circular Thatched Honai Hut (Lembah Baliem - Papua).
 */
function createPapuaHonaiHut(barkTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x6b4423, roughness: 0.9 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xa17c42, roughness: 0.96 });

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.7, 1.55, 14), wallMat);
  wall.position.y = 0.78;
  wall.castShadow = true;
  g.add(wall);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.95, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    thatchMat
  );
  dome.scale.set(1.0, 1.28, 1.0);
  dome.position.y = 1.45;
  dome.castShadow = true;
  g.add(dome);

  const doorHole = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.95, 0.25),
    new THREE.MeshBasicMaterial({ color: 0x1c140e })
  );
  doorHole.position.set(0, 0.48, 1.62);
  g.add(doorHole);
  return attachLocalBuildingWithFallback('honai_papua', g);
}

function createHarborPier(
  woodMat: THREE.MeshStandardMaterial,
  xStart: number,
  zStart: number,
  dxStep: number,
  dzStep: number,
  steps: number,
  rotatePlank: boolean
): THREE.Group {
  const pier = new THREE.Group();
  for (let p = 0; p < steps; p++) {
    const px = xStart + p * dxStep;
    const pz = zStart + p * dzStep;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(rotatePlank ? 2.8 : 2.1, 0.18, rotatePlank ? 2.1 : 2.8),
      woodMat
    );
    plank.position.set(px, WATER_LEVEL_Y + 0.74, pz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    pier.add(plank);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 3.0, 7), woodMat);
    leg.position.set(px, WATER_LEVEL_Y - 0.55, pz);
    pier.add(leg);
  }
  return pier;
}

function createWoodenSignpost(
  barkTex: THREE.Texture,
  arms: Array<{ angleY: number; color: number }>
): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x5c3c22, roughness: 0.88 });
  const plankMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x8b5e34, roughness: 0.82 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.1, 8), postMat);
  post.position.y = 1.55;
  post.castShadow = true;
  g.add(post);

  arms.forEach((arm, idx) => {
    const holder = new THREE.Group();
    holder.position.y = 2.68 - idx * 0.44;
    holder.rotation.y = arm.angleY;
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 0.08), plankMat);
    board.position.x = 0.65;
    holder.add(board);
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.19, 0.34, 4),
      new THREE.MeshStandardMaterial({ color: arm.color, roughness: 0.6 })
    );
    tip.rotation.z = -Math.PI / 2;
    tip.position.x = 1.5;
    holder.add(tip);
    g.add(holder);
  });

  return g;
}

function createKapalPinisiShip(barkTex: THREE.Texture, rattanTex: THREE.Texture): THREE.Group {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x6b3519, roughness: 0.72 });
  const deckMat = new THREE.MeshStandardMaterial({ map: rattanTex, color: 0xa67440, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.88, side: THREE.DoubleSide });

  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 7.2, 8, 14), hullMat);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.15, 1.0, 0.58);
  hull.position.set(0, 0.25, 0);
  hull.castShadow = true;
  ship.add(hull);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 7.4), deckMat);
  deck.position.set(0, 0.68, 0.1);
  ship.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.95, 2.2), hullMat);
  cabin.position.set(0, 1.2, 2.35);
  ship.add(cabin);

  const foreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7.4, 8), mastMat);
  foreMast.position.set(0, 4.1, -1.35);
  ship.add(foreMast);

  const aftMast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 6.2, 8), mastMat);
  aftMast.position.set(0, 3.5, 1.45);
  ship.add(aftMast);

  const makeGaffSail = (width: number, height: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0, height);
    s.lineTo(width * 0.85, height * 0.82);
    s.lineTo(width, 0.2);
    s.closePath();
    return new THREE.ShapeGeometry(s, 6);
  };

  const mainSail = new THREE.Mesh(makeGaffSail(2.7, 4.8), sailMat);
  mainSail.position.set(0, 1.75, -1.35);
  mainSail.rotation.y = -Math.PI / 2 + 0.18;
  ship.add(mainSail);

  const mizzenSail = new THREE.Mesh(makeGaffSail(2.1, 3.8), sailMat);
  mizzenSail.position.set(0, 1.65, 1.45);
  mizzenSail.rotation.y = -Math.PI / 2 + 0.16;
  ship.add(mizzenSail);

  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 3.8, 8), mastMat);
  bowsprit.rotation.x = Math.PI / 2.25;
  bowsprit.position.set(0, 1.22, -4.8);
  ship.add(bowsprit);

  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0);
  jibShape.lineTo(0, 4.4);
  jibShape.lineTo(3.5, 0.35);
  jibShape.closePath();
  const jibSail = new THREE.Mesh(new THREE.ShapeGeometry(jibShape, 4), trimMat);
  jibSail.position.set(0, 1.45, -1.4);
  jibSail.rotation.y = Math.PI / 2;
  ship.add(jibSail);

  return ship;
}

export function createNusantaraWorldController(
  scene: THREE.Scene,
  textures: WorldTexturesBundle
): RealisticWorldController {
  const protectedTex = new Set<THREE.Texture>([
    textures.stonePathMap,
    textures.stonePathBump,
    textures.terrainDetailBump,
    textures.candiMap,
    textures.candiBump,
    textures.rattanMap,
    textures.barkMap,
    textures.palmBark.map,
    textures.palmBark.normalMap,
    textures.palmBark.roughnessMap,
    textures.palmBark.aoMap,
    textures.rainforestBark.map,
    textures.rainforestBark.normalMap,
    textures.rainforestBark.roughnessMap,
    textures.rainforestBark.aoMap,
    textures.rainforestFloor.map,
    textures.rainforestFloor.roughnessMap,
    textures.leafClusterMap,
    textures.fernFrondMap,
    textures.wildGrassMap,
    textures.pollenGlowMap
  ]);

  const activeLocationGroup = new THREE.Group();
  scene.add(activeLocationGroup);

  const windTimeUniform = { value: 0 };
  const sunDirUniform = { value: new THREE.Vector3(-0.22, 0.24, -0.94).normalize() };

  // Persistent Kapal Pinisi anchored at Bali harbor initially
  const startBali = getDestinationById('bali');
  const pinisiAnchorPos = new THREE.Vector3(startBali.harborBoatPosition[0], WATER_LEVEL_Y + 0.08, startBali.harborBoatPosition[1]);
  const pinisiShip = createKapalPinisiShip(textures.barkMap, textures.rattanMap);
  pinisiShip.position.copy(pinisiAnchorPos);
  scene.add(pinisiShip);

  // Persistent drifting Archipelago Clouds overhead
  const cloudSprites: THREE.Mesh[] = [];
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xfff5dc,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const cloudGeo = new THREE.PlaneGeometry(52, 22);
  for (let i = 0; i < 12; i++) {
    const cloud = new THREE.Mesh(cloudGeo, cloudMat);
    cloud.position.set(-1400 + i * 250, 95 + (i % 3) * 18, ((i % 4) - 1.5) * 280);
    cloud.rotation.x = Math.PI / 2;
    scene.add(cloud);
    cloudSprites.push(cloud);
  }

  let loadedLocation: IslandZoneId = 'bali';

  const controller: RealisticWorldController = {
    activeLocationGroup,
    pinisiShip,
    pinisiAnchorPos,
    candiPortalGlow: null,
    candiPortalLight: null,
    campFireLight: null,
    cloudSprites,
    smokePlumes: [],
    relicMeshes: new Map(),
    fruits: [],
    signposts: [],
    sunbeamShafts: [],
    valleyMistLayers: [],
    windTimeUniform,
    sunDirUniform,
    pollenPoints: null,
    pollenBasePositions: null,
    getLoadedLocation: () => loadedLocation,
    loadLocation: (locId, relicStates) => {
      loadedLocation = locId;
      setActiveTerrainLocation(locId);

      // Cleanly dispose previous location meshes so mobile & VR stay ultra-lightweight
      while (activeLocationGroup.children.length > 0) {
        const child = activeLocationGroup.children[0];
        activeLocationGroup.remove(child);
        disposeObjectTree(child, protectedTex);
      }

      controller.candiPortalGlow = null;
      controller.candiPortalLight = null;
      controller.campFireLight = null;
      controller.smokePlumes = [];
      controller.relicMeshes.clear();
      controller.fruits = [];
      controller.signposts = [];
      controller.sunbeamShafts = [];
      controller.valleyMistLayers = [];
      controller.pollenPoints = null;
      controller.pollenBasePositions = null;

      const dest = getDestinationById(locId);
      const originX = dest.position[0];
      const originZ = dest.position[1];
      activeLocationGroup.position.set(originX, 0, originZ);

      // 1. Mount High-Detail 240x240 Local Terrain Mesh
      const localTerrain = createActiveLocationTerrainMesh(
        locId,
        textures.terrainDetailBump,
        textures.rainforestFloor
      );
      activeLocationGroup.add(localTerrain);

      // Shared materials for this location
      const pierWoodMat = new THREE.MeshStandardMaterial({ map: textures.barkMap, color: 0x6b4726, roughness: 0.88 });
      const barkMat = new THREE.MeshStandardMaterial({ map: textures.barkMap, color: 0x5c3e25, roughness: 0.88 });
      const rainforestBarkMat = new THREE.MeshStandardMaterial({
        map: textures.rainforestBark.map,
        normalMap: textures.rainforestBark.normalMap,
        normalScale: new THREE.Vector2(1.45, 1.45),
        roughnessMap: textures.rainforestBark.roughnessMap,
        roughness: 1.0,
        aoMap: textures.rainforestBark.aoMap,
        aoMapIntensity: 0.9,
        color: 0xffffff
      });

      const palmFrondMat = new THREE.MeshStandardMaterial({
        color: 0x3b7a22,
        roughness: 0.56,
        side: THREE.DoubleSide
      });
      applyFoliageWindAndSSS(palmFrondMat, windTimeUniform, sunDirUniform, 0.2, 2.4, 0.0, new THREE.Color(0x84cc16));

      const canopySprayGeo = createLeafSprayClusterGeometry(2.35);
      const canopyLeafMat = new THREE.MeshStandardMaterial({
        map: textures.leafClusterMap,
        alphaTest: 0.34,
        roughness: 0.62,
        side: THREE.DoubleSide,
        color: 0xffffff
      });
      applyFoliageWindAndSSS(canopyLeafMat, windTimeUniform, sunDirUniform, 0.16, 3.6, 1.2, new THREE.Color(0x65a30d));

      const fernGeo = createArchingFernClumpGeometry();
      const fernMat = new THREE.MeshStandardMaterial({
        map: textures.fernFrondMap,
        alphaTest: 0.34,
        roughness: 0.56,
        side: THREE.DoubleSide,
        color: 0xffffff
      });
      applyFoliageWindAndSSS(fernMat, windTimeUniform, sunDirUniform, 0.13, 1.05, 0.05, new THREE.Color(0x84cc16));

      const grassGeo = createWildGrassTuftGeometry();
      const grassMat = new THREE.MeshStandardMaterial({
        map: textures.wildGrassMap,
        alphaTest: 0.32,
        roughness: 0.68,
        side: THREE.DoubleSide,
        color: locId === 'ntt' ? 0xc29b48 : 0xffffff
      });
      applyFoliageWindAndSSS(grassMat, windTimeUniform, sunDirUniform, 0.11, 0.78, 0.02, new THREE.Color(0xa3e635));

      const dummy = new THREE.Object3D();

      const addInstancedGrass = (coords: Array<[number, number, number]>) => {
        if (coords.length === 0) return;
        const inst = new THREE.InstancedMesh(grassGeo, grassMat, coords.length);
        coords.forEach(([lx, lz, sc], idx) => {
          const ly = getLocationLocalHeightAt(locId, lx, lz);
          dummy.position.set(lx, ly - 0.04, lz);
          dummy.rotation.set(0, idx * 1.1, 0);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        activeLocationGroup.add(inst);
      };

      const addInstancedFerns = (coords: Array<[number, number, number]>) => {
        if (coords.length === 0) return;
        const inst = new THREE.InstancedMesh(fernGeo, fernMat, coords.length);
        coords.forEach(([lx, lz, sc], idx) => {
          const ly = getLocationLocalHeightAt(locId, lx, lz);
          dummy.position.set(lx, ly - 0.05, lz);
          dummy.rotation.set(0, idx * 1.7, 0);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        activeLocationGroup.add(inst);
      };

      const addLocalFruit = (
        id: string,
        fruitType: keyof FruitBasketCounts,
        label: string,
        lx: number,
        lz: number
      ) => {
        const ly = getLocationLocalHeightAt(locId, lx, lz);
        if (ly < WATER_LEVEL_Y + 0.3) return;
        const { hostGroup, pickableMesh, pickOffsetY } = createRealisticFruitStation(fruitType, barkMat);
        hostGroup.position.set(lx, ly, lz);
        activeLocationGroup.add(hostGroup);
        controller.fruits.push({
          id,
          fruitType,
          label,
          zone: locId,
          position: new THREE.Vector3(originX + lx, ly + pickOffsetY, originZ + lz),
          mesh: pickableMesh,
          collected: false
        });
      };

      const addLocalSignpost = (
        id: string,
        title: string,
        lx: number,
        lz: number,
        arms: Array<{ angleY: number; color: number }>
      ) => {
        const ly = getLocationLocalHeightAt(locId, lx, lz);
        const mesh = createWoodenSignpost(textures.barkMap, arms);
        mesh.position.set(lx, ly, lz);
        activeLocationGroup.add(mesh);
        controller.signposts.push({
          id,
          title,
          zone: locId,
          position: new THREE.Vector3(originX + lx, ly, originZ + lz),
          mesh
        });
      };

      // Subtle Landing Strip beacon markers for Pesawat Perintis Nusantara at every island
      const airLx = dest.airstripPosition[0] - originX;
      const airLz = dest.airstripPosition[1] - originZ;
      const airY = Math.max(WATER_LEVEL_Y + 0.25, getLocationLocalHeightAt(locId, airLx, airLz));
      const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
      const padMesh = new THREE.Mesh(new THREE.BoxGeometry(10, 0.14, 18), padMat);
      padMesh.position.set(airLx, airY + 0.04, airLz);
      padMesh.receiveShadow = true;
      activeLocationGroup.add(padMesh);
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      for (const [bx, bz] of [[-4.8, -8.5], [4.8, -8.5], [-4.8, 8.5], [4.8, 8.5]]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 6), beaconMat);
        b.position.set(airLx + bx, airY + 0.28, airLz + bz);
        activeLocationGroup.add(b);
      }

      const addSunbeamShafts = (coords: Array<[number, number]>, tint = 0xfff1ba) => {
        const beamMat = createVolumetricSunbeamMaterial(windTimeUniform);
        beamMat.uniforms.uColor.value.setHex(tint);
        coords.forEach(([sx, sz]) => {
          const sy = getLocationLocalHeightAt(locId, sx, sz);
          if (sy < WATER_LEVEL_Y + 0.4) return;
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 4.1, 24, 12, 1, true), beamMat);
          shaft.position.set(sx, sy + 11, sz);
          shaft.rotation.z = -0.24;
          activeLocationGroup.add(shaft);
          controller.sunbeamShafts.push(shaft);
        });
      };

      const addForestPollen = (centerLx: number, centerLz: number, spreadX: number, spreadZ: number, count = 160) => {
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          const px = centerLx + (Math.sin(i * 12.9898) * 0.5) * spreadX * 2;
          const pz = centerLz + (Math.cos(i * 78.233) * 0.5) * spreadZ * 2;
          const gy = Math.max(WATER_LEVEL_Y + 1.0, getLocationLocalHeightAt(locId, px, pz));
          positions[i * 3] = px;
          positions[i * 3 + 1] = gy + 1.2 + (i % 9) * 1.1;
          positions[i * 3 + 2] = pz;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
          map: textures.pollenGlowMap,
          size: 0.42,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          color: 0xfef3c7
        });
        const points = new THREE.Points(geo, mat);
        activeLocationGroup.add(points);
        controller.pollenPoints = points;
        controller.pollenBasePositions = new Float32Array(positions);
      };

      // =======================================================================
      // BUILD LOCATION-SPECIFIC LANDMARKS, VEGETATION & CLIMATE
      // =======================================================================
      if (locId === 'bali') {
        // 1. Candi Bentar Lempuyang at local (0, 0)
        const candi = createCandiBentarGateway(textures.candiMap, textures.candiBump);
        candi.group.position.set(0, getLocationLocalHeightAt('bali', 0, 0), 0);
        activeLocationGroup.add(candi.group);
        controller.candiPortalGlow = candi.portalGlow;
        controller.candiPortalLight = candi.portalLight;

        // Cobblestone path steps leading toward Pier & Jatiluwih
        const pathStoneMat = new THREE.MeshStandardMaterial({
          map: textures.stonePathMap,
          bumpMap: textures.stonePathBump,
          bumpScale: 0.04,
          roughness: 0.72
        });
        for (let z = -12; z <= 64; z += 3.2) {
          const px = getBaliStonePathLocalX(z);
          const py = getLocationLocalHeightAt('bali', px, z);
          const slab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 2.8), pathStoneMat);
          slab.position.set(px, py + 0.04, z);
          slab.receiveShadow = true;
          activeLocationGroup.add(slab);
        }

        // Jatiluwih Rice Terrace Balinese Subak Huts & Tropical Palms
        for (const [hx, hz, rot] of [[-28, -4, 0.6], [-48, 12, 0.4], [14, 22, -0.5]]) {
          const hut = createWoodenBaleHut(textures.rattanMap, textures.barkMap);
          hut.position.set(hx, getLocationLocalHeightAt('bali', hx, hz), hz);
          hut.rotation.y = rot;
          activeLocationGroup.add(hut);
        }
        for (let i = 0; i < 20; i++) {
          const px = -55 + ((i * 23) % 108);
          const pz = -28 + ((i * 19) % 88);
          if (Math.hypot(px, pz) < 12) continue;
          const py = getLocationLocalHeightAt('bali', px, pz);
          if (py > WATER_LEVEL_Y + 0.4 && py < 12) {
            const palm = createPalmTreeGroup(textures.palmBark, palmFrondMat, i + 7);
            palm.position.set(px, py, pz);
            activeLocationGroup.add(palm);
          }
        }
        activeLocationGroup.add(createHarborPier(pierWoodMat, 0, 64, 0, 2.6, 7, true));

        // Hutan Tropis Lereng Gunung Agung & Rimba Jatiluwih
        for (let i = 0; i < 24; i++) {
          const onEastSlope = i % 2 === 0;
          const tx = onEastSlope ? 28 + ((i * 17) % 38) : -68 + ((i * 19) % 36);
          const tz = onEastSlope ? -32 + ((i * 23) % 42) : -38 + ((i * 21) % 44);
          if (Math.hypot(tx - airLx, tz - airLz) < 14) continue;
          if (Math.hypot(tx - 36, tz + 42) < 12) continue;
          const ty = getLocationLocalHeightAt('bali', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.65 && ty < 17) {
            const tree = i % 3 === 0
              ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 7)
              : createGiantMerantiTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 13);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        const baliFernPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 120; i++) {
          const fx = (i % 2 === 0 ? 1 : -1) * (24 + ((i * 13) % 40));
          const fz = -34 + ((i * 17) % 48);
          if (Math.hypot(fx - airLx, fz - airLz) > 12 && getLocationLocalHeightAt('bali', fx, fz) > WATER_LEVEL_Y + 0.8) {
            baliFernPts.push([fx, fz, 0.85 + (i % 3) * 0.18]);
          }
        }
        addInstancedFerns(baliFernPts);
        addSunbeamShafts([[34, -8], [-44, -14], [18, -20]]);
        addForestPollen(12, -8, 48, 34, 140);

        // Grass tufts along Jatiluwih & path borders
        const grassPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 130; i++) {
          const gx = -56 + Math.sin(i * 2.7) * 48;
          const gz = 8 + Math.cos(i * 1.9) * 42;
          if (getLocationLocalHeightAt('bali', gx, gz) > WATER_LEVEL_Y + 0.6) {
            grassPts.push([gx, gz, 0.8 + (i % 4) * 0.16]);
          }
        }
        addInstancedGrass(grassPts);
        addLocalFruit('bali_pisang', 'pisang', 'Pisang Raja Bali', -18, 12);
        addLocalFruit('bali_salak', 'salak', 'Salak Bali Karangasem', 12, 16);
        addLocalFruit('bali_manggis', 'manggis', 'Manggis Jatiluwih', -34, 8);
        addLocalSignpost('sign_bali', 'Pura Lempuyang · Jatiluwih · Hutan Bali', 6, 14, [
          { angleY: 0, color: 0xfbbf24 },
          { angleY: Math.PI, color: 0x22d3ee }
        ]);
      } else if (locId === 'sumatera_utara') {
        // Danau Toba shimmering caldera water inside the crater basin (-14, -6)
        const tobaWater = new THREE.Mesh(
          new THREE.CircleGeometry(33, 36),
          new THREE.MeshStandardMaterial({
            color: 0x0284c7,
            roughness: 0.18,
            metalness: 0.18,
            transparent: true,
            opacity: 0.88
          })
        );
        tobaWater.rotation.x = -Math.PI / 2;
        tobaWater.position.set(-14, DANAU_TOBA_WATER_Y, -6);
        activeLocationGroup.add(tobaWater);

        // Wooden Causeway Bridge linking shore (18, 2) -> Pulau Samosir (-4, -2)
        for (let x = -4; x <= 18; x += 2.2) {
          const plank = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 3.0), pierWoodMat);
          plank.position.set(x, DANAU_TOBA_WATER_Y + 0.45, 2);
          plank.receiveShadow = true;
          activeLocationGroup.add(plank);
          const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.5, 6), pierWoodMat);
          piling.position.set(x, DANAU_TOBA_WATER_Y - 1.2, 2);
          activeLocationGroup.add(piling);
        }

        // Batak Rumah Bolon Traditional Houses (East village & Pulau Samosir)
        for (const [rx, rz, rot] of [[44, 18, -0.9], [36, 30, -0.6], [-12, -8, 1.2]]) {
          const bolon = createRumahBolon(textures.barkMap, textures.rattanMap);
          bolon.position.set(rx, getLocationLocalHeightAt('sumatera_utara', rx, rz), rz);
          bolon.rotation.y = rot;
          activeLocationGroup.add(bolon);
        }

        // Dense Bukit Barisan Meranti & Banyan Rainforest (East & West ridges + Samosir)
        for (let i = 0; i < 28; i++) {
          const tx = i < 18 ? 16 + ((i * 19) % 54) : i < 24 ? -72 + (((i - 18) * 13) % 24) : -24 + ((i - 24) * 5);
          const tz = i < 18 ? -42 + ((i * 29) % 82) : i < 24 ? -34 + (((i - 18) * 17) % 64) : -18 + (i % 2) * 5;
          if (Math.hypot(tx - 44, tz - 25) < 16 || Math.hypot(tx - airLx, tz - airLz) < 14) continue;
          const ty = getLocationLocalHeightAt('sumatera_utara', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.65) {
            const tree = i % 3 === 0
              ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 11)
              : createGiantMerantiTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 5);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        activeLocationGroup.add(createHarborPier(pierWoodMat, 64, 36, 2.5, 0, 7, false));

        // Sunbeams, Forest Pollen & Danau Toba Morning Mist
        addSunbeamShafts([[30, 10], [22, -18], [-10, -4], [-58, 4]]);
        addForestPollen(26, -6, 44, 40, 170);

        const mistTex = createSoftMistTexture();
        const mistMat = new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
        for (let m = 0; m < 4; m++) {
          const mist = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), mistMat);
          mist.rotation.x = -Math.PI / 2;
          mist.position.set(-14 + (m - 1.5) * 14, DANAU_TOBA_WATER_Y + 1.2 + m * 0.6, -6);
          activeLocationGroup.add(mist);
          controller.valleyMistLayers.push(mist);
        }

        const fernPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 150; i++) {
          const fx = i < 110 ? 16 + ((i * 13) % 52) : -70 + ((i * 11) % 24);
          const fz = -36 + ((i * 17) % 76);
          if (Math.hypot(fx - 44, fz - 25) > 13 && getLocationLocalHeightAt('sumatera_utara', fx, fz) > WATER_LEVEL_Y + 0.8) {
            fernPts.push([fx, fz, 0.85 + (i % 3) * 0.2]);
          }
        }
        addInstancedFerns(fernPts);
        addLocalFruit('sumut_durian', 'durian', 'Durian Sumatera', 34, 12);
        addLocalFruit('sumut_pisang', 'pisang', 'Pisang Barisan', 52, 24);
        addLocalSignpost('sign_sumut', 'Danau Toba · Pulau Samosir · Rumah Bolon', 46, 22, [
          { angleY: Math.PI, color: 0x10b981 },
          { angleY: 0, color: 0x38bdf8 }
        ]);
      } else if (locId === 'jawa_tengah') {
        // Candi Borobudur Stepped Andesite Monument at (0, -6)
        const borobudur = createBorobudurMonument(textures.candiMap, textures.candiBump);
        borobudur.position.set(0, getLocationLocalHeightAt('jawa_tengah', 0, -6) - 0.1, -6);
        activeLocationGroup.add(borobudur);

        // Gunung Merapi volcanic smoke plumes at (-42, -52)
        const merapiY = getLocationLocalHeightAt('jawa_tengah', -42, -52);
        const smokeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.34, depthWrite: false });
        for (let p = 0; p < 5; p++) {
          const plume = new THREE.Mesh(new THREE.DodecahedronGeometry(3.5 + p * 0.9, 1), smokeMat);
          plume.position.set(-42 + p * 0.5, merapiY + 4 + p * 4.2, -52);
          activeLocationGroup.add(plume);
          controller.smokePlumes.push(plume);
        }

        // Kedu Sawah huts & palm avenues
        for (const [hx, hz] of [[24, 24], [-22, 28]]) {
          const hut = createWoodenBaleHut(textures.rattanMap, textures.barkMap);
          hut.position.set(hx, getLocationLocalHeightAt('jawa_tengah', hx, hz), hz);
          activeLocationGroup.add(hut);
        }
        for (let i = 0; i < 14; i++) {
          const px = (i % 2 === 0 ? -1 : 1) * (15 + (i % 4) * 9);
          const pz = -18 + i * 5.2;
          if (Math.hypot(px, pz - 32) < 16) continue;
          const py = getLocationLocalHeightAt('jawa_tengah', px, pz);
          if (py > WATER_LEVEL_Y + 0.6 && py < 9) {
            const palm = createPalmTreeGroup(textures.palmBark, palmFrondMat, i + 19);
            palm.position.set(px, py, pz);
            activeLocationGroup.add(palm);
          }
        }

        // Hutan Kedu & Lereng Merapi (Meranti, Beringin & Cemara Gunung)
        for (let i = 0; i < 24; i++) {
          const onWest = i % 2 === 0;
          const tx = onWest ? -68 + ((i * 19) % 44) : 26 + ((i * 17) % 40);
          const tz = onWest ? -32 + ((i * 23) % 52) : -40 + ((i * 21) % 54);
          if (Math.hypot(tx, tz + 6) < 22 || Math.hypot(tx + 42, tz + 52) < 16 || Math.hypot(tx - airLx, tz - airLz) < 14) continue;
          const ty = getLocationLocalHeightAt('jawa_tengah', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.65) {
            const tree = i % 4 === 0
              ? createHighlandCemaraTree(barkMat, windTimeUniform, sunDirUniform, i + 12)
              : i % 3 === 0
                ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 27)
                : createGiantMerantiTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 9);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        const jatengFernPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 120; i++) {
          const fx = (i % 2 === 0 ? -1 : 1) * (24 + ((i * 13) % 40));
          const fz = -36 + ((i * 19) % 54);
          if (Math.hypot(fx, fz + 6) > 20 && getLocationLocalHeightAt('jawa_tengah', fx, fz) > WATER_LEVEL_Y + 0.8) {
            jatengFernPts.push([fx, fz, 0.85 + (i % 3) * 0.18]);
          }
        }
        addInstancedFerns(jatengFernPts);
        addSunbeamShafts([[36, -12], [-34, -8]]);
        addForestPollen(0, -10, 56, 36, 130);

        activeLocationGroup.add(createHarborPier(pierWoodMat, 0, 66, 0, 2.5, 7, true));
        addLocalFruit('jateng_mangga', 'mangga', 'Mangga Candi Kedu', 16, 26);
        addLocalFruit('jateng_nangka', 'nangka', 'Nangka Lembah Merapi', -16, 28);
        addLocalSignpost('sign_jateng', 'Candi Borobudur · Gunung Merapi · Sawah Kedu', 6, 28, [
          { angleY: Math.PI / 2, color: 0xa855f7 },
          { angleY: -Math.PI / 2, color: 0x38bdf8 }
        ]);
      } else if (locId === 'jawa_timur') {
        // Gunung Bromo crater smoke & magma glow (-26, -6)
        const bromoMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.34, depthWrite: false });
        const bCraterY = getLocationLocalHeightAt('jawa_timur', -26, -6);
        for (let p = 0; p < 5; p++) {
          const plume = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4 + p * 0.85, 1), bromoMat);
          plume.position.set(-26 + p * 0.4, bCraterY + 6 + p * 3.8, -6);
          activeLocationGroup.add(plume);
          controller.smokePlumes.push(plume);
        }
        const craterLight = new THREE.PointLight(0xf97316, 4.2, 42);
        craterLight.position.set(-26, bCraterY + 4, -6);
        activeLocationGroup.add(craterLight);

        // Tengger Camp & Pura Poten Shrine + Campfire at (38, 18)
        const shrine = createCandiBentarGateway(textures.candiMap, textures.candiBump);
        shrine.group.scale.setScalar(0.68);
        shrine.group.position.set(18, getLocationLocalHeightAt('jawa_timur', 18, 14), 14);
        activeLocationGroup.add(shrine.group);

        const campHut = createWoodenBaleHut(textures.rattanMap, textures.barkMap);
        campHut.position.set(44, getLocationLocalHeightAt('jawa_timur', 44, 16), 16);
        activeLocationGroup.add(campHut);

        const fireBase = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 0.75, 7),
          new THREE.MeshBasicMaterial({ color: 0xf97316 })
        );
        const fireY = getLocationLocalHeightAt('jawa_timur', 40, 20);
        fireBase.position.set(40, fireY + 0.35, 20);
        activeLocationGroup.add(fireBase);
        const fireLight = new THREE.PointLight(0xfb923c, 2.8, 18);
        fireLight.position.set(40, fireY + 1.1, 20);
        activeLocationGroup.add(fireLight);
        controller.campFireLight = fireLight;

        // Hutan Cemara Gunung Tengger along outer caldera rim (keeping Lautan Pasir clear)
        for (let i = 0; i < 26; i++) {
          const onEastRim = i < 16;
          const tx = onEastRim ? 26 + ((i * 15) % 44) : -70 + (((i - 16) * 14) % 30);
          const tz = onEastRim ? -48 + ((i * 17) % 48) : 14 + (((i - 16) * 13) % 40);
          if (Math.hypot(tx - airLx, tz - airLz) < 14 || Math.hypot(tx - 44, tz - 18) < 16) continue;
          const ty = getLocationLocalHeightAt('jawa_timur', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.8) {
            const tree = i % 6 === 0
              ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 21)
              : createHighlandCemaraTree(barkMat, windTimeUniform, sunDirUniform, i + 3);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        const jatimGrassPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 110; i++) {
          const gx = i < 70 ? 24 + ((i * 13) % 46) : -68 + ((i * 11) % 32);
          const gz = i < 70 ? -46 + ((i * 17) % 78) : 12 + ((i * 13) % 44);
          if (getLocationLocalHeightAt('jawa_timur', gx, gz) > WATER_LEVEL_Y + 0.9) {
            jatimGrassPts.push([gx, gz, 0.75 + (i % 3) * 0.18]);
          }
        }
        addInstancedGrass(jatimGrassPts);
        addSunbeamShafts([[42, -22], [-54, 28]]);

        // Morning Tengger mist layers hovering over Lautan Pasir
        const mistTex = createSoftMistTexture();
        const mistMat = new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.46, depthWrite: false, side: THREE.DoubleSide });
        for (let m = 0; m < 4; m++) {
          const mist = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), mistMat);
          mist.rotation.x = -Math.PI / 2;
          mist.position.set(-8 + m * 14, 3.8 + m * 0.45, 6);
          activeLocationGroup.add(mist);
          controller.valleyMistLayers.push(mist);
        }

        activeLocationGroup.add(createHarborPier(pierWoodMat, 58, -58, 0, -2.5, 7, true));
        addLocalFruit('jatim_mangga', 'mangga', 'Mangga Probolinggo', 36, 26);
        addLocalSignpost('sign_jatim', 'Kaldera Gunung Bromo & Hutan Cemara', 38, 18, [
          { angleY: Math.PI, color: 0xfb923c }
        ]);
      } else if (locId === 'ntt') {
        // Pulau Padar & Komodo dry savanna boulders + Acacia/Cendana Forest + Lontar palms + lookout shelter
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 });
        for (let r = 0; r < 18; r++) {
          const rx = -52 + ((r * 21) % 104);
          const rz = -42 + ((r * 17) % 86);
          if (Math.hypot(rx + 20, rz - 30) < 16 || Math.hypot(rx - 14, rz - 30) < 14) continue;
          const ry = getLocationLocalHeightAt('ntt', rx, rz);
          if (ry > WATER_LEVEL_Y + 0.8) {
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (r % 3) * 0.65, 0), rockMat);
            rock.scale.set(1.3, 0.75, 1.1);
            rock.position.set(rx, ry + 0.25, rz);
            rock.castShadow = true;
            activeLocationGroup.add(rock);
          }
        }
        for (let i = 0; i < 20; i++) {
          const tx = -54 + ((i * 23) % 108);
          const tz = -34 + ((i * 19) % 52);
          if (Math.hypot(tx - airLx, tz - airLz) < 14 || Math.hypot(tx - 4, tz + 8) < 10) continue;
          const ty = getLocationLocalHeightAt('ntt', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.8 && ty < 15) {
            const acacia = createSavannaAcaciaTree(barkMat, canopyLeafMat, canopySprayGeo, i + 5);
            acacia.position.set(tx, ty, tz);
            activeLocationGroup.add(acacia);
          }
        }
        for (let p = 0; p < 11; p++) {
          const px = -46 + ((p * 27) % 92);
          const pz = -20 + ((p * 19) % 44);
          const py = getLocationLocalHeightAt('ntt', px, pz);
          if (py > WATER_LEVEL_Y + 0.8 && py < 12) {
            const palm = createPalmTreeGroup(textures.palmBark, palmFrondMat, p + 31);
            palm.position.set(px, py, pz);
            activeLocationGroup.add(palm);
          }
        }
        const shelter = createWoodenBaleHut(textures.rattanMap, textures.barkMap);
        shelter.position.set(4, getLocationLocalHeightAt('ntt', 4, -8), -8);
        activeLocationGroup.add(shelter);

        // Dry savanna grass tufts
        const savPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 150; i++) {
          const gx = -54 + ((i * 19) % 108);
          const gz = -36 + ((i * 23) % 72);
          if (getLocationLocalHeightAt('ntt', gx, gz) > WATER_LEVEL_Y + 0.9) savPts.push([gx, gz, 0.8 + (i % 3) * 0.2]);
        }
        addInstancedGrass(savPts);
        activeLocationGroup.add(createHarborPier(pierWoodMat, -68, 54, 0, 2.5, 7, true));
        addLocalFruit('ntt_pisang', 'pisang', 'Pisang Kepok Flores', -20, 30);
        addLocalSignpost('sign_ntt', 'Pulau Padar · Savana & Habitat Komodo NTT', -18, 28, [
          { angleY: 0.7, color: 0xeab308 }
        ]);
      } else if (locId === 'kalimantan') {
        // Traditional Wooden Bridge spanning Sungai Kapuas at local z = -10
        const riverX = getKalimantanRiverLocalX(KALIMANTAN_BRIDGE_LOCAL_Z);
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          const bx = riverX - 16.5 + t * 33;
          const archT = Math.max(0, 1 - Math.pow(Math.abs(bx - riverX) / 16.5, 2));
          const by = KALIMANTAN_BRIDGE_DECK_Y + archT * 1.15;
          const plank = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 5.2), pierWoodMat);
          plank.position.set(bx, by - 0.1, KALIMANTAN_BRIDGE_LOCAL_Z);
          plank.castShadow = true;
          activeLocationGroup.add(plank);
          if (i % 4 === 0) {
            for (const s of [-1, 1]) {
              const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.8, 6), barkMat);
              post.position.set(bx, by - 1.8, KALIMANTAN_BRIDGE_LOCAL_Z + s * 2.4);
              activeLocationGroup.add(post);
            }
          }
        }

        // Dayak Rumah Panjang (Betang) on Western Riverbank (-28, -16)
        const betang = createRumahPanjang(textures.barkMap, textures.rattanMap);
        betang.position.set(-28, getLocationLocalHeightAt('kalimantan', -28, -16), -16);
        betang.rotation.y = 0.25;
        activeLocationGroup.add(betang);

        // Dense Equatorial Meranti & Banyan Rainforest
        for (let i = 0; i < 32; i++) {
          const tx = -66 + ((i * 29) % 132);
          const tz = -58 + ((i * 23) % 116);
          if (
            Math.abs(tx - getKalimantanRiverLocalX(tz)) < 16 ||
            Math.hypot(tx + 28, tz + 16) < 16 ||
            Math.hypot(tx - 36, tz - 24) < 16 ||
            Math.hypot(tx - airLx, tz - airLz) < 14
          ) continue;
          const ty = getLocationLocalHeightAt('kalimantan', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.8) {
            const tree = i % 3 === 0
              ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 41)
              : createGiantMerantiTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 17);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        const fernPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 160; i++) {
          const fx = -58 + ((i * 19) % 116);
          const fz = -48 + ((i * 17) % 98);
          if (
            Math.abs(fx - getKalimantanRiverLocalX(fz)) > 15 &&
            Math.hypot(fx - 36, fz - 24) > 12 &&
            getLocationLocalHeightAt('kalimantan', fx, fz) > WATER_LEVEL_Y + 0.9
          ) {
            fernPts.push([fx, fz, 0.9 + (i % 3) * 0.2]);
          }
        }
        addInstancedFerns(fernPts);
        addSunbeamShafts([[22, -6], [-26, 12], [28, -28]]);
        addForestPollen(0, -4, 52, 42, 180);

        activeLocationGroup.add(createHarborPier(pierWoodMat, 0, 62, 0, 2.5, 7, true));
        addLocalFruit('kal_rambutan', 'rambutan', 'Rambutan Kapuas', 26, 22);
        addLocalFruit('kal_durian', 'durian', 'Durian Kalimantan', -20, -28);
        addLocalSignpost('sign_kal', 'Sungai Kapuas · Jembatan Kayu · Rimba Borneo', 24, 10, [
          { angleY: Math.PI, color: 0x84cc16 }
        ]);
      } else if (locId === 'sulawesi_selatan') {
        // Tana Toraja Village: Row of Iconic Curved-Roof Rumah Tongkonan!
        for (const [tx, tz, rot] of [[-10, 4, 0.15], [0, 0, 0], [10, 4, -0.15], [-16, 18, 0.9]]) {
          const tongkonan = createRumahTongkonan(textures.barkMap, textures.rattanMap);
          tongkonan.position.set(tx, getLocationLocalHeightAt('sulawesi_selatan', tx, tz), tz);
          tongkonan.rotation.y = rot;
          activeLocationGroup.add(tongkonan);
        }
        for (let i = 0; i < 24; i++) {
          const tx = -58 + ((i * 23) % 116);
          const tz = -52 + ((i * 29) % 102);
          if (Math.hypot(tx, tz - 16) < 25 || Math.hypot(tx - airLx, tz - airLz) < 14) continue;
          const ty = getLocationLocalHeightAt('sulawesi_selatan', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.8) {
            const tree = i % 3 === 0
              ? createHighlandCemaraTree(barkMat, windTimeUniform, sunDirUniform, i + 30)
              : i % 5 === 0
                ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 40)
                : createGiantMerantiTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 53);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        const sulselFernPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 120; i++) {
          const fx = -54 + ((i * 17) % 108);
          const fz = -46 + ((i * 21) % 92);
          if (Math.hypot(fx, fz - 16) > 22 && getLocationLocalHeightAt('sulawesi_selatan', fx, fz) > WATER_LEVEL_Y + 0.8) {
            sulselFernPts.push([fx, fz, 0.85 + (i % 3) * 0.2]);
          }
        }
        addInstancedFerns(sulselFernPts);
        addSunbeamShafts([[-28, -16], [28, -12]]);
        addForestPollen(0, -14, 48, 36, 140);

        activeLocationGroup.add(createHarborPier(pierWoodMat, -56, 62, -2.5, 0, 7, false));
        addLocalFruit('sulsel_nangka', 'nangka', 'Nangka Pegunungan Toraja', 14, 24);
        addLocalSignpost('sign_sulsel', 'Tana Toraja · Tongkonan & Hutan Pegunungan', 4, 26, [
          { angleY: Math.PI / 2, color: 0xf43f5e }
        ]);
      } else if (locId === 'maluku') {
        // Banda Neira Stone Fort Bastion & Kebun Pala (Nutmeg Grove)
        const fortMat = new THREE.MeshStandardMaterial({ map: textures.candiMap, color: 0x9ca3af, roughness: 0.82 });
        const fortWall = new THREE.Mesh(new THREE.BoxGeometry(11, 4.2, 11), fortMat);
        const fortY = getLocationLocalHeightAt('maluku', -24, 26);
        fortWall.position.set(-24, fortY + 2.0, 26);
        fortWall.castShadow = true;
        activeLocationGroup.add(fortWall);
        for (const [bx, bz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 5.4, 8), fortMat);
          turret.position.set(-24 + bx, fortY + 2.6, 26 + bz);
          activeLocationGroup.add(turret);
        }

        // Gunung Api Banda across the strait crater smoke at (36, -24)
        const apiY = getLocationLocalHeightAt('maluku', 36, -24);
        const apiSmokeMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.3, depthWrite: false });
        for (let p = 0; p < 4; p++) {
          const plume = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + p * 0.8, 1), apiSmokeMat);
          plume.position.set(36 + p * 0.5, apiY + 5 + p * 4, -24);
          activeLocationGroup.add(plume);
          controller.smokePlumes.push(plume);
        }

        // Kebun Pala (Nutmeg Plantation Trees with fragrant golden-crimson pods)
        const nutmegLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
        const nutmegPodMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.3, clearcoat: 0.3 });
        for (let i = 0; i < 12; i++) {
          const nx = -48 + (i % 4) * 10;
          const nz = -4 + Math.floor(i / 4) * 10;
          const ny = getLocationLocalHeightAt('maluku', nx, nz);
          if (ny < WATER_LEVEL_Y + 0.7) continue;
          const pTree = new THREE.Group();
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 3.6, 7), barkMat);
          tr.position.y = 1.8;
          const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 1), nutmegLeafMat);
          cr.position.y = 3.9;
          pTree.add(tr, cr);
          for (let k = 0; k < 4; k++) {
            const pod = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), nutmegPodMat);
            const a = k * 1.6;
            pod.position.set(Math.cos(a) * 1.3, 3.3, Math.sin(a) * 1.3);
            pTree.add(pod);
          }
          pTree.position.set(nx, ny, nz);
          activeLocationGroup.add(pTree);
        }

        // Hutan Tropis Kenari & Pesisir Kepulauan Banda
        for (let i = 0; i < 18; i++) {
          const tx = -62 + ((i * 19) % 58);
          const tz = -18 + ((i * 23) % 66);
          if (
            Math.hypot(tx + 24, tz - 26) < 16 ||
            Math.hypot(tx - airLx, tz - airLz) < 13 ||
            (tx >= -50 && tx <= -16 && tz >= -6 && tz <= 18)
          ) continue;
          const ty = getLocationLocalHeightAt('maluku', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.75) {
            const tree = i % 3 === 0
              ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 18)
              : i % 4 === 0
                ? createPalmTreeGroup(textures.palmBark, palmFrondMat, i + 25)
                : createGiantMerantiTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 11);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        const malukuFernPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 100; i++) {
          const fx = -58 + ((i * 13) % 52);
          const fz = -14 + ((i * 17) % 58);
          if (Math.hypot(fx + 24, fz - 26) > 13 && getLocationLocalHeightAt('maluku', fx, fz) > WATER_LEVEL_Y + 0.75) {
            malukuFernPts.push([fx, fz, 0.85 + (i % 3) * 0.2]);
          }
        }
        addInstancedFerns(malukuFernPts);
        addSunbeamShafts([[-42, 4], [-14, 12]]);
        addForestPollen(-30, 10, 30, 28, 120);

        activeLocationGroup.add(createHarborPier(pierWoodMat, -52, 56, -2.5, 0, 7, false));
        addLocalFruit('maluku_manggis', 'manggis', 'Buah Pala & Manggis Banda', -34, 14);
        addLocalSignpost('sign_maluku', 'Banda Neira · Gunung Api · Kebun Pala', -20, 20, [
          { angleY: -0.7, color: 0xec4899 }
        ]);
      } else if (locId === 'papua') {
        // 1. West Lagoon: Raja Ampat Coconut Palms & Coral Reefs (-86..-40)
        for (const [px, pz, s] of [[-74, -22, 1], [-52, -38, 2], [-58, 22, 3], [-86, 12, 4]]) {
          const py = getLocationLocalHeightAt('papua', px, pz);
          const palm = createPalmTreeGroup(textures.palmBark, palmFrondMat, s + 9);
          palm.position.set(px, py - 0.1, pz);
          activeLocationGroup.add(palm);
        }
        const coralColors = [0xf43f5e, 0xf59e0b, 0x2dd4bf, 0xa855f7, 0xec4899];
        const coralGeo = new THREE.DodecahedronGeometry(0.45, 0);
        const corals = new THREE.InstancedMesh(coralGeo, new THREE.MeshStandardMaterial({ roughness: 0.68 }), 42);
        for (let c = 0; c < 42; c++) {
          const cx = -82 + ((c * 17) % 46);
          const cz = -36 + ((c * 23) % 72);
          const cy = getLocationLocalHeightAt('papua', cx, cz);
          dummy.position.set(cx, Math.min(WATER_LEVEL_Y - 0.25, cy + 0.25), cz);
          dummy.scale.setScalar(0.6 + (c % 3) * 0.35);
          dummy.updateMatrix();
          corals.setMatrixAt(c, dummy.matrix);
          corals.setColorAt(c, new THREE.Color(coralColors[c % coralColors.length]));
        }
        corals.instanceMatrix.needsUpdate = true;
        if (corals.instanceColor) corals.instanceColor.needsUpdate = true;
        activeLocationGroup.add(corals);

        // 2. Center Valley: Lembah Baliem Honai Village (-14..+10, -2..+22)
        for (const [hx, hz, rot] of [[-8, 4, 0.4], [-2, -2, 0], [5, 5, -0.5], [0, 14, 0.2]]) {
          const honai = createPapuaHonaiHut(textures.barkMap);
          honai.position.set(hx, getLocationLocalHeightAt('papua', hx, hz), hz);
          honai.rotation.y = rot;
          activeLocationGroup.add(honai);
        }

        // Hutan Hujan Rimba Papua (Lembah Baliem foothills & foothills toward Puncak Jaya)
        for (let i = 0; i < 24; i++) {
          const tx = -28 + ((i * 19) % 72);
          const tz = -46 + ((i * 23) % 86);
          if (
            (tx >= -22 && tx <= 22 && tz >= -4 && tz <= 34) ||
            Math.hypot(tx - 58, tz + 26) < 18 ||
            Math.hypot(tx - airLx, tz - airLz) < 14
          ) continue;
          const ty = getLocationLocalHeightAt('papua', tx, tz);
          if (ty > WATER_LEVEL_Y + 0.8 && ty < 17) {
            const tree = i % 3 === 0
              ? createBanyanTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 35)
              : createGiantMerantiTree(rainforestBarkMat, canopyLeafMat, canopySprayGeo, i + 22);
            tree.position.set(tx, ty, tz);
            activeLocationGroup.add(tree);
          }
        }
        const papuaFernPts: Array<[number, number, number]> = [];
        for (let i = 0; i < 140; i++) {
          const fx = -26 + ((i * 15) % 68);
          const fz = -42 + ((i * 19) % 80);
          if (!(fx >= -18 && fx <= 18 && fz >= -2 && fz <= 32) && getLocationLocalHeightAt('papua', fx, fz) > WATER_LEVEL_Y + 0.85) {
            papuaFernPts.push([fx, fz, 0.9 + (i % 3) * 0.2]);
          }
        }
        addInstancedFerns(papuaFernPts);
        addSunbeamShafts([[16, -24], [28, 12], [-18, -22]]);
        addForestPollen(10, -14, 38, 36, 160);

        // 3. East Alpine Ridge: Puncak Jaya Glacial Crags (58, -26)
        const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
        for (let s = 0; s < 5; s++) {
          const sx = 50 + s * 4.5;
          const sz = -28 + (s % 2) * 8;
          const glacier = new THREE.Mesh(new THREE.ConeGeometry(4.5, 9.5, 5), snowMat);
          glacier.position.set(sx, getLocationLocalHeightAt('papua', sx, sz) + 1.5, sz);
          activeLocationGroup.add(glacier);
        }

        activeLocationGroup.add(createHarborPier(pierWoodMat, -62, 48, -2.5, 0, 7, false));
        addLocalFruit('papua_pisang', 'pisang', 'Pisang Lembah Baliem', -12, 16);
        addLocalSignpost('sign_papua', 'Raja Ampat · Lembah Baliem · Rimba Papua', -8, 18, [
          { angleY: Math.PI / 2, color: 0x22d3ee },
          { angleY: -Math.PI / 2, color: 0xf8fafc }
        ]);
      }

      // Mount active location's Nusantara Relic Orb (Pusaka Cahaya)
      const activeRelic = relicStates.find((r) => r.biome === locId);
      if (activeRelic) {
        const rx = activeRelic.position[0] - originX;
        const ry = activeRelic.position[1];
        const rz = activeRelic.position[2] - originZ;

        const orbGroup = new THREE.Group();
        orbGroup.position.set(rx, ry, rz);
        orbGroup.visible = !activeRelic.collected;

        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.68, 1),
          new THREE.MeshStandardMaterial({
            color: activeRelic.color,
            emissive: activeRelic.color,
            emissiveIntensity: 1.45,
            roughness: 0.16,
            metalness: 0.65
          })
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.12, 0.055, 8, 28),
          new THREE.MeshBasicMaterial({ color: activeRelic.color, transparent: true, opacity: 0.78 })
        );
        ring.rotation.x = Math.PI / 2.6;
        const light = new THREE.PointLight(activeRelic.color, 3.0, 18);
        orbGroup.add(core, ring, light);

        activeLocationGroup.add(orbGroup);
        controller.relicMeshes.set(activeRelic.id, orbGroup);
      }
    },
    dispose: () => {
      while (activeLocationGroup.children.length > 0) {
        const child = activeLocationGroup.children[0];
        activeLocationGroup.remove(child);
        disposeObjectTree(child, protectedTex);
      }
      disposeObjectTree(pinisiShip, protectedTex);
      scene.remove(activeLocationGroup);
      scene.remove(pinisiShip);
      cloudSprites.forEach((c) => scene.remove(c));
      cloudGeo.dispose();
      cloudMat.dispose();
    }
  };

  return controller;
}
