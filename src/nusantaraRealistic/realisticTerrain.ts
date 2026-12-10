import * as THREE from 'three';
import {
  IslandZoneId,
  NUSANTARA_DESTINATIONS,
  RealisticBiomeId,
  getDestinationById
} from './types';
import { isWorldPosOnIndonesiaLand } from './indonesiaGeo';

export const WATER_LEVEL_Y = -0.35;
export const DANAU_TOBA_WATER_Y = 3.6;

/** Sabang-to-Merauke playable open-world bounds (Three.js world meters) */
export const WORLD_MIN_X = -1750;
export const WORLD_MAX_X = 1750;
export const WORLD_MIN_Z = -750;
export const WORLD_MAX_Z = 750;

export const LOCAL_TERRAIN_SIZE = 240;
export const LOCAL_TERRAIN_HALF = LOCAL_TERRAIN_SIZE / 2;
export const LOCAL_TERRAIN_SEGMENTS = 144;

export const KALIMANTAN_BRIDGE_LOCAL_Z = -10;
export const KALIMANTAN_BRIDGE_HALF_WIDTH = 2.6;
export const KALIMANTAN_BRIDGE_DECK_Y = 2.75;

let currentActiveTerrainLocation: IslandZoneId = 'bali';

export function setActiveTerrainLocation(locId: IslandZoneId) {
  currentActiveTerrainLocation = locId;
}

export function getActiveTerrainLocation(): IslandZoneId {
  return currentActiveTerrainLocation;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function ellipseMask(
  lx: number,
  lz: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  angleRad = 0,
  noise = 0
): number {
  const dx = lx - cx;
  const dz = lz - cz;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const rxL = dx * c + dz * s;
  const rzL = -dx * s + dz * c;
  const d = Math.hypot(rxL / rx, rzL / rz) + noise;
  return 1 - smoothstep(0.68, 1.02, d);
}

/** Local X centerline for Bali's stone path from Lempuyang plaza (0,0) south-to-north to Pier (0, 82) */
export function getBaliStonePathLocalX(lz: number): number {
  return Math.sin(lz * 0.08) * 2.2;
}

/** Local X centerline for Kalimantan's meandering Sungai Kapuas */
export function getKalimantanRiverLocalX(lz: number): number {
  return Math.sin(lz * 0.036) * 14 + Math.cos(lz * 0.02 + 0.8) * 5;
}

/** Local Z trail centerline for Sumatera Utara from Harbor (78, 36) to Danau Toba shore (26, 8) */
export function getSumutTrailLocalZ(lx: number): number {
  const t = THREE.MathUtils.clamp((78 - lx) / 56, 0, 1);
  return 36 - t * 28 + Math.sin(t * Math.PI * 1.8) * 5;
}

/** Local Z trail for Jawa Timur from trailhead (42, 22) across Lautan Pasir toward Bromo (-16, 4) */
export function getJatimTrailLocalZ(lx: number): number {
  const t = THREE.MathUtils.clamp((42 - lx) / 58, 0, 1);
  return 22 - t * 18 + Math.sin(t * Math.PI * 1.4) * 5;
}

/**
 * High-detail local heightfield [-120..+120] x [-120..+120] centered at each location's anchor.
 * Smoothly blends into ocean or coastline perimeter.
 */
export function getLocationLocalHeightAt(locId: IslandZoneId, lx: number, lz: number): number {
  const n1 = Math.sin(lx * 0.035) * Math.cos(lz * 0.035);
  const n2 = Math.sin(lx * 0.095 + 1.1) * Math.cos(lz * 0.088 + 0.6);
  const edgeNoise = n1 * 0.045 + n2 * 0.02;

  let h = -4.2 + n1 * 0.25;

  switch (locId) {
    case 'bali': {
      // Island patch centered at Bali anchor: Jatiluwih terraces (West lx<0), Gunung Agung (NE lx>12, lz<-25), Lempuyang Plaza (0,0), Pier (0,82)
      const mask = ellipseMask(lx, lz, 0, 10, 96, 84, -0.1, edgeNoise);
      if (mask > 0.001) {
        let bh = 2.45 + n1 * 0.55 + n2 * 0.25;

        // Sawah Terasering Jatiluwih on West slope (lx = -75 .. -14)
        const terraceZone = smoothstep(-8, -22, lx) * (1 - smoothstep(26, 52, Math.abs(lz - 6)));
        if (terraceZone > 0.001) {
          const rawSlope = Math.max(0, (-12 - lx) * 0.24 + Math.sin(lz * 0.08) * 0.9);
          const stepH = 1.6;
          const lvl = rawSlope / stepH;
          const stepped = (Math.floor(lvl) + smoothstep(0.75, 0.95, lvl - Math.floor(lvl))) * stepH;
          bh = THREE.MathUtils.lerp(bh, 2.0 + stepped + n2 * 0.08, terraceZone);
        }

        // Gunung Agung towering volcano in NE Bali (lx = 36, lz = -42)
        const agungDist = Math.hypot(lx - 36, lz + 42);
        if (agungDist < 48) {
          const t = 1 - agungDist / 48;
          const ang = Math.atan2(lz + 42, lx - 36);
          const ridges = Math.sin(ang * 12) * 1.1 * smoothstep(8, 22, agungDist) * (1 - smoothstep(32, 46, agungDist));
          const cone = Math.pow(t, 1.24) * 38;
          const crater = (1 - smoothstep(4.5, 11, agungDist)) * 9.5;
          bh = Math.max(bh, 2.8 + cone + ridges - crater);
        }

        // Cobblestone path & Candi Bentar Lempuyang Terrace (lx ~ 0, lz = -16 .. +80)
        const spineDist = Math.abs(lx - getBaliStonePathLocalX(lz));
        const onSpine = (1 - smoothstep(5, 16, spineDist)) * (1 - smoothstep(55, 86, Math.abs(lz - 26)));
        if (onSpine > 0) {
          const plazaY = 2.9 + smoothstep(10, 26, lz) * 1.4 - smoothstep(34, 72, lz) * 2.1;
          bh = THREE.MathUtils.lerp(bh, plazaY, onSpine * 0.92);
        }

        const candiFlat = 1 - smoothstep(6, 15, Math.hypot(lx, lz));
        if (candiFlat > 0) bh = THREE.MathUtils.lerp(bh, 3.0, candiFlat);

        // Flat airstrip terrace (lx = 34, lz = 48)
        const airFlat = 1 - smoothstep(8, 18, Math.hypot(lx - 34, lz - 48));
        if (airFlat > 0) bh = THREE.MathUtils.lerp(bh, 1.85, airFlat);

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, bh, mask));
      }
      break;
    }

    case 'sumatera_utara': {
      // Danau Toba caldera lake centered around (-14, -6), Pulau Samosir center-ish (-12, -8), Bukit Barisan rim, East harbor (78, 36)
      const mask = ellipseMask(lx, lz, 4, 4, 102, 92, -0.42, edgeNoise);
      if (mask > 0.001) {
        let sh = 4.6 + Math.sin(lx * 0.045) * 2.2 + Math.cos(lz * 0.05) * 1.8 + n2 * 0.5;

        // Bukit Barisan western ridge
        const westRidge = smoothstep(-28, -72, lx) * (1 - smoothstep(40, 82, Math.abs(lz)));
        sh += westRidge * 18.0;

        // Danau Toba Caldera Basin (-14, -6)
        const tobaDist = Math.hypot((lx + 14) / 1.25, lz + 6);
        if (tobaDist < 48) {
          const rim = Math.exp(-Math.pow((tobaDist - 35) / 8.0, 2)) * 9.5;
          const bowl = 1 - smoothstep(16, 32, tobaDist);
          sh += rim;
          sh = THREE.MathUtils.lerp(sh, 1.2, bowl * 0.92);

          // Pulau Samosir inside Danau Toba
          const samosirDist = Math.hypot((lx + 12) / 1.15, lz + 6);
          if (samosirDist < 14) {
            const st = 1 - samosirDist / 14;
            sh = Math.max(sh, 3.6 + Math.pow(st, 0.68) * 6.4);
          }
        }

        // East Rumah Bolon & Trailhead clearing (46, 26) + Harbor (78, 36)
        const villageFlat = 1 - smoothstep(10, 22, Math.hypot(lx - 44, lz - 24));
        if (villageFlat > 0) sh = THREE.MathUtils.lerp(sh, 4.4, villageFlat);
        const harborFlat = 1 - smoothstep(8, 20, Math.hypot(lx - 72, lz - 36));
        if (harborFlat > 0) sh = THREE.MathUtils.lerp(sh, 1.8, harborFlat);

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, sh, mask));
      }
      break;
    }

    case 'jawa_tengah': {
      // Kedu Valley rice plains, Candi Borobudur stepped monument hill at (0, -6), Gunung Merapi at (-42, -52)
      const mask = ellipseMask(lx, lz, 0, 8, 98, 86, 0.08, edgeNoise);
      if (mask > 0.001) {
        let jth = 2.55 + n1 * 0.5 + n2 * 0.25;

        // Gunung Merapi smoking stratovolcano in NW (-42, -52)
        const merapiDist = Math.hypot(lx + 42, lz + 52);
        if (merapiDist < 46) {
          const mt = 1 - merapiDist / 46;
          const ang = Math.atan2(lz + 52, lx + 42);
          const gullies = Math.sin(ang * 13) * 1.15 * smoothstep(8, 22, merapiDist);
          const crater = (1 - smoothstep(4, 10.5, merapiDist)) * 8.5;
          jth = Math.max(jth, 2.8 + Math.pow(mt, 1.2) * 39 + gullies - crater);
        }

        // Gently elevated natural mound beneath Candi Borobudur (0, -6)
        const boroDist = Math.hypot(lx, lz + 6);
        if (boroDist < 28) {
          const bt = 1 - smoothstep(15, 28, boroDist);
          jth = THREE.MathUtils.lerp(jth, 4.1, bt * 0.92);
        }

        // Flat green sawah rice plain around South-East (trailhead 0,34 & airstrip 42,46)
        const sawahFlat = 1 - smoothstep(16, 36, Math.hypot(lx - 18, lz - 36));
        if (sawahFlat > 0) jth = THREE.MathUtils.lerp(jth, 2.2, sawahFlat * 0.85);

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, jth, mask));
      }
      break;
    }

    case 'jawa_timur': {
      // Lautan Pasir volcanic plain (flat y~2.75), Gunung Bromo (-26, -6), Gunung Batok (16, -24), Mist Ridge (-56, 34)
      const mask = ellipseMask(lx, lz, 4, 2, 100, 88, 0.06, edgeNoise);
      if (mask > 0.001) {
        let jeh = 2.75 + n1 * 0.4 + n2 * 0.22;

        // Gunung Bromo active crater cone (-26, -6)
        const bromoD = Math.hypot(lx + 26, lz + 6);
        if (bromoD < 44) {
          const t = 1 - bromoD / 44;
          const ang = Math.atan2(lz + 6, lx + 26);
          const gullies = (Math.sin(ang * 14) * 1.0 + Math.cos(ang * 20) * 0.45) * smoothstep(8, 22, bromoD);
          const crater = (1 - smoothstep(5, 12.5, bromoD)) * 12.5;
          jeh = Math.max(jeh, 2.6 + Math.pow(t, 1.26) * 36 + gullies - crater);
        }

        // Fluted Gunung Batok (16, -24)
        const batokD = Math.hypot(lx - 16, lz + 24);
        if (batokD < 24) {
          const ang = Math.atan2(lz + 24, lx - 16);
          const flutes = Math.cos(ang * 16) * 0.68 * smoothstep(3, 12, batokD);
          jeh = Math.max(jeh, 2.6 + Math.pow(1 - batokD / 24, 1.15) * 23 + flutes);
        }

        // Flat Horse Meadow & Trailhead (42, 22)
        const flatSand = 1 - smoothstep(14, 34, Math.hypot(lx - 38, lz - 24));
        if (flatSand > 0) jeh = THREE.MathUtils.lerp(jeh, 2.65, flatSand * 0.88);

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, jeh, mask));
      }
      break;
    }

    case 'ntt': {
      // Pulau Padar iconic narrow ridge connecting 3 coastal bays + dry savanna hills + Komodo territory
      const bayCarveA = Math.exp(-Math.pow((lx + 28) / 22, 2) - Math.pow((lz + 24) / 22, 2));
      const bayCarveB = Math.exp(-Math.pow((lx - 32) / 24, 2) - Math.pow((lz + 18) / 22, 2));
      const mask = ellipseMask(lx, lz, 0, 6, 94, 82, -0.25, edgeNoise + (bayCarveA + bayCarveB) * 0.36);
      if (mask > 0.001) {
        let nh = 2.6 + n1 * 1.1 + n2 * 0.45;
        // Padar dramatic central spine ridge
        const ridgeD = Math.abs(lx * 0.82 - lz * 0.56);
        const ridgeLift = Math.exp(-Math.pow(ridgeD / 14, 2)) * (1 - smoothstep(40, 74, Math.hypot(lx, lz)));
        nh += ridgeLift * (14.5 + Math.sin(lz * 0.08) * 3.5);

        // Peak overlooking the 3 bays at (6, -12)
        const peakD = Math.hypot(lx - 6, lz + 12);
        if (peakD < 26) nh = Math.max(nh, 4.5 + Math.pow(1 - peakD / 26, 0.95) * 18);

        // Savanna Komodo clearing at (-24, 34) & airstrip (34, 48)
        const flatCamp = 1 - smoothstep(10, 24, Math.hypot(lx + 24, lz - 34));
        if (flatCamp > 0) nh = THREE.MathUtils.lerp(nh, 2.45, flatCamp * 0.86);
        const flatAir = 1 - smoothstep(8, 18, Math.hypot(lx - 34, lz - 48));
        if (flatAir > 0) nh = THREE.MathUtils.lerp(nh, 2.0, flatAir * 0.9);

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, nh, mask));
      }
      break;
    }

    case 'kalimantan': {
      // Dense equatorial rainforest plateau bisected by wide Sungai Kapuas with wooden bridge at lz = -10
      const mask = ellipseMask(lx, lz, 0, 4, 102, 88, 0.1, edgeNoise);
      if (mask > 0.001) {
        let kh = 3.25 + Math.sin(lx * 0.045) * 1.8 + Math.cos(lz * 0.048) * 1.6 + n2 * 0.4;

        const riverX = getKalimantanRiverLocalX(lz);
        const riverDist = Math.abs(lx - riverX);
        const riverCarve = 1 - smoothstep(7.2, 15.0, riverDist);
        kh = THREE.MathUtils.lerp(kh, -2.55, riverCarve);

        // Flatten bridgehead approaches along lz = -10
        const bridgeApproach =
          (1 - smoothstep(3.5, 9, Math.abs(lz - KALIMANTAN_BRIDGE_LOCAL_Z))) *
          smoothstep(8, 13, riverDist) *
          (1 - smoothstep(20, 32, riverDist));
        if (bridgeApproach > 0) kh = THREE.MathUtils.lerp(kh, 2.65, bridgeApproach * 0.9);

        // Flat bank around Rumah Panjang (-28, -16) & trailhead (38, 34)
        const longhouseFlat = 1 - smoothstep(9, 18, Math.hypot(lx + 28, lz + 16));
        if (longhouseFlat > 0) kh = THREE.MathUtils.lerp(kh, 2.9, longhouseFlat * 0.9);
        const harborFlat = 1 - smoothstep(8, 18, Math.hypot(lx - 20, lz - 58));
        if (harborFlat > 0) kh = THREE.MathUtils.lerp(kh, 1.8, harborFlat * 0.9);

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, kh, mask));
      }
      break;
    }

    case 'sulawesi_selatan': {
      // Misty Tana Toraja limestone highlands, valley floor for Tongkonan village at (0, 6)
      const mask = ellipseMask(lx, lz, 0, 6, 98, 86, 0.14, edgeNoise);
      if (mask > 0.001) {
        let th = 4.2 + n1 * 1.6 + n2 * 0.55;

        // Surrounding dramatic Toraja karst hills ring (radius 34..82)
        const vDist = Math.hypot(lx / 1.1, lz - 4);
        if (vDist > 26 && vDist < 84) {
          const hillRing = Math.sin(Math.atan2(lz - 4, lx) * 5 + 0.5) * 0.35 + 0.65;
          const bump = Math.sin(((vDist - 26) / 58) * Math.PI);
          th += bump * hillRing * 18.5;
        }

        // Flat valley village plaza for Tongkonan row (0, -4 .. +36)
        const valleyFlat = 1 - smoothstep(14, 30, Math.hypot(lx, lz - 12));
        if (valleyFlat > 0) th = THREE.MathUtils.lerp(th, 3.1, valleyFlat * 0.92);

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, th, mask));
      }
      break;
    }

    case 'maluku': {
      // Two-island Banda sea panorama:
      // 1. Banda Neira nutmeg plantation & fort island (-26, 20)
      const neiraMask = ellipseMask(lx, lz, -28, 22, 48, 42, -0.2, edgeNoise);
      if (neiraMask > 0.001) {
        let mh = 2.3 + n1 * 0.95 + n2 * 0.35;
        const groveHill = 1 - smoothstep(12, 34, Math.hypot(lx + 34, lz - 18));
        mh += groveHill * 5.2;
        const fortFlat = 1 - smoothstep(8, 16, Math.hypot(lx + 24, lz - 26));
        if (fortFlat > 0) mh = THREE.MathUtils.lerp(mh, 2.35, fortFlat * 0.9);
        h = Math.max(h, THREE.MathUtils.lerp(-4.2, mh, neiraMask));
      }

      // 2. Iconic Gunung Api Banda stratovolcano rising straight out of Banda Sea at (36, -24)
      const apiMask = ellipseMask(lx, lz, 36, -24, 36, 36, 0, edgeNoise * 0.8);
      if (apiMask > 0.001) {
        const dApi = Math.hypot(lx - 36, lz + 24);
        const t = Math.max(0, 1 - dApi / 35);
        const coneH = 0.6 + Math.pow(t, 1.15) * 34 - (1 - smoothstep(3.5, 8.5, dApi)) * 7.5;
        h = Math.max(h, THREE.MathUtils.lerp(-4.2, coneH, apiMask));
      }
      break;
    }

    case 'papua': {
      // Three-zone Papua diorama across [-120..+120]:
      // West (lx = -95 .. -30): Turquoise lagoon & Raja Ampat limestone karst islets!
      const lagoonShelf = 1 - smoothstep(28, 65, Math.hypot(lx + 62, lz));
      if (lagoonShelf > 0) {
        h = Math.max(h, THREE.MathUtils.lerp(-4.2, -1.55 + n2 * 0.3, lagoonShelf));
      }
      const karsts: Array<[number, number, number, number]> = [
        [-74, -22, 13, 15.5],
        [-52, -38, 15, 19.5],
        [-58, 22, 12.5, 15.0],
        [-86, 12, 14, 17.5],
        [-42, 4, 10, 10.5]
      ];
      for (let i = 0; i < karsts.length; i++) {
        const [kx, kz, kr, kh] = karsts[i];
        const d = Math.hypot(lx - kx, lz - kz) + Math.sin(Math.atan2(lz - kz, lx - kx) * 5 + i) * 1.05;
        if (d < kr) {
          const t = 1 - d / kr;
          h = Math.max(h, -2.0 + Math.pow(t, 0.52) * (kh + 2.0));
        }
      }

      // Center & East (lx = -28 .. +105): Lembah Baliem (Honai village around -4, +12) -> Snow-capped Puncak Jaya (+58, -26)
      const mainlandMask = ellipseMask(lx, lz, 32, 2, 74, 78, 0.08, edgeNoise);
      if (mainlandMask > 0.001) {
        let ph = 3.1 + n1 * 1.1 + n2 * 0.4;

        // Flat fertile Lembah Baliem valley around (-4, +12) & trailhead (-12, 22)
        const valleyFlat = 1 - smoothstep(14, 30, Math.hypot(lx + 4, lz - 12));
        if (valleyFlat > 0) ph = THREE.MathUtils.lerp(ph, 2.8, valleyFlat * 0.92);

        // Towering Puncak Jaya (Carstensz Pyramid) jagged alpine ridge (+58, -26)
        const jayaDist = Math.hypot((lx - 58) / 1.15, lz + 26);
        if (jayaDist < 42) {
          const jt = 1 - jayaDist / 42;
          const crags =
            Math.abs(Math.sin(lx * 0.18 + lz * 0.14)) * 4.2 * smoothstep(6, 22, jayaDist);
          ph = Math.max(ph, 3.2 + Math.pow(jt, 1.08) * 44 + crags);
        }

        h = Math.max(h, THREE.MathUtils.lerp(-4.2, ph, mainlandMask));
      }
      break;
    }
  }

  return h;
}

/**
 * Evaluates stone cobblestone paths & dirt walking trails inside a location's local coords.
 */
export function getLocationPathFactors(
  locId: IslandZoneId,
  lx: number,
  lz: number
): { stone: number; dirt: number } {
  let stone = 0;
  let dirt = 0;

  if (locId === 'bali') {
    if (lz >= -14 && lz <= 82 && Math.abs(lx) < 18) {
      const dist = Math.abs(lx - getBaliStonePathLocalX(lz));
      const hw = Math.abs(lz) < 10 ? 4.2 : 2.3;
      stone = Math.max(stone, 1 - smoothstep(hw * 0.55, hw * 1.35, dist));
    }
    if (lx >= -52 && lx <= 2 && lz > -12 && lz < 24) {
      const tz = 6 + Math.sin(lx * 0.08) * 4.5;
      dirt = Math.max(dirt, 1 - smoothstep(1.8, 4.0, Math.abs(lz - tz)));
    }
  } else if (locId === 'sumatera_utara') {
    if (lx >= 20 && lx <= 78 && lz > -4 && lz < 46) {
      const sz = getSumutTrailLocalZ(lx);
      dirt = Math.max(dirt, 1 - smoothstep(1.9, 4.2, Math.abs(lz - sz)));
    }
  } else if (locId === 'jawa_tengah') {
    if (Math.abs(lx) < 12 && lz >= -20 && lz <= 80) {
      stone = Math.max(stone, 1 - smoothstep(2.0, 4.6, Math.abs(lx)));
    }
  } else if (locId === 'jawa_timur') {
    if (lx >= -22 && lx <= 46 && lz > -12 && lz < 38) {
      const jz = getJatimTrailLocalZ(lx);
      dirt = Math.max(dirt, 1 - smoothstep(2.2, 4.8, Math.abs(lz - jz)));
    }
  } else if (locId === 'ntt') {
    if (lx >= -32 && lx <= 16 && lz > -18 && lz < 42) {
      const t = THREE.MathUtils.clamp((lx + 24) / 34, 0, 1);
      const tz = 34 - t * 44;
      dirt = Math.max(dirt, 1 - smoothstep(1.8, 4.0, Math.abs(lz - tz)));
    }
  } else if (locId === 'kalimantan') {
    if (lx > -36 && lx < 44 && lz > -34 && lz < 72) {
      if (lz >= -14 && lx > 10) {
        const tx = 20 + Math.sin(lz * 0.08) * 3.5;
        dirt = Math.max(dirt, 1 - smoothstep(1.8, 4.0, Math.abs(lx - tx)));
      }
      if (lx < -6 && Math.abs(lz + 12) < 14) {
        dirt = Math.max(dirt, 1 - smoothstep(1.8, 4.0, Math.abs(lz + 12)));
      }
    }
  } else if (locId === 'sulawesi_selatan') {
    if (Math.abs(lx) < 12 && lz >= -28 && lz <= 46) {
      stone = Math.max(stone, 1 - smoothstep(2.0, 4.4, Math.abs(lx - Math.sin(lz * 0.07) * 2)));
    }
  } else if (locId === 'maluku') {
    if (lx > -72 && lx < -12 && lz > 6 && lz < 62) {
      const tx = -26 - smoothstep(24, 58, lz) * 38;
      dirt = Math.max(dirt, 1 - smoothstep(1.8, 4.0, Math.abs(lx - tx)));
    }
  } else if (locId === 'papua') {
    if (lx > -32 && lx < 36 && lz > -16 && lz < 42) {
      dirt = Math.max(dirt, 1 - smoothstep(1.8, 4.0, Math.abs(lz - 12 - Math.sin(lx * 0.08) * 4)));
    }
  }

  return { stone, dirt };
}

/**
 * Determines which location is currently nearest and whether the player is on land or open sea.
 */
export function getIslandZoneAndBiome(
  x: number,
  z: number
): { biome: RealisticBiomeId; activeZone: IslandZoneId } {
  let closestId: IslandZoneId = currentActiveTerrainLocation;
  let minDist = Infinity;

  for (let i = 0; i < NUSANTARA_DESTINATIONS.length; i++) {
    const d = NUSANTARA_DESTINATIONS[i];
    const dist = Math.hypot(x - d.position[0], z - d.position[1]);
    if (dist < minDist) {
      minDist = dist;
      closestId = d.id;
    }
  }

  const h = getTerrainHeightAt(x, z);
  if (h < WATER_LEVEL_Y - 0.12 && minDist > 92) {
    return { biome: 'laut_nusantara', activeZone: closestId };
  }

  return { biome: closestId, activeZone: closestId };
}

export function getBiomeAtRealistic(x: number, z: number): RealisticBiomeId {
  return getIslandZoneAndBiome(x, z).biome;
}

/**
 * Global terrain height lookup:
 * - Inside active location's 240m x 240m patch: returns exact high-detail local terrain height.
 * - Anywhere else across Indonesia: checks Natural Earth coastline polygon to provide low-cost base island collision!
 */
export function getTerrainHeightAt(x: number, z: number): number {
  const activeDest = getDestinationById(currentActiveTerrainLocation);
  const lx = x - activeDest.position[0];
  const lz = z - activeDest.position[1];

  if (Math.abs(lx) <= LOCAL_TERRAIN_HALF && Math.abs(lz) <= LOCAL_TERRAIN_HALF) {
    return getLocationLocalHeightAt(currentActiveTerrainLocation, lx, lz);
  }

  // Fallback to Natural Earth coastlines when boating/flying anywhere else in Nusantara
  if (isWorldPosOnIndonesiaLand(x, z)) {
    return 2.15 + Math.sin(x * 0.05) * Math.cos(z * 0.05) * 0.75;
  }

  return -4.2;
}

/**
 * Returns walkable Y surface height including Kalimantan's Sungai Kapuas wooden bridge
 * and harbor piers at every active island.
 */
export function getWalkableSurfaceHeightAt(x: number, z: number): number {
  let y = getTerrainHeightAt(x, z);
  const activeDest = getDestinationById(currentActiveTerrainLocation);
  const lx = x - activeDest.position[0];
  const lz = z - activeDest.position[1];

  if (currentActiveTerrainLocation === 'kalimantan') {
    if (Math.abs(lz - KALIMANTAN_BRIDGE_LOCAL_Z) <= KALIMANTAN_BRIDGE_HALF_WIDTH) {
      const riverX = getKalimantanRiverLocalX(KALIMANTAN_BRIDGE_LOCAL_Z);
      const distFromMid = Math.abs(lx - riverX);
      if (distFromMid <= 16.5) {
        const archT = Math.max(0, 1 - Math.pow(distFromMid / 16.5, 2));
        y = Math.max(y, KALIMANTAN_BRIDGE_DECK_Y + archT * 1.15);
      }
    }
    // South harbor pier around (0, 62..80)
    if (Math.abs(lx) <= 1.8 && lz >= 60 && lz <= 80) {
      y = Math.max(y, WATER_LEVEL_Y + 0.85);
    }
  }

  // Harbor wooden piers for the remaining 8 locations
  if (currentActiveTerrainLocation === 'bali' && Math.abs(lx) <= 1.8 && lz >= 64 && lz <= 82) {
    y = Math.max(y, WATER_LEVEL_Y + 0.85);
  } else if (currentActiveTerrainLocation === 'sumatera_utara') {
    if (Math.abs(lz - 36) <= 1.8 && lx >= 64 && lx <= 80) {
      y = Math.max(y, WATER_LEVEL_Y + 0.85);
    }
    // Wooden causeway connecting Danau Toba shore (16, 4) across water to Pulau Samosir (-4, -2)
    if (Math.abs(lz - 2) <= 1.6 && lx >= -4 && lx <= 18) {
      y = Math.max(y, DANAU_TOBA_WATER_Y + 0.55);
    }
  } else if (currentActiveTerrainLocation === 'jawa_tengah' && Math.abs(lx) <= 1.8 && lz >= 66 && lz <= 84) {
    y = Math.max(y, WATER_LEVEL_Y + 0.85);
  } else if (currentActiveTerrainLocation === 'jawa_timur' && Math.abs(lx - 58) <= 1.8 && lz >= -78 && lz <= -58) {
    y = Math.max(y, WATER_LEVEL_Y + 0.85);
  } else if (currentActiveTerrainLocation === 'ntt' && Math.abs(lx + 68) <= 1.8 && lz >= 54 && lz <= 72) {
    y = Math.max(y, WATER_LEVEL_Y + 0.85);
  } else if (currentActiveTerrainLocation === 'sulawesi_selatan' && Math.abs(lz - 62) <= 1.8 && lx >= -76 && lx <= -56) {
    y = Math.max(y, WATER_LEVEL_Y + 0.85);
  } else if (currentActiveTerrainLocation === 'maluku' && Math.abs(lz - 56) <= 1.8 && lx >= -72 && lx <= -52) {
    y = Math.max(y, WATER_LEVEL_Y + 0.85);
  } else if (currentActiveTerrainLocation === 'papua' && Math.abs(lz - 48) <= 1.8 && lx >= -84 && lx <= -62) {
    y = Math.max(y, WATER_LEVEL_Y + 0.85);
  }

  return y;
}

/**
 * Creates a lightweight 240m x 240m detailed terrain mesh ONLY for the currently active location.
 * Placed locally at (0,0,0) inside that location's group (which sits at `loc.position`).
 */
export function createActiveLocationTerrainMesh(
  locId: IslandZoneId,
  detailBumpMap: THREE.Texture,
  rainforestFloor?: { map: THREE.Texture; roughnessMap: THREE.Texture }
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(
    LOCAL_TERRAIN_SIZE,
    LOCAL_TERRAIN_SIZE,
    LOCAL_TERRAIN_SEGMENTS,
    LOCAL_TERRAIN_SEGMENTS
  );
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const count = posAttr.count;
  const colors = new Float32Array(count * 3);
  const forestMasks = new Float32Array(count);

  const cGrassBright = new THREE.Color(0x529f2c);
  const cGrassDeep = new THREE.Color(0x275d1b);
  const cJungleFloor = new THREE.Color(0x233d1b);
  const cSavannaDry = new THREE.Color(0xa6894c);
  const cSavannaOlive = new THREE.Color(0x697034);
  const cSandSea = new THREE.Color(0xb8a384);
  const cSandWhite = new THREE.Color(0xefe4c8);
  const cKarstRock = new THREE.Color(0x7c7e74);
  const cVolcanicAsh = new THREE.Color(0x665c52);
  const cVolcanicCrater = new THREE.Color(0x3a302b);
  const cPathMossStone = new THREE.Color(0x716a5c);
  const cDirtTrail = new THREE.Color(0x785936);
  const cSeaBed = new THREE.Color(0x164e63);
  const cSnowPeak = new THREE.Color(0xf1f5f9);
  const cWork = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    const y = getLocationLocalHeightAt(locId, lx, lz);
    posAttr.setY(i, y);

    const { stone: pathFactor, dirt: dirtFactor } = getLocationPathFactors(locId, lx, lz);
    const micro = 0.5 + 0.5 * Math.sin(lx * 0.25 + lz * 0.21);
    let fMask = 0;

    if (y < WATER_LEVEL_Y - 0.6) {
      cWork.copy(cSeaBed).lerp(cSandWhite, locId === 'papua' || locId === 'maluku' ? 0.45 : 0.15);
    } else if (y < WATER_LEVEL_Y + 0.65) {
      cWork.copy(cSandWhite);
    } else {
      switch (locId) {
        case 'bali': {
          if (lx < -10) {
            const stepFrac = ((y - 2.0) / 1.6) % 1;
            cWork.copy(cGrassBright).lerp(cGrassDeep, stepFrac > 0.72 ? 0.55 : micro * 0.22);
          } else if (Math.hypot(lx - 36, lz + 42) < 38 && y > 11) {
            cWork.copy(cVolcanicAsh).lerp(cVolcanicCrater, micro * 0.4);
          } else {
            cWork.copy(cGrassDeep).lerp(cGrassBright, 0.45 + micro * 0.28);
          }
          break;
        }
        case 'sumatera_utara': {
          const tobaD = Math.hypot((lx + 14) / 1.25, lz + 6);
          if (tobaD < 32 && Math.hypot((lx + 12) / 1.15, lz + 6) > 12 && y < 4.1) {
            cWork.copy(cSandWhite).lerp(cJungleFloor, 0.4);
          } else {
            cWork.copy(cJungleFloor).lerp(cGrassDeep, 0.28 + micro * 0.34);
            fMask = smoothstep(WATER_LEVEL_Y + 0.8, WATER_LEVEL_Y + 2.0, y) * (1 - dirtFactor * 0.65);
          }
          break;
        }
        case 'jawa_tengah': {
          if (Math.hypot(lx + 42, lz + 52) < 36 && y > 9) {
            cWork.copy(cVolcanicAsh).lerp(cVolcanicCrater, micro * 0.45);
          } else {
            cWork.copy(cGrassBright).lerp(cGrassDeep, 0.25 + micro * 0.35);
          }
          break;
        }
        case 'jawa_timur': {
          if (Math.hypot(lx + 26, lz + 6) < 13) {
            cWork.copy(cVolcanicCrater);
          } else if (y > 8.5) {
            cWork.copy(cVolcanicAsh).lerp(cVolcanicCrater, micro * 0.45);
          } else {
            cWork.copy(cSandSea).lerp(cVolcanicAsh, 0.28 + micro * 0.22);
          }
          break;
        }
        case 'ntt': {
          cWork.copy(cSavannaDry).lerp(cSavannaOlive, micro * 0.55 + (y > 8 ? 0.2 : 0));
          break;
        }
        case 'kalimantan': {
          const rDist = Math.abs(lx - getKalimantanRiverLocalX(lz));
          if (rDist < 15.0) {
            cWork.copy(cDirtTrail).lerp(cSandWhite, 0.32);
          } else {
            cWork.copy(cJungleFloor).lerp(cGrassDeep, 0.32 + micro * 0.32);
            fMask = smoothstep(WATER_LEVEL_Y + 0.8, WATER_LEVEL_Y + 2.0, y) * (1 - dirtFactor * 0.65);
          }
          break;
        }
        case 'sulawesi_selatan': {
          cWork.copy(cGrassDeep).lerp(cGrassBright, 0.42 + micro * 0.28);
          if (y > 11) cWork.lerp(cKarstRock, 0.35);
          break;
        }
        case 'maluku': {
          if (Math.hypot(lx - 36, lz + 24) < 34 && y > 7.5) {
            cWork.copy(cVolcanicAsh).lerp(cVolcanicCrater, micro * 0.45);
          } else {
            cWork.copy(cJungleFloor).lerp(cGrassBright, 0.44 + micro * 0.28);
            fMask = smoothstep(WATER_LEVEL_Y + 0.9, WATER_LEVEL_Y + 2.2, y) * 0.55;
          }
          break;
        }
        case 'papua': {
          if (lx < -28) {
            if (y < 4.5) {
              cWork.copy(cSandWhite).lerp(cKarstRock, 0.4);
            } else {
              cWork.copy(cKarstRock).lerp(cGrassDeep, 0.5 + micro * 0.25);
            }
          } else if (y > 26 && lx > 30) {
            const snowBlend = smoothstep(26, 36, y);
            cWork.copy(cKarstRock).lerp(cSnowPeak, snowBlend);
          } else if (y > 14 && lx > 25) {
            cWork.copy(cKarstRock).lerp(cGrassDeep, 0.35);
          } else {
            cWork.copy(cGrassDeep).lerp(cGrassBright, 0.46 + micro * 0.3);
          }
          break;
        }
      }
    }

    if (dirtFactor > 0.02) cWork.lerp(cDirtTrail, dirtFactor * 0.8);
    if (pathFactor > 0.02) cWork.lerp(cPathMossStone, pathFactor * 0.88);

    forestMasks[i] = fMask;
    colors[i * 3] = cWork.r;
    colors[i * 3 + 1] = cWork.g;
    colors[i * 3 + 2] = cWork.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aForestMask', new THREE.BufferAttribute(forestMasks, 1));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: detailBumpMap,
    bumpScale: 0.22,
    roughness: 0.85,
    metalness: 0.04
  });

  if (rainforestFloor) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uForestFloorMap = { value: rainforestFloor.map };
      shader.uniforms.uForestFloorRough = { value: rainforestFloor.roughnessMap };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute float aForestMask;
          varying float vForestMask;
          varying vec2 vTerrainWorldXZ;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vForestMask = aForestMask;
          vTerrainWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uForestFloorMap;
          uniform sampler2D uForestFloorRough;
          varying float vForestMask;
          varying vec2 vTerrainWorldXZ;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (vForestMask > 0.01) {
            vec2 floorUv = vTerrainWorldXZ * 0.14;
            vec3 floorTex = texture2D(uForestFloorMap, floorUv).rgb;
            vec3 floorFine = texture2D(uForestFloorMap, floorUv * 2.3 + vec2(0.37, 0.71)).rgb;
            vec3 richForestSoil = mix(floorTex, floorFine, 0.35) * 1.42;
            diffuseColor.rgb = mix(diffuseColor.rgb, richForestSoil, vForestMask * 0.86);
          }`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if (vForestMask > 0.01) {
            float floorR = texture2D(uForestFloorRough, vTerrainWorldXZ * 0.14).r;
            roughnessFactor = mix(roughnessFactor, clamp(floorR * 0.95, 0.52, 0.96), vForestMask * 0.85);
          }`
        );
    };
    mat.customProgramCacheKey = () => `rainforest-floor-pbr-${locId}`;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}
