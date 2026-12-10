import * as THREE from 'three';

function hashNoise(x: number, y: number, seed = 17): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed = 17): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hashNoise(ix, iy, seed);
  const b = hashNoise(ix + 1, iy, seed);
  const c = hashNoise(ix, iy + 1, seed);
  const d = hashNoise(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4, seed = 17): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

/**
 * Generates high-resolution procedural PBR Canvas textures (sRGB albedo + linear bump)
 * with anisotropic filtering for sharp close-up natural surfaces.
 */
export function createRealisticSurfaceTextures(maxAnisotropy: number) {
  const makeStonePathAlbedoAndBump = () => {
    const size = 512;
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    const ctx = albedoCanvas.getContext('2d')!;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d')!;

    // Mossy volcanic earth mortar base
    ctx.fillStyle = '#3b4228';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, size, size);

    // Organic cobbled Balinese flat stones
    const rows = 8;
    const cols = 6;
    const cellH = size / rows;
    const cellW = size / cols;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const jx = (hashNoise(c, r, 11) - 0.5) * 14 + (r % 2 === 0 ? 0 : cellW * 0.42);
        const jy = (hashNoise(c, r, 23) - 0.5) * 10;
        const cx = ((c * cellW + jx) % size + size) % size;
        const cy = r * cellH + cellH * 0.5 + jy;
        const rx = cellW * (0.39 + hashNoise(c, r, 31) * 0.08);
        const ry = cellH * (0.38 + hashNoise(c, r, 41) * 0.08);

        const shade = Math.floor(110 + hashNoise(c, r, 53) * 48);
        const warm = Math.floor(shade * 0.96);
        const cool = Math.floor(shade * 0.87);

        const drawStone = (ox: number) => {
          ctx.beginPath();
          ctx.ellipse(cx + ox, cy, rx, ry, (hashNoise(c, r, 7) - 0.5) * 0.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgb(${shade}, ${warm}, ${cool})`;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(28, 36, 18, 0.55)';
          ctx.stroke();

          bCtx.beginPath();
          bCtx.ellipse(cx + ox, cy, rx * 0.94, ry * 0.94, (hashNoise(c, r, 7) - 0.5) * 0.4, 0, Math.PI * 2);
          bCtx.fillStyle = 'rgb(215, 215, 215)';
          bCtx.fill();
        };

        drawStone(0);
        if (cx + rx > size) drawStone(-size);
        if (cx - rx < 0) drawStone(size);
      }
    }

    // Fine stone grain micro-detail
    const img = ctx.getImageData(0, 0, size, size);
    const bImg = bCtx.getImageData(0, 0, size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const px = (i / 4) % size;
      const py = Math.floor(i / 4 / size);
      const grain = (fbm(px * 0.08, py * 0.08, 3, 91) - 0.5) * 28;
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + grain));
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + grain));
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + grain * 0.8));
      bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = Math.max(0, Math.min(255, bImg.data[i] + grain * 1.4));
    }
    ctx.putImageData(img, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(albedoCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = maxAnisotropy;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.colorSpace = THREE.NoColorSpace;
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = maxAnisotropy;

    return { map, bumpMap };
  };

  const makeTerrainMicroDetailBump = () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const n = fbm(x * 0.06, y * 0.06, 4, 42) * 0.65 + hashNoise(x, y, 13) * 0.35;
        const v = Math.floor(n * 255);
        img.data[idx] = v;
        img.data[idx + 1] = v;
        img.data[idx + 2] = v;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(145, 145);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const makeCarvedCandiAndesite = () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const bCanvas = document.createElement('canvas');
    bCanvas.width = size;
    bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d')!;

    ctx.fillStyle = '#5c554c';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Carved Balinese stone tiers & floral relief strips
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#4d463e' : '#6b6257';
      ctx.fillRect(0, y, size, 28);
      ctx.fillStyle = '#332f29';
      ctx.fillRect(0, y + 28, size, 4);

      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(0, y + 2, size, 24);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(0, y + 28, size, 4);

      for (let x = 8; x < size; x += 24) {
        ctx.fillStyle = 'rgba(205, 190, 165, 0.25)';
        ctx.fillRect(x, y + 6, 12, 16);
        bCtx.fillStyle = '#efefef';
        bCtx.fillRect(x + 2, y + 8, 8, 12);
      }
    }

    // Lichen & moss patina
    for (let i = 0; i < 420; i++) {
      const mx = hashNoise(i, 1, 88) * size;
      const my = hashNoise(i, 2, 88) * size;
      ctx.fillStyle = `rgba(68, 92, 46, ${0.12 + hashNoise(i, 3, 88) * 0.2})`;
      ctx.fillRect(mx, my, 5, 4);
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = maxAnisotropy;

    const bumpMap = new THREE.CanvasTexture(bCanvas);
    bumpMap.colorSpace = THREE.NoColorSpace;
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = maxAnisotropy;

    return { map, bumpMap };
  };

  const makeWovenRattan = () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const bCanvas = document.createElement('canvas');
    bCanvas.width = size;
    bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d')!;

    ctx.fillStyle = '#7c5128';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, size, size);

    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const even = ((x / step) + (y / step)) % 2 === 0;
        const grad = even
          ? ctx.createLinearGradient(x, y, x + step, y)
          : ctx.createLinearGradient(x, y, x, y + step);
        grad.addColorStop(0, '#8d5b2d');
        grad.addColorStop(0.5, '#c68b4a');
        grad.addColorStop(1, '#754922');
        ctx.fillStyle = grad;
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);

        bCtx.fillStyle = even ? '#dadada' : '#a8a8a8';
        bCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4, 3);
    map.anisotropy = maxAnisotropy;

    const bumpMap = new THREE.CanvasTexture(bCanvas);
    bumpMap.colorSpace = THREE.NoColorSpace;
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(4, 3);
    bumpMap.anisotropy = maxAnisotropy;

    return { map, bumpMap };
  };

  const makeKrisPamorSteel = () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const wave = Math.sin(y * 0.22 + fbm(x * 0.04, y * 0.04, 3, 55) * 9.5);
        const bright = wave > 0.35 ? 220 : wave > -0.2 ? 115 : 62;
        img.data[idx] = Math.floor(bright * 0.92);
        img.data[idx + 1] = Math.floor(bright * 0.96);
        img.data[idx + 2] = Math.min(255, Math.floor(bright * 1.08));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = maxAnisotropy;
    return map;
  };

  const makeBarkTexture = () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#4e3927';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 650; i++) {
      const x = hashNoise(i, 1, 33) * size;
      const y = hashNoise(i, 2, 33) * size;
      const h = 16 + hashNoise(i, 3, 33) * 34;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(35, 24, 14, 0.45)' : 'rgba(110, 86, 58, 0.32)';
      ctx.fillRect(x, y, 3, h);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = maxAnisotropy;
    return map;
  };

  const makePalmRingBark = () => {
    const size = 512;
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    const aCtx = albedoCanvas.getContext('2d')!;

    const normCanvas = document.createElement('canvas');
    normCanvas.width = size;
    normCanvas.height = size;
    const nCtx = normCanvas.getContext('2d')!;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d')!;

    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = size;
    aoCanvas.height = size;
    const aoCtx = aoCanvas.getContext('2d')!;

    // Build seamless toroidal height buffer [0..1] for organic ringed leaf-scars & deep vertical crevices
    const heightBuf = new Float32Array(size * size);
    const ringCount = 12;
    for (let y = 0; y < size; y++) {
      const ny = (y / size) * ringCount;
      const ringPhase = ny - Math.floor(ny);
      for (let x = 0; x < size; x++) {
        // Seamless horizontal warp via periodic sin/cos
        const angX = (x / size) * Math.PI * 2;
        const ringWarp = Math.sin(angX * 2.0) * 0.06 + Math.cos(angX * 3.0 + 1.2) * 0.04;
        const p = (ringPhase + ringWarp + 1.0) % 1.0;

        // Ring ridge profile: sharp sunken scar at p < 0.14, rising shelf, weathered slope
        const ringRidge = p < 0.14 ? 0.18 + (p / 0.14) * 0.25 : 0.85 - (p - 0.14) * 0.48;

        // Vertical fibrous bark fissures (seamless periodic x)
        const fbmX = Math.cos(angX) * 2.5 + 3.0;
        const fbmZ = Math.sin(angX) * 2.5 + 3.0;
        const micro = fbm(fbmX * 2.4, y * 0.03, 3, 71);
        const verticalCrevice = Math.pow(
          Math.abs(Math.sin(angX * 19.0 + micro * 4.5) * Math.cos(y * 0.025 + fbmZ)),
          0.45
        );

        const h = Math.max(
          0,
          Math.min(1, ringRidge * 0.62 + verticalCrevice * 0.26 + micro * 0.18)
        );
        heightBuf[y * size + x] = h;
      }
    }

    const aImg = aCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const aoImg = aoCtx.createImageData(size, size);

    const strength = 3.2;
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const idx = y * size + x;
        const p4 = idx * 4;
        const h = heightBuf[idx];

        // 1. Albedo (organic brown / weathered grey-brown tones, darker in deep crevices)
        const weather = smoothNoise(x * 0.04, y * 0.04, 19);
        const baseR = 68 + h * 76 + weather * 18;
        const baseG = 53 + h * 60 + weather * 14;
        const baseB = 39 + h * 44 + weather * 12;
        aImg.data[p4] = Math.min(255, baseR);
        aImg.data[p4 + 1] = Math.min(255, baseG);
        aImg.data[p4 + 2] = Math.min(255, baseB);
        aImg.data[p4 + 3] = 255;

        // 2. Tangent-Space Normal Map (Sobel central difference on toroidal grid)
        const dx = (heightBuf[y * size + xp] - heightBuf[y * size + xm]) * strength;
        const dy = (heightBuf[yp * size + x] - heightBuf[ym * size + x]) * strength;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const nx = -dx * invLen;
        const ny = -dy * invLen;
        const nz = invLen;
        nImg.data[p4] = Math.round((nx * 0.5 + 0.5) * 255);
        nImg.data[p4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        nImg.data[p4 + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        nImg.data[p4 + 3] = 255;

        // 3. Roughness Map (0.78 on weathered sun-bleached ridges -> 0.98 in deep crevices)
        const roughByte = Math.round((0.97 - h * 0.19) * 255);
        rImg.data[p4] = rImg.data[p4 + 1] = rImg.data[p4 + 2] = roughByte;
        rImg.data[p4 + 3] = 255;

        // 4. Ambient Occlusion Map (deep shadow cavities in crevices & ring scars)
        const aoByte = Math.round((0.28 + Math.pow(h, 0.85) * 0.72) * 255);
        aoImg.data[p4] = aoImg.data[p4 + 1] = aoImg.data[p4 + 2] = aoByte;
        aoImg.data[p4 + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    aoCtx.putImageData(aoImg, 0, 0);

    const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 3);
      tex.anisotropy = maxAnisotropy;
      return tex;
    };

    return {
      map: makeTex(albedoCanvas, true),
      normalMap: makeTex(normCanvas, false),
      roughnessMap: makeTex(roughCanvas, false),
      aoMap: makeTex(aoCanvas, false)
    };
  };

  const makeRainforestBarkPBR = () => {
    const size = 512;
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    const aCtx = albedoCanvas.getContext('2d')!;

    const normCanvas = document.createElement('canvas');
    normCanvas.width = size;
    normCanvas.height = size;
    const nCtx = normCanvas.getContext('2d')!;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d')!;

    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = size;
    aoCanvas.height = size;
    const aoCtx = aoCanvas.getContext('2d')!;

    const heightBuf = new Float32Array(size * size);
    const mossBuf = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      const angY = (y / size) * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const angX = (x / size) * Math.PI * 2;
        const idx = y * size + x;
        // Seamless toroidal coords for multi-scale bark furrows & flaking plates
        const nx = Math.cos(angX) * 2.2 + 3.5;
        const nz = Math.sin(angX) * 2.2 + 3.5;
        const ny = Math.cos(angY) * 1.4 + 3.5;

        const macro = fbm(nx * 2.1, (y / size) * 4.5 + ny * 0.3, 4, 61);
        const ridge = Math.pow(
          Math.abs(Math.sin(angX * 14.0 + macro * 5.2 + Math.sin(angY * 2.0) * 0.8)),
          0.55
        );
        const plateBreak = smoothNoise(nx * 4.5, (y / size) * 11.0, 29);
        const fineGrain = hashNoise(x, y, 47) * 0.1;

        const h = Math.max(0, Math.min(1, ridge * 0.56 + macro * 0.28 + plateBreak * 0.16 - fineGrain * 0.3));
        heightBuf[idx] = h;

        const mossPatch = fbm(nx * 1.8 + 7.1, (y / size) * 3.8 + ny * 0.4, 3, 103);
        mossBuf[idx] = Math.max(0, Math.min(1, (mossPatch - 0.52) * 3.1));
      }
    }

    const aImg = aCtx.createImageData(size, size);
    const nImg = nCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const aoImg = aoCtx.createImageData(size, size);
    const strength = 4.2;

    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const idx = y * size + x;
        const p4 = idx * 4;
        const h = heightBuf[idx];
        const moss = mossBuf[idx];
        const lichen = smoothNoise(x * 0.09, y * 0.09, 77);

        // Organic tropical Meranti/Banyan bark tones + damp mossy crevices
        let r = 56 + h * 68 + lichen * 18;
        let g = 43 + h * 52 + lichen * 16;
        let b = 32 + h * 36 + lichen * 12;

        // Velvety forest moss blend
        r = r * (1 - moss * 0.65) + (42 + h * 30) * (moss * 0.65);
        g = g * (1 - moss * 0.65) + (78 + h * 46) * (moss * 0.65);
        b = b * (1 - moss * 0.65) + (28 + h * 18) * (moss * 0.65);

        aImg.data[p4] = Math.min(255, r);
        aImg.data[p4 + 1] = Math.min(255, g);
        aImg.data[p4 + 2] = Math.min(255, b);
        aImg.data[p4 + 3] = 255;

        const dx = (heightBuf[y * size + xp] - heightBuf[y * size + xm]) * strength;
        const dy = (heightBuf[yp * size + x] - heightBuf[ym * size + x]) * strength;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        nImg.data[p4] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        nImg.data[p4 + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
        nImg.data[p4 + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
        nImg.data[p4 + 3] = 255;

        const roughByte = Math.round((0.97 - h * 0.22 + moss * 0.08) * 255);
        rImg.data[p4] = rImg.data[p4 + 1] = rImg.data[p4 + 2] = Math.min(255, roughByte);
        rImg.data[p4 + 3] = 255;

        const aoByte = Math.round((0.24 + Math.pow(h, 0.85) * 0.76) * 255);
        aoImg.data[p4] = aoImg.data[p4 + 1] = aoImg.data[p4 + 2] = aoByte;
        aoImg.data[p4 + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    aoCtx.putImageData(aoImg, 0, 0);

    const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 4);
      tex.anisotropy = maxAnisotropy;
      return tex;
    };

    return {
      map: makeTex(albedoCanvas, true),
      normalMap: makeTex(normCanvas, false),
      roughnessMap: makeTex(roughCanvas, false),
      aoMap: makeTex(aoCanvas, false)
    };
  };

  const makeRainforestFloorPBR = () => {
    const size = 512;
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    const aCtx = albedoCanvas.getContext('2d')!;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d')!;

    const aImg = aCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const nx = (x / size) * 8.0;
        const ny = (y / size) * 8.0;
        const soilN = fbm(nx, ny, 4, 13);
        const mossN = fbm(nx * 0.8 + 4.2, ny * 0.8 + 2.1, 3, 59);
        const mossMask = Math.max(0, Math.min(1, (mossN - 0.44) * 3.4));
        const pebble = hashNoise(x, y, 93);

        // Rich damp rainforest humus + emerald velvet moss
        let r = 46 + soilN * 34 + pebble * 14;
        let g = 35 + soilN * 28 + pebble * 10;
        let b = 22 + soilN * 18 + pebble * 8;

        r = r * (1 - mossMask) + (38 + soilN * 26) * mossMask;
        g = g * (1 - mossMask) + (74 + soilN * 42) * mossMask;
        b = b * (1 - mossMask) + (24 + soilN * 18) * mossMask;

        aImg.data[idx] = Math.min(255, r);
        aImg.data[idx + 1] = Math.min(255, g);
        aImg.data[idx + 2] = Math.min(255, b);
        aImg.data[idx + 3] = 255;

        // Damp soil slightly shinier (0.62), moss matte-velvet (0.92)
        const rough = Math.round((0.64 + mossMask * 0.28 - pebble * 0.08) * 255);
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.max(80, Math.min(255, rough));
        rImg.data[idx + 3] = 255;
      }
    }
    aCtx.putImageData(aImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Scatter crisp fallen dried tropical leaves & twigs onto floor albedo
    for (let i = 0; i < 680; i++) {
      const lx = hashNoise(i, 1, 107) * size;
      const ly = hashNoise(i, 2, 107) * size;
      const ang = hashNoise(i, 3, 107) * Math.PI * 2;
      const len = 4 + hashNoise(i, 4, 107) * 9;
      const wid = 2 + hashNoise(i, 5, 107) * 3.5;

      const palette = [
        'rgba(116, 74, 34, 0.78)',
        'rgba(142, 92, 38, 0.74)',
        'rgba(82, 61, 28, 0.82)',
        'rgba(66, 88, 34, 0.68)'
      ];
      aCtx.save();
      aCtx.translate(lx, ly);
      aCtx.rotate(ang);
      aCtx.fillStyle = palette[i % palette.length];
      aCtx.beginPath();
      aCtx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }

    const map = new THREE.CanvasTexture(albedoCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = maxAnisotropy;

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.anisotropy = maxAnisotropy;

    return { map, roughnessMap };
  };

  const makeBotanicalLeafClusterTexture = () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    // Woody twigs branching outward from bottom-center
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.96);
    ctx.quadraticCurveTo(size * 0.48, size * 0.65, size * 0.5, size * 0.32);
    ctx.moveTo(size * 0.49, size * 0.72);
    ctx.quadraticCurveTo(size * 0.3, size * 0.58, size * 0.18, size * 0.46);
    ctx.moveTo(size * 0.5, size * 0.66);
    ctx.quadraticCurveTo(size * 0.72, size * 0.54, size * 0.84, size * 0.42);
    ctx.stroke();

    const drawLeaf = (cx: number, cy: number, ang: number, len: number, wid: number, hueShift: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);

      const grad = ctx.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, `rgb(${28 + hueShift}, ${76 + hueShift}, 24)`);
      grad.addColorStop(0.55, `rgb(${48 + hueShift}, ${112 + hueShift}, 32)`);
      grad.addColorStop(1, `rgb(${78 + hueShift}, ${142 + hueShift}, 42)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-wid, -len * 0.25, -wid * 0.92, -len * 0.75, 0, -len);
      ctx.bezierCurveTo(wid * 0.92, -len * 0.75, wid, -len * 0.25, 0, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle central midrib & lateral veins
      ctx.strokeStyle = 'rgba(165, 214, 98, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, -len * 0.9);
      for (let v = 1; v <= 4; v++) {
        const vy = -len * (v / 5);
        const vw = wid * Math.sin((v / 5) * Math.PI) * 0.68;
        ctx.moveTo(0, vy);
        ctx.lineTo(-vw, vy - len * 0.08);
        ctx.moveTo(0, vy);
        ctx.lineTo(vw, vy - len * 0.08);
      }
      ctx.stroke();
      ctx.restore();
    };

    // 28 overlapping natural elliptical rainforest leaves
    for (let i = 0; i < 28; i++) {
      const t = i / 27;
      const rx = size * (0.2 + hashNoise(i, 1, 211) * 0.6);
      const ry = size * (0.28 + hashNoise(i, 2, 211) * 0.58);
      const ang = (hashNoise(i, 3, 211) - 0.5) * 2.5 + (rx < size * 0.5 ? -0.45 : 0.45);
      const len = 82 + hashNoise(i, 4, 211) * 58;
      const wid = 26 + hashNoise(i, 5, 211) * 18;
      const hue = Math.round((t - 0.5) * 24);
      drawLeaf(rx, ry, ang, len, wid, hue);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const makeFernFrondTexture = () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    // Central arching fern rachis stem
    const stemGrad = ctx.createLinearGradient(0, size, 0, 24);
    stemGrad.addColorStop(0, '#3a531b');
    stemGrad.addColorStop(1, '#7cb342');
    ctx.strokeStyle = stemGrad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.98);
    ctx.lineTo(size * 0.5, size * 0.05);
    ctx.stroke();

    // Pairs of serrated pinnae along the fern frond
    const pairs = 22;
    for (let i = 1; i <= pairs; i++) {
      const u = i / pairs;
      const y = size * (0.93 - u * 0.86);
      const span = Math.sin(Math.pow(u, 0.72) * Math.PI) * (size * 0.42);
      const bladeW = 9 + (1 - u) * 7;

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(size * 0.5, y);
        ctx.rotate(side * (-0.28 - u * 0.14));

        const g = ctx.createLinearGradient(0, 0, side * span, 0);
        g.addColorStop(0, '#2e6b1e');
        g.addColorStop(0.6, '#4d9229');
        g.addColorStop(1, '#79bd3a');
        ctx.fillStyle = g;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * span * 0.45, -bladeW, side * span, -bladeW * 0.2);
        ctx.quadraticCurveTo(side * span * 0.5, bladeW * 0.65, 0, bladeW * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const makeWildGrassTexture = () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    for (let i = 0; i < 18; i++) {
      const baseX = size * (0.14 + (i / 17) * 0.72);
      const tipX = baseX + (hashNoise(i, 1, 303) - 0.5) * 66;
      const tipY = size * (0.06 + hashNoise(i, 2, 303) * 0.34);
      const halfW = 5 + hashNoise(i, 3, 303) * 4;

      const grad = ctx.createLinearGradient(baseX, size, tipX, tipY);
      grad.addColorStop(0, '#1f4518');
      grad.addColorStop(0.65, '#488826');
      grad.addColorStop(1, i % 5 === 0 ? '#93a83c' : '#78bd3d');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX - halfW, size);
      ctx.quadraticCurveTo((baseX + tipX) * 0.5 - 4, size * 0.55, tipX, tipY);
      ctx.quadraticCurveTo((baseX + tipX) * 0.5 + 4, size * 0.55, baseX + halfW, size);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const makePollenGlowTexture = () => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 249, 214, 1.0)');
    grad.addColorStop(0.32, 'rgba(253, 230, 138, 0.75)');
    grad.addColorStop(0.7, 'rgba(217, 249, 157, 0.25)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    stonePath: makeStonePathAlbedoAndBump(),
    terrainDetailBump: makeTerrainMicroDetailBump(),
    candiStone: makeCarvedCandiAndesite(),
    rattan: makeWovenRattan(),
    krisPamor: makeKrisPamorSteel(),
    bark: makeBarkTexture(),
    palmBark: makePalmRingBark(),
    rainforestBark: makeRainforestBarkPBR(),
    rainforestFloor: makeRainforestFloorPBR(),
    leafClusterMap: makeBotanicalLeafClusterTexture(),
    fernFrondMap: makeFernFrondTexture(),
    wildGrassMap: makeWildGrassTexture(),
    pollenGlowMap: makePollenGlowTexture()
  };
}

/**
 * Creates a physical atmospheric Sky Dome supporting the full Indonesian morning-to-night cycle
 * (Fajar/Pagi, Siang Terik, Sore/Golden Hour, Malam Berbintang + Bulan Sabit).
 */
export function createGoldenHourSkyDome(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.18, 0.24, -0.95).normalize() },
      uZenithColor: { value: new THREE.Color(0x28649e) },
      uHorizonColor: { value: new THREE.Color(0xf7cf8b) },
      uSunGlowColor: { value: new THREE.Color(0xfff1c4) },
      uIsMorning: { value: 0.0 },
      uNightFactor: { value: 0.0 }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      uniform float uIsMorning;
      uniform float uNightFactor;

      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbmClouds(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise2D(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, 0.0, 1.0);
        float horizonBlend = pow(1.0 - elev, 2.35);

        vec3 sky = mix(uZenithColor, uHorizonColor, horizonBlend);

        // Mie forward scattering around sun (attenuated at night)
        vec3 sunN = normalize(uSunDir);
        float sunCos = max(dot(dir, sunN), 0.0);
        float dayVisibility = clamp(1.0 - uNightFactor * 1.15, 0.0, 1.0);
        float sunHalo = (pow(sunCos, 10.0) * 0.45 + pow(sunCos, 64.0) * 0.65) * dayVisibility;
        float sunDisc = smoothstep(0.9982, 0.9994, sunCos) * dayVisibility;

        sky += uSunGlowColor * sunHalo;
        sky = mix(sky, vec3(1.0, 0.98, 0.92), sunDisc);

        // Crescent Moon & Twinkling Archipelago Starfield during Malam / Senja
        if (uNightFactor > 0.05 && dir.y > 0.01) {
          vec3 moonDir = normalize(vec3(-sunN.x * 0.6, max(0.32, abs(sunN.y) + 0.35), -sunN.z * 0.6));
          float moonCos = dot(dir, moonDir);
          float moonDisc = smoothstep(0.9988, 0.9995, moonCos);
          float moonGlow = pow(max(moonCos, 0.0), 48.0) * 0.35 * uNightFactor;
          sky += vec3(0.75, 0.85, 1.0) * (moonDisc * 0.9 + moonGlow) * uNightFactor;

          // Procedural twinkling stars
          vec2 starGrid = floor((dir.xz / (dir.y + 0.38)) * 95.0);
          float starSeed = hash21(starGrid);
          if (starSeed > 0.987) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 3.2 + starSeed * 62.0);
            sky += vec3(0.9, 0.95, 1.0) * twinkle * uNightFactor * smoothstep(0.02, 0.25, dir.y);
          }
        }

        // Volumetric-feeling cirrus & horizon cumulus layer
        if (dir.y > 0.02) {
          vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.008, uTime * 0.004);
          float c = fbmClouds(cloudUv);
          float cloudMask = smoothstep(0.47, 0.78, c) * smoothstep(0.02, 0.16, dir.y);
          vec3 dayCloud = mix(vec3(0.95, 0.92, 0.88), vec3(1.0, 0.85, 0.62), pow(sunCos, 2.0) * (1.0 - uIsMorning * 0.45));
          vec3 nightCloud = vec3(0.08, 0.12, 0.22);
          vec3 cloudTint = mix(dayCloud, nightCloud, uNightFactor);
          sky = mix(sky, cloudTint, cloudMask * mix(0.55, 0.32, uNightFactor));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });
}

/**
 * High-fidelity Indonesian Archipelago Ocean Shader:
 * Multi-octave Gerstner ripples, Fresnel sky reflection, turquoise shallow reefs
 * around the active location + deep sea lanes between islands, sun/moon glitter,
 * and interactive touch ripple ring.
 */
export function createRealisticOceanShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.18, 0.24, -0.95).normalize() },
      uShallowColor: { value: new THREE.Color(0x2dd4bf) },
      uDeepColor: { value: new THREE.Color(0x0b4f6c) },
      uSkyHorizonColor: { value: new THREE.Color(0xf7cf8b) },
      uSkyZenithColor: { value: new THREE.Color(0x38bdf8) },
      uFogColor: { value: new THREE.Color(0xe6cb9c) },
      uFogDensity: { value: 0.00088 },
      uActiveIslandXZ: { value: new THREE.Vector2(-198.6, 445.0) },
      uNightFactor: { value: 0.0 },
      uRippleCenter: { value: new THREE.Vector3(0, 0, 0) },
      uRippleTime: { value: -10.0 }
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float w1 = sin(worldPos.x * 0.24 + worldPos.z * 0.14 + uTime * 1.45) * 0.085;
        float w2 = cos(worldPos.x * 0.42 - worldPos.z * 0.35 + uTime * 1.95) * 0.05;
        float w3 = sin((worldPos.x + worldPos.z) * 0.85 - uTime * 2.6) * 0.025;
        worldPos.y += w1 + w2 + w3;
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyHorizonColor;
      uniform vec3 uSkyZenithColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec2 uActiveIslandXZ;
      uniform float uNightFactor;
      uniform vec3 uRippleCenter;
      uniform float uRippleTime;

      varying vec3 vWorldPos;

      float waveHeight(vec2 p, float t) {
        return sin(p.x * 0.9 + t * 1.8) * 0.08
             + cos(p.y * 1.15 - t * 1.55) * 0.07
             + sin((p.x + p.y) * 2.3 + t * 2.9) * 0.03
             + cos((p.x * 3.7 - p.y * 2.9) - t * 3.4) * 0.015;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.12;
        float hC = waveHeight(p, uTime);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime);

        vec3 n = normalize(vec3((hC - hX) * 2.2, 1.0, (hC - hZ) * 2.2));

        float touchElapsed = uTime - uRippleTime;
        float touchRing = 0.0;
        if (touchElapsed >= 0.0 && touchElapsed < 2.2) {
          float dTouch = distance(p, uRippleCenter.xz);
          float radius = touchElapsed * 3.8;
          touchRing = exp(-pow((dTouch - radius) * 2.5, 2.0)) * (1.0 - touchElapsed / 2.2);
          n = normalize(n + vec3((p.x - uRippleCenter.x) * touchRing * 0.5, 0.0, (p.y - uRippleCenter.z) * touchRing * 0.5));
        }

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = clamp(0.04 + 0.96 * pow(1.0 - max(dot(viewDir, n), 0.0), 4.2), 0.0, 1.0);

        float dActive = length(p - uActiveIslandXZ);
        float shallowMask = 1.0 - smoothstep(45.0, 128.0, dActive);
        float depthFactor = clamp(1.0 - shallowMask * 0.88, 0.0, 1.0);

        vec3 dayShallow = uShallowColor;
        vec3 dayDeep = uDeepColor;
        vec3 baseWater = mix(dayShallow, dayDeep, depthFactor * 0.85);
        baseWater *= mix(1.0, 0.28, uNightFactor);

        // Caustic shimmer on shallow reefs (dimmed smoothly at night)
        float caustic = sin(p.x * 1.6 + uTime * 2.1) * cos(p.y * 1.7 - uTime * 1.7);
        baseWater += vec3(0.14, 0.34, 0.32) * max(caustic, 0.0) * (1.0 - depthFactor * 0.72) * (1.0 - uNightFactor * 0.8);

        vec3 reflDir = reflect(-viewDir, n);
        float sunRefl = max(dot(reflDir, normalize(uSunDir)), 0.0);
        vec3 reflColor = mix(uSkyZenithColor, uSkyHorizonColor, pow(1.0 - clamp(reflDir.y, 0.0, 1.0), 1.6));
        reflColor += vec3(1.0, 0.88, 0.62) * pow(sunRefl, 6.0) * 0.55 * (1.0 - uNightFactor * 0.75);

        vec3 col = mix(baseWater, reflColor, fresnel * 0.72);

        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 140.0) * mix(1.6, 0.45, uNightFactor);
        col += mix(vec3(1.0, 0.93, 0.76), vec3(0.75, 0.86, 1.0), uNightFactor) * spec;
        col += vec3(0.85, 0.97, 1.0) * touchRing * 0.65;

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = clamp(0.66 + fresnel * 0.24 + depthFactor * 0.2 + touchRing * 0.2, 0.64, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

