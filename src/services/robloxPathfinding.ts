import { Vector3D } from '../types/roblox';

export interface Obstacle {
  x: number;
  z: number;
  radius: number;
  width: number;
  depth: number;
}

export const BASEPLATE_OBSTACLES: Obstacle[] = [
  { x: 8, z: 4, radius: 3.5, width: 4, depth: 4 },
  { x: -6, z: 2, radius: 3, width: 3, depth: 5 },
  { x: 12, z: -4, radius: 3, width: 4, depth: 3 },
  { x: -10, z: -12, radius: 4, width: 6, depth: 3 },
  { x: 4, z: 14, radius: 3.5, width: 4, depth: 4 },
];

/**
 * Grid-based A* pathfinding calculation mimicking Roblox PathfindingService
 */
export function computeRobloxPath(
  start: Vector3D,
  target: Vector3D,
  obstacles: Obstacle[] = BASEPLATE_OBSTACLES
): Vector3D[] {
  // If direct line of sight has no obstacle, return direct path
  const directBlocked = isLineBlocked(start, target, obstacles);
  if (!directBlocked) {
    return [
      { x: start.x, y: 0, z: start.z },
      { x: target.x, y: 0, z: target.z },
    ];
  }

  // A* grid search
  const gridSize = 2.0; // 2 studs resolution
  const minX = -25;
  const maxX = 25;
  const minZ = -25;
  const maxZ = 25;

  const toKey = (x: number, z: number) => `${Math.round(x / gridSize)},${Math.round(z / gridSize)}`;
  const fromKey = (k: string) => {
    const [gx, gz] = k.split(',').map(Number);
    return { x: gx * gridSize, y: 0, z: gz * gridSize };
  };

  const startKey = toKey(start.x, start.z);
  const targetKey = toKey(target.x, target.z);

  const openSet = new Set<string>([startKey]);
  const cameFrom = new Map<string, string>();

  const gScore = new Map<string, number>();
  gScore.set(startKey, 0);

  const fScore = new Map<string, number>();
  const dist = (a: Vector3D, b: Vector3D) => Math.hypot(a.x - b.x, a.z - b.z);
  fScore.set(startKey, dist(start, target));

  const isBlocked = (pt: { x: number; z: number }) => {
    for (const obs of obstacles) {
      if (Math.hypot(pt.x - obs.x, pt.z - obs.z) < obs.radius + 1.2) {
        return true;
      }
    }
    return false;
  };

  let iterations = 0;
  const maxIterations = 500;

  while (openSet.size > 0 && iterations < maxIterations) {
    iterations++;

    // Find node in openSet with lowest fScore
    let currentKey = '';
    let lowestF = Infinity;
    for (const key of openSet) {
      const score = fScore.get(key) ?? Infinity;
      if (score < lowestF) {
        lowestF = score;
        currentKey = key;
      }
    }

    if (currentKey === targetKey || dist(fromKey(currentKey), target) < gridSize * 1.5) {
      // Reconstruct path
      const path: Vector3D[] = [{ x: target.x, y: 0, z: target.z }];
      let curr = currentKey;
      while (cameFrom.has(curr)) {
        path.unshift(fromKey(curr));
        curr = cameFrom.get(curr)!;
      }
      path.unshift({ x: start.x, y: 0, z: start.z });
      return smoothPath(path, obstacles);
    }

    openSet.delete(currentKey);
    const currentPt = fromKey(currentKey);

    // 8-directional neighbors
    const neighbors = [
      { x: currentPt.x + gridSize, z: currentPt.z },
      { x: currentPt.x - gridSize, z: currentPt.z },
      { x: currentPt.x, z: currentPt.z + gridSize },
      { x: currentPt.x, z: currentPt.z - gridSize },
      { x: currentPt.x + gridSize, z: currentPt.z + gridSize },
      { x: currentPt.x - gridSize, z: currentPt.z - gridSize },
      { x: currentPt.x + gridSize, z: currentPt.z - gridSize },
      { x: currentPt.x - gridSize, z: currentPt.z + gridSize },
    ];

    for (const n of neighbors) {
      if (n.x < minX || n.x > maxX || n.z < minZ || n.z > maxZ) continue;
      if (isBlocked(n)) continue;

      const nKey = toKey(n.x, n.z);
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + dist(currentPt, { x: n.x, y: 0, z: n.z });

      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, currentKey);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + dist({ x: n.x, y: 0, z: n.z }, target));
        openSet.add(nKey);
      }
    }
  }

  // Fallback: direct line
  return [
    { x: start.x, y: 0, z: start.z },
    { x: target.x, y: 0, z: target.z },
  ];
}

function isLineBlocked(a: Vector3D, b: Vector3D, obstacles: Obstacle[]): boolean {
  const steps = 15;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = a.x + (b.x - a.x) * t;
    const pz = a.z + (b.z - a.z) * t;

    for (const obs of obstacles) {
      if (Math.hypot(px - obs.x, pz - obs.z) < obs.radius + 0.8) {
        return true;
      }
    }
  }
  return false;
}

function smoothPath(path: Vector3D[], obstacles: Obstacle[]): Vector3D[] {
  if (path.length <= 2) return path;
  const smoothed: Vector3D[] = [path[0]];
  let currentIdx = 0;

  while (currentIdx < path.length - 1) {
    let furthest = currentIdx + 1;
    for (let testIdx = path.length - 1; testIdx > currentIdx + 1; testIdx--) {
      if (!isLineBlocked(path[currentIdx], path[testIdx], obstacles)) {
        furthest = testIdx;
        break;
      }
    }
    smoothed.push(path[furthest]);
    currentIdx = furthest;
  }

  return smoothed;
}
