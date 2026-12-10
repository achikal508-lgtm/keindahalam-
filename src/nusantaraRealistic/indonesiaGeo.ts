import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import indonesiaGeoJson from '../data/indonesiaCoastline.json';

/**
 * Projection constants for converting real-world WGS84 [lon, lat] (Indonesia: 95°E..141°E, -11°S..6°N)
 * into uniform Three.js world coordinates (X = East, -Z = North), preserving relative island sizes,
 * coastline shapes, and true inter-island compass bearings.
 */
export const GEO_LON_CENTER = 118.0;
export const GEO_LAT_CENTER = -2.2;
export const GEO_COS_LAT = Math.cos((GEO_LAT_CENTER * Math.PI) / 180);
export const GEO_SCALE_DEG = 72.0; // 72m per degree -> ~3,310m Sabang to Merauke

export const MAP_LON_MIN = 94.5;
export const MAP_LON_MAX = 141.6;
export const MAP_LAT_MIN = -11.5;
export const MAP_LAT_MAX = 6.4;

export interface IndonesiaPolygonCache {
  ring: Array<[number, number]>; // [lon, lat]
  worldRing: Array<[number, number]>; // [x, z]
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
  areaDeg2: number;
}

export function geoToWorld(lon: number, lat: number): [number, number] {
  const x = (lon - GEO_LON_CENTER) * GEO_COS_LAT * GEO_SCALE_DEG;
  const z = -(lat - GEO_LAT_CENTER) * GEO_SCALE_DEG;
  return [x, z];
}

export function worldToGeo(x: number, z: number): [number, number] {
  const lon = GEO_LON_CENTER + x / (GEO_COS_LAT * GEO_SCALE_DEG);
  const lat = GEO_LAT_CENTER - z / GEO_SCALE_DEG;
  return [lon, lat];
}

export function geoToMapSvg(
  lon: number,
  lat: number,
  width = 320,
  height = 128,
  padX = 6,
  padY = 6
): [number, number] {
  const u = (lon - MAP_LON_MIN) / (MAP_LON_MAX - MAP_LON_MIN);
  const v = (MAP_LAT_MAX - lat) / (MAP_LAT_MAX - MAP_LAT_MIN);
  return [
    padX + u * (width - padX * 2),
    padY + v * (height - padY * 2)
  ];
}

export function worldToMapSvg(
  x: number,
  z: number,
  width = 320,
  height = 128,
  padX = 6,
  padY = 6
): [number, number] {
  const [lon, lat] = worldToGeo(x, z);
  return geoToMapSvg(lon, lat, width, height, padX, padY);
}

type MultiPolyCoords = number[][][][];
const RAW_POLYGONS = (indonesiaGeoJson as { geometry: { coordinates: MultiPolyCoords } }).geometry.coordinates;

export const INDONESIA_POLYGONS: IndonesiaPolygonCache[] = RAW_POLYGONS.map((poly) => {
  const outer = poly[0] as Array<[number, number]>;
  let minLon = 999;
  let maxLon = -999;
  let minLat = 999;
  let maxLat = -999;
  let area2 = 0;

  const worldRing: Array<[number, number]> = [];
  for (let i = 0; i < outer.length; i++) {
    const [lon, lat] = outer[i];
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    worldRing.push(geoToWorld(lon, lat));

    const next = outer[(i + 1) % outer.length];
    area2 += lon * next[1] - next[0] * lat;
  }

  return {
    ring: outer,
    worldRing,
    minLon,
    maxLon,
    minLat,
    maxLat,
    areaDeg2: Math.abs(area2) * 0.5
  };
});

/**
 * Generates an SVG path string for all Natural Earth Indonesian islands in a target viewport.
 */
export function buildIndonesiaSvgPaths(width: number, height: number, padX = 6, padY = 6): string {
  const chunks: string[] = [];
  for (let i = 0; i < INDONESIA_POLYGONS.length; i++) {
    const poly = INDONESIA_POLYGONS[i];
    const ring = poly.ring;
    if (ring.length < 3) continue;
    let d = '';
    for (let j = 0; j < ring.length; j++) {
      const [px, py] = geoToMapSvg(ring[j][0], ring[j][1], width, height, padX, padY);
      d += `${j === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
    }
    d += 'Z';
    chunks.push(d);
  }
  return chunks.join(' ');
}

function pointInRingLonLat(lon: number, lat: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Fast point-in-Indonesia-land check using Natural Earth polygons.
 */
export function isLonLatOnIndonesiaLand(lon: number, lat: number): boolean {
  for (let i = 0; i < INDONESIA_POLYGONS.length; i++) {
    const p = INDONESIA_POLYGONS[i];
    if (lon < p.minLon || lon > p.maxLon || lat < p.minLat || lat > p.maxLat) continue;
    if (pointInRingLonLat(lon, lat, p.ring)) return true;
  }
  return false;
}

export function isWorldPosOnIndonesiaLand(x: number, z: number): boolean {
  const [lon, lat] = worldToGeo(x, z);
  return isLonLatOnIndonesiaLand(lon, lat);
}

/**
 * Builds ONE single merged 3D archipelago base mesh directly from the Natural Earth coastline GeoJSON!
 * Every Indonesian island (Sumatra, Java, Bali, NTT, Kalimantan, Sulawesi, Maluku, Papua) is rendered
 * in its exact real coastline geometry and relative scale in a single draw call.
 */
export function createIndonesiaArchipelagoBaseMesh(waterLevelY: number): THREE.Group {
  const group = new THREE.Group();
  const landGeos: THREE.BufferGeometry[] = [];
  const shelfGeos: THREE.BufferGeometry[] = [];

  for (let i = 0; i < INDONESIA_POLYGONS.length; i++) {
    const poly = INDONESIA_POLYGONS[i];
    const ring = poly.worldRing;
    if (ring.length < 4) continue;

    // Shape in XY where shape.y maps to -worldZ after rotateX(-PI/2)
    const shape = new THREE.Shape();
    shape.moveTo(ring[0][0], -ring[0][1]);
    for (let j = 1; j < ring.length; j++) {
      shape.lineTo(ring[j][0], -ring[j][1]);
    }
    shape.closePath();

    // Subtle elevation scaled gently by island size so Sumatra/Kalimantan/Papua show natural backbone height
    const extrudeDepth = THREE.MathUtils.clamp(0.95 + Math.sqrt(poly.areaDeg2) * 0.45, 0.9, 3.2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness: 0.45,
      bevelSize: 0.55,
      bevelSegments: 1,
      curveSegments: 1
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, waterLevelY - 0.35, 0);

    // Vertex color gradient: sandy coastal shore near water, lush tropical green inland
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const cShore = new THREE.Color(0xcab68b);
    const cLush = new THREE.Color(0x2d5e27);
    const cPeak = new THREE.Color(0x1f4722);
    const cWork = new THREE.Color();

    for (let v = 0; v < pos.count; v++) {
      const vy = pos.getY(v);
      const t = THREE.MathUtils.clamp((vy - (waterLevelY + 0.05)) / Math.max(0.5, extrudeDepth), 0, 1);
      if (t < 0.28) {
        cWork.copy(cShore).lerp(cLush, t / 0.28);
      } else {
        cWork.copy(cLush).lerp(cPeak, (t - 0.28) / 0.72);
      }
      cols[v * 3] = cWork.r;
      cols[v * 3 + 1] = cWork.g;
      cols[v * 3 + 2] = cWork.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    landGeos.push(geo);

    // Shallow turquoise coastal shelf halo around major islands
    if (poly.areaDeg2 > 0.03) {
      const shelfGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.15,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 2.2,
        bevelSegments: 1,
        curveSegments: 1
      });
      shelfGeo.rotateX(-Math.PI / 2);
      shelfGeo.translate(0, waterLevelY - 0.52, 0);
      shelfGeos.push(shelfGeo);
    }
  }

  if (landGeos.length > 0) {
    const mergedLand = mergeGeometries(landGeos, false);
    landGeos.forEach((g) => g.dispose());
    if (mergedLand) {
      const landMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.04
      });
      const landMesh = new THREE.Mesh(mergedLand, landMat);
      landMesh.receiveShadow = true;
      group.add(landMesh);
    }
  }

  if (shelfGeos.length > 0) {
    const mergedShelf = mergeGeometries(shelfGeos, false);
    shelfGeos.forEach((g) => g.dispose());
    if (mergedShelf) {
      const shelfMat = new THREE.MeshStandardMaterial({
        color: 0x1e8a9c,
        roughness: 0.55,
        metalness: 0.05,
        transparent: true,
        opacity: 0.42
      });
      const shelfMesh = new THREE.Mesh(mergedShelf, shelfMat);
      group.add(shelfMesh);
    }
  }

  return group;
}
