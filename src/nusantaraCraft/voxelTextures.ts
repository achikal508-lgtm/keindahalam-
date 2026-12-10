import * as THREE from 'three';
import { BlockType, BLOCK_DEFINITIONS } from './types';

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates sharp, vibrant 16x16 voxel pixel-art CanvasTextures in sRGB color space.
 * Zero external image 404s.
 */
export function createVoxelBlockTexture(
  blockType: BlockType,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const def = BLOCK_DEFINITIONS[blockType];
  const baseCol = new THREE.Color(def.color);
  const secCol = new THREE.Color(def.secondaryColor);

  // Fill base background
  ctx.fillStyle = `#${baseCol.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  // Draw block-specific voxel pixel patterns
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = seededRand(x * 31 + y * 97 + blockType.length * 13);

      // Subtle beveled pixel border for crisp Minecraft-like block silhouette
      const isEdge = x === 0 || y === 0 || x === size - 1 || y === size - 1;

      if (blockType === 'bamboo') {
        // Horizontal bamboo joints and vertical stalk striations
        const isJoint = y === 4 || y === 12;
        if (isJoint) {
          ctx.fillStyle = `#${secCol.clone().multiplyScalar(0.78).getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        } else if (x % 4 === 0) {
          ctx.fillStyle = `#${secCol.getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        } else if (x % 4 === 2 && n > 0.4) {
          ctx.fillStyle = `#${baseCol.clone().lerp(new THREE.Color(0xffffff), 0.16).getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (blockType === 'wood_ulin') {
        // Vertical wood bark grain
        if (x % 3 === 0 || n > 0.72) {
          ctx.fillStyle = `#${secCol.getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        } else if (n < 0.15) {
          ctx.fillStyle = `#${baseCol.clone().lerp(new THREE.Color(0xffffff), 0.12).getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (blockType === 'candi_stone' || blockType === 'gold_garuda') {
        // Carved Balinese / Garuda brick relief border
        if (isEdge || (x === 3 || x === 12) && y > 2 && y < 13 || (y === 3 || y === 12) && x > 2 && x < 13) {
          ctx.fillStyle = `#${secCol.getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        } else if (n > 0.78) {
          ctx.fillStyle = `#${baseCol.clone().lerp(new THREE.Color(0xffffff), 0.18).getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (blockType === 'grass_bali' || blockType === 'jungle_grass') {
        // Lush vibrant pixel blades
        if (n > 0.65) {
          ctx.fillStyle = `#${secCol.getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        } else if (n < 0.18) {
          ctx.fillStyle = `#${baseCol.clone().lerp(new THREE.Color(0xd9f99d), 0.25).getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (blockType === 'lava_ember') {
        // Glowing magma veins
        if (n > 0.58) {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x, y, 1, 1);
        } else if (n < 0.3) {
          ctx.fillStyle = `#${secCol.getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        }
      } else if (blockType === 'thatch_roof') {
        // Traditional diagonal woven ijuk pattern
        if ((x + y) % 3 === 0 || n > 0.75) {
          ctx.fillStyle = `#${secCol.getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        }
      } else {
        // Crisp organic stone / sand / coral speckle
        if (n > 0.68) {
          ctx.fillStyle = `#${secCol.getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        } else if (n < 0.15) {
          ctx.fillStyle = `#${baseCol.clone().lerp(new THREE.Color(0xffffff), 0.14).getHexString()}`;
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // Crisp micro-edge darkening for clear voxel grid readability
      if (isEdge && blockType !== 'water_clear' && blockType !== 'water_subak') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.anisotropy = Math.min(4, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

function createMicroDetailBumpMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const px = (i / 4) % size;
    const py = Math.floor(i / 4 / size);
    const val = Math.floor(105 + seededRand(px * 17 + py * 53) * 120);
    imgData.data[i] = val;
    imgData.data[i + 1] = val;
    imgData.data[i + 2] = val;
    imgData.data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const bump = new THREE.CanvasTexture(canvas);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.magFilter = THREE.NearestFilter;
  bump.anisotropy = maxAnisotropy;
  bump.needsUpdate = true;
  return bump;
}

export function createBlockMaterialLibrary(maxAnisotropy = 4): Record<BlockType, THREE.MeshStandardMaterial> {
  const lib = {} as Record<BlockType, THREE.MeshStandardMaterial>;
  const detailBump = createMicroDetailBumpMap(maxAnisotropy);

  (Object.keys(BLOCK_DEFINITIONS) as BlockType[]).forEach((blockId) => {
    const def = BLOCK_DEFINITIONS[blockId];
    const tex = createVoxelBlockTexture(blockId, maxAnisotropy);

    const isGold = blockId === 'gold_garuda';
    const isLava = blockId === 'lava_ember';
    const isWater = blockId === 'water_clear' || blockId === 'water_subak';
    const isFoliage = blockId === 'leaves_tropical' || blockId === 'bamboo';

    lib[blockId] = new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: isWater ? null : detailBump,
      bumpScale: isGold ? 0.015 : isFoliage ? 0.03 : 0.045,
      roughness: isGold ? 0.22 : isWater ? 0.12 : isFoliage ? 0.68 : 0.85,
      metalness: isGold ? 0.88 : 0.04,
      emissive: def.emissive
        ? new THREE.Color(def.emissive)
        : isFoliage
          ? new THREE.Color(0x0d2612)
          : new THREE.Color(0x000000),
      emissiveIntensity: isLava ? 1.4 : isGold ? 0.35 : isFoliage ? 0.45 : 0,
      transparent: !!def.transparent,
      opacity: isWater ? 0.72 : 1.0,
      depthWrite: !isWater
    });
  });
  return lib;
}

/**
 * Custom GLSL Tropical Clear Water Shader for Raja Ampat Lagoon & Kalimantan River
 * Features sunlit morning shimmer, Fresnel sky reflection, animated voxel ripples & shoreline foam.
 */
export function createTropicalWaterShaderMaterial(
  shallowColor = 0x22d3ee,
  deepColor = 0x0369a1
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.6, 0.75, 0.35).normalize() },
      uShallowColor: { value: new THREE.Color(shallowColor) },
      uDeepColor: { value: new THREE.Color(deepColor) },
      uSkyColor: { value: new THREE.Color(0xbae6fd) },
      uFogColor: { value: new THREE.Color(0x93c5fd) },
      uFogDensity: { value: 0.008 }
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        // Subtle stylized voxel-friendly gentle surface wave
        float wave = sin(worldPos.x * 0.55 + uTime * 2.1) * 0.07
                   + cos(worldPos.z * 0.65 + uTime * 1.7) * 0.06;
        worldPos.y += wave;
        vWorldPos = worldPos.xyz;

        // Approximate analytic wave normal for crisp sunlight specular
        float dx = cos(worldPos.x * 0.55 + uTime * 2.1) * 0.038;
        float dz = -sin(worldPos.z * 0.65 + uTime * 1.7) * 0.038;
        vNormal = normalize(vec3(-dx, 1.0, -dz));

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - clamp(dot(viewDir, vNormal), 0.0, 1.0), 3.0);

        // Caustic grid pattern for crystal-clear stylized voxel look
        vec2 grid = floor(vWorldPos.xz * 2.0 + vec2(sin(uTime * 0.7), cos(uTime * 0.6)) * 0.35);
        float caustic = hash21(grid) * 0.14;

        // Sun specular sparkle
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(vNormal, halfVec), 0.0), 64.0) * 0.85;

        vec3 waterCol = mix(uShallowColor, uDeepColor, 0.35);
        waterCol += caustic * vec3(0.4, 0.9, 1.0);
        waterCol = mix(waterCol, uSkyColor, fresnel * 0.55);
        waterCol += vec3(1.0, 0.95, 0.8) * spec;

        // Exponential fog match
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        waterCol = mix(waterCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = clamp(0.68 + fresnel * 0.24 + spec * 0.2, 0.62, 0.94);
        gl_FragColor = vec4(waterCol, alpha);
      }
    `
  });
}
