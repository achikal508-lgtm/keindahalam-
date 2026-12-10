import { BiomeId, BlockType, ActiveWorldEntity } from './types';

export function voxelKey(x: number, y: number, z: number): string {
  return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
}

export function parseVoxelKey(key: string): [number, number, number] {
  const [x, y, z] = key.split(',').map(Number);
  return [x, y, z];
}

export function getBiomeAt(x: number, z: number): BiomeId {
  if (Math.abs(x) <= 11 && Math.abs(z) <= 11) {
    return 'garuda_center';
  }
  if (x < 0 && z < 0) return 'bromo';
  if (x >= 0 && z < 0) return 'raja_ampat';
  if (x < 0 && z >= 0) return 'bali';
  return 'kalimantan';
}

export interface GeneratedWorldData {
  blocks: Map<string, BlockType>;
  entities: ActiveWorldEntity[];
  subakClogKeys: string[];
  baliAltarPositions: Array<{ x: number; y: number; z: number }>;
  garudaPedestalPositions: Array<{ biome: Exclude<BiomeId, 'garuda_center'>; x: number; y: number; z: number }>;
}

function hash2D(x: number, z: number): number {
  const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

function setBlock(map: Map<string, BlockType>, x: number, y: number, z: number, type: BlockType) {
  map.set(voxelKey(x, y, z), type);
}

export function generateNusantaraWorld(): GeneratedWorldData {
  const blocks = new Map<string, BlockType>();
  const entities: ActiveWorldEntity[] = [];
  const subakClogKeys: string[] = [];

  const WORLD_RADIUS = 44;

  // 1. Base Terrain Generation across the 4 interconnected biomes + Garuda Center
  for (let x = -WORLD_RADIUS; x <= WORLD_RADIUS; x++) {
    for (let z = -WORLD_RADIUS; z <= WORLD_RADIUS; z++) {
      const biome = getBiomeAt(x, z);

      if (biome === 'garuda_center') {
        // Raised stone/gold plaza at center
        const dist = Math.max(Math.abs(x), Math.abs(z));
        const topY = dist <= 6 ? 3 : 2;
        setBlock(blocks, x, 0, z, 'stone');
        setBlock(blocks, x, 1, z, 'stone');
        for (let y = 2; y <= topY; y++) {
          const isTrim = dist === 6 || dist === 10;
          const isPath = Math.abs(x) <= 1 || Math.abs(z) <= 1 || Math.abs(Math.abs(x) - Math.abs(z)) <= 1;
          setBlock(
            blocks,
            x,
            y,
            z,
            y === topY ? (isTrim ? 'gold_garuda' : isPath ? 'candi_stone' : 'stone') : 'stone'
          );
        }
        continue;
      }

      if (biome === 'bromo') {
        // Volcanic sand sea with rising Mount Bromo caldera at (-30, -30)
        const dx = x - (-30);
        const dz = z - (-30);
        const r = Math.sqrt(dx * dx + dz * dz);

        let topY = 2 + Math.round(Math.sin(x * 0.25) * Math.cos(z * 0.25) * 0.8);
        let surfaceBlock: BlockType = 'sand_bromo';

        if (r < 14 && r >= 5.2) {
          // Caldera outer slope
          const slope = Math.round((14 - r) * 1.15);
          topY = 2 + slope;
          surfaceBlock = topY >= 6 ? 'volcanic_rock' : 'sand_bromo';
        } else if (r < 5.2) {
          // Inside active crater with glowing lava embers!
          topY = 5;
          surfaceBlock = r < 3.4 ? 'lava_ember' : 'volcanic_rock';
        }

        // Keep connector road from center smooth
        if (x > -16 && z > -16) {
          topY = 2;
          surfaceBlock = 'sand_bromo';
        }

        setBlock(blocks, x, 0, z, 'stone');
        for (let y = 1; y <= topY; y++) {
          setBlock(blocks, x, y, z, y === topY ? surfaceBlock : y > 3 ? 'volcanic_rock' : 'soil');
        }
      } else if (biome === 'raja_ampat') {
        // Clear blue archipelago lagoon with steep emerald karst island clusters
        const k1 = Math.hypot(x - 24, z - (-22));
        const k2 = Math.hypot(x - 36, z - (-20));
        const k3 = Math.hypot(x - 21, z - (-36));
        const k4 = Math.hypot(x - 35, z - (-35));
        const shore = Math.hypot(x - 11, z - (-11));

        let floorY = -3;
        let isIsland = false;
        let islandTop = 0;

        if (shore < 6) {
          // Sandy starter beach near center plaza
          floorY = 2;
          setBlock(blocks, x, 0, z, 'stone');
          setBlock(blocks, x, 1, z, 'sand_white');
          setBlock(blocks, x, 2, z, 'sand_white');
          continue;
        }

        const minKarst = Math.min(k1, k2, k3, k4);
        if (minKarst < 4.8) {
          isIsland = true;
          islandTop = Math.round(3 + (4.8 - minKarst) * 1.8);
        }

        // Seabed floor
        setBlock(blocks, x, -4, z, 'stone');
        const coralPick = hash2D(x, z);
        const bedBlock: BlockType =
          !isIsland && coralPick > 0.88
            ? 'coral_pink'
            : !isIsland && coralPick > 0.78
              ? 'coral_blue'
              : 'sand_white';
        setBlock(blocks, x, floorY, z, bedBlock);

        if (isIsland) {
          for (let y = floorY + 1; y <= islandTop; y++) {
            setBlock(
              blocks,
              x,
              y,
              z,
              y === islandTop ? 'grass_bali' : y <= 2 ? 'sand_white' : 'karst_rock'
            );
          }
        }
      } else if (biome === 'bali') {
        // Stepped green Balinese rice terraces descending toward plaza
        const distFromCorner = Math.hypot(x - (-44), z - 44);
        const step = Math.max(0, Math.min(6, Math.floor((62 - distFromCorner) / 8)));
        const topY = 2 + step;

        // Subak irrigation channel running along x + z ≈ 0 line in SW quadrant (x ≈ -z + offset)
        const isChannel = Math.abs((x - (-18)) - (z - 18) * -0.45) < 1.2 && x <= -13 && z >= 13 && x >= -32;

        setBlock(blocks, x, 0, z, 'stone');
        for (let y = 1; y <= topY; y++) {
          if (y === topY && isChannel) {
            // Check if this segment is clogged by mud_clog!
            const isClogSpot = (x === -19 || x === -20 || x === -21) && z >= 19 && z <= 23;
            if (isClogSpot) {
              setBlock(blocks, x, y, z, 'mud_clog');
              subakClogKeys.push(voxelKey(x, y, z));
            } else if (x > -20) {
              setBlock(blocks, x, y, z, 'water_subak');
            } else {
              // Dry terrace stone bed until clog is cleared
              setBlock(blocks, x, y, z, 'candi_stone');
            }
          } else {
            setBlock(blocks, x, y, z, y === topY ? 'grass_bali' : 'soil');
          }
        }
      } else if (biome === 'kalimantan') {
        // Dense tropical jungle divided by a wide Kalimantan river
        // River flows diagonally along (x + z) in [44, 53]
        const riverBand = x + z;
        const isRiver = riverBand >= 43 && riverBand <= 52 && x >= 12 && z >= 12;

        if (isRiver) {
          setBlock(blocks, x, -3, z, 'stone');
          setBlock(blocks, x, -2, z, 'soil');
        } else {
          const topY = 2 + (hash2D(x * 0.5, z * 0.5) > 0.84 ? 1 : 0);
          setBlock(blocks, x, 0, z, 'stone');
          for (let y = 1; y <= topY; y++) {
            setBlock(blocks, x, y, z, y === topY ? 'jungle_grass' : 'soil');
          }
        }
      }
    }
  }

  // 2. Wooden starter pier in Raja Ampat
  for (let px = 12; px <= 19; px++) {
    setBlock(blocks, px, 2, -13, 'wood_ulin');
    setBlock(blocks, px, 2, -14, 'wood_ulin');
    if (px % 3 === 0) {
      for (let py = -3; py <= 1; py++) {
        setBlock(blocks, px, py, -13, 'wood_ulin');
        setBlock(blocks, px, py, -14, 'wood_ulin');
      }
    }
  }

  // 3. Mountain Pines on Bromo slope edge (so players can mine wood for campfire!)
  const bromoTreeCoords = [
    [-16, -15], [-19, -13], [-14, -20], [-22, -16], [-15, -24]
  ];
  for (const [tx, tz] of bromoTreeCoords) {
    const baseY = 3;
    for (let h = 0; h < 4; h++) {
      setBlock(blocks, tx, baseY + h, tz, 'wood_ulin');
    }
    for (let lx = -1; lx <= 1; lx++) {
      for (let lz = -1; lz <= 1; lz++) {
        setBlock(blocks, tx + lx, baseY + 4, tz + lz, 'leaves_tropical');
      }
    }
    setBlock(blocks, tx, baseY + 5, tz, 'leaves_tropical');
  }

  // 4. Giant Rainforest Trees & Bamboo Groves in Kalimantan
  const kalimantanTrees = [
    [17, 17], [22, 15], [15, 25], [27, 15], [16, 33],
    [34, 30], [38, 25], [29, 37], [37, 37], [21, 21]
  ];
  for (const [tx, tz] of kalimantanTrees) {
    if (tx + tz >= 42 && tx + tz <= 53) continue; // skip river
    const baseY = 3;
    const trunkH = 6 + Math.floor(hash2D(tx, tz) * 3);
    for (let h = 0; h < trunkH; h++) {
      setBlock(blocks, tx, baseY + h, tz, 'wood_ulin');
    }
    // Wide lush canopy
    for (let lx = -2; lx <= 2; lx++) {
      for (let lz = -2; lz <= 2; lz++) {
        if (Math.abs(lx) + Math.abs(lz) <= 3) {
          setBlock(blocks, tx + lx, baseY + trunkH, tz + lz, 'leaves_tropical');
        }
        if (Math.abs(lx) + Math.abs(lz) <= 1) {
          setBlock(blocks, tx + lx, baseY + trunkH + 1, tz + lz, 'leaves_tropical');
        }
      }
    }
  }

  // Bamboo groves near Bali & Kalimantan edges
  const bambooSpots = [
    [-14, 15], [-15, 16], [-14, 17], [18, 19], [19, 18], [20, 17], [15, 21]
  ];
  for (const [bx, bz] of bambooSpots) {
    for (let h = 3; h <= 6; h++) {
      setBlock(blocks, bx, h, bz, 'bamboo');
    }
  }

  // 5. Candi Bentar Split Gate in Bali Terasering at (-28, 7, 30)
  const gateX = -28;
  const gateZ = 30;
  const gateBaseY = 6;
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      setBlock(blocks, gateX + gx, gateBaseY - 1, gateZ + gz, 'candi_stone');
    }
  }
  // Left & Right Split Towers of Candi Bentar
  for (let h = 0; h < 6; h++) {
    const inset = Math.floor(h / 2);
    // Left wing
    setBlock(blocks, gateX - 2 - (h < 2 ? 1 : 0), gateBaseY + h, gateZ, 'candi_stone');
    setBlock(blocks, gateX - 2, gateBaseY + h, gateZ, h === 5 ? 'gold_garuda' : 'candi_stone');
    // Right wing
    setBlock(blocks, gateX + 2 + (h < 2 ? 1 : 0), gateBaseY + h, gateZ, 'candi_stone');
    setBlock(blocks, gateX + 2, gateBaseY + h, gateZ, h === 5 ? 'gold_garuda' : 'candi_stone');
    if (inset >= 0 && h < 4) {
      setBlock(blocks, gateX - 3, gateBaseY + h, gateZ, 'candi_stone');
      setBlock(blocks, gateX + 3, gateBaseY + h, gateZ, 'candi_stone');
    }
  }
  // Extra supply of candi_stone nearby for players to mine and place on the altar
  for (let sx = -24; sx <= -22; sx++) {
    setBlock(blocks, sx, 6, 26, 'candi_stone');
    setBlock(blocks, sx, 7, 26, 'candi_stone');
  }

  // 2 Altar Stone Pedestal Spots in front of Candi Bentar (player places candi_stone here!)
  const baliAltarPositions = [
    { x: gateX - 2, y: gateBaseY, z: gateZ - 3 },
    { x: gateX + 2, y: gateBaseY, z: gateZ - 3 }
  ];
  // Base markers under the two Bali altars
  baliAltarPositions.forEach((pos) => {
    setBlock(blocks, pos.x, pos.y - 1, pos.z, 'gold_garuda');
  });

  // 6. Monumen Garuda Pedestal Slots at Center Plaza
  const garudaPedestalPositions: Array<{ biome: Exclude<BiomeId, 'garuda_center'>; x: number; y: number; z: number }> = [
    { biome: 'bromo', x: -4, y: 4, z: -4 },
    { biome: 'raja_ampat', x: 4, y: 4, z: -4 },
    { biome: 'bali', x: -4, y: 4, z: 4 },
    { biome: 'kalimantan', x: 4, y: 4, z: 4 }
  ];
  garudaPedestalPositions.forEach((p) => {
    setBlock(blocks, p.x, 4, p.z, 'candi_stone');
  });

  // 7. World Entities: Wildlife, Ancient Pearls, and the 4 Kristal Nusantara!
  // Bromo Crystal
  entities.push({
    id: 'crystal_bromo',
    kind: 'crystal',
    biome: 'bromo',
    x: -30,
    y: 12.5,
    z: -22,
    collected: false
  });

  // Raja Ampat Crystal + 3 Ancient Pearls + Sharks & Jellyfish
  entities.push({
    id: 'crystal_raja_ampat',
    kind: 'crystal',
    biome: 'raja_ampat',
    x: 29,
    y: -1.5,
    z: -30,
    collected: false
  });
  entities.push(
    { id: 'pearl_1', kind: 'pearl', biome: 'raja_ampat', x: 20, y: -2.0, z: -19, collected: false },
    { id: 'pearl_2', kind: 'pearl', biome: 'raja_ampat', x: 31, y: -2.0, z: -24, collected: false },
    { id: 'pearl_3', kind: 'pearl', biome: 'raja_ampat', x: 27, y: -2.0, z: -34, collected: false }
  );
  entities.push(
    { id: 'shark_1', kind: 'shark', biome: 'raja_ampat', x: 26, y: -1.2, z: -26 },
    { id: 'shark_2', kind: 'shark', biome: 'raja_ampat', x: 32, y: -1.4, z: -31 },
    { id: 'jelly_1', kind: 'jellyfish', biome: 'raja_ampat', x: 21, y: -1.0, z: -21 },
    { id: 'jelly_2', kind: 'jellyfish', biome: 'raja_ampat', x: 29, y: -0.8, z: -33 }
  );

  // Bali Crystal behind Candi Bentar
  entities.push({
    id: 'crystal_bali',
    kind: 'crystal',
    biome: 'bali',
    x: gateX,
    y: gateBaseY + 2.5,
    z: gateZ + 4,
    collected: false
  });

  // Kalimantan Crystal on the far side of the river + Wild Beasts
  entities.push({
    id: 'crystal_kalimantan',
    kind: 'crystal',
    biome: 'kalimantan',
    x: 34,
    y: 4.5,
    z: 34,
    collected: false
  });
  entities.push(
    { id: 'beast_1', kind: 'wild_beast', biome: 'kalimantan', x: 18, y: 3.0, z: 18 },
    { id: 'beast_2', kind: 'wild_beast', biome: 'kalimantan', x: 31, y: 3.0, z: 31 }
  );

  return {
    blocks,
    entities,
    subakClogKeys,
    baliAltarPositions,
    garudaPedestalPositions
  };
}

/**
 * Generates block coordinates for Traditional Indonesian Structures (Blueprints)
 */
export function buildTraditionalStructureBlocks(
  kind: 'build_bamboo_bridge' | 'build_rumah_adat',
  originX: number,
  originY: number,
  originZ: number,
  forwardX: number,
  forwardZ: number
): Array<{ x: number; y: number; z: number; type: BlockType }> {
  const placed: Array<{ x: number; y: number; z: number; type: BlockType }> = [];
  const stepX = Math.abs(forwardX) >= Math.abs(forwardZ) ? Math.sign(forwardX) || 1 : 0;
  const stepZ = stepX === 0 ? Math.sign(forwardZ) || 1 : 0;
  const sideX = stepZ !== 0 ? 1 : 0;
  const sideZ = stepX !== 0 ? 1 : 0;

  if (kind === 'build_bamboo_bridge') {
    // 5-block long traditional bamboo bridge with side railings
    for (let i = 1; i <= 5; i++) {
      const cx = Math.round(originX + stepX * i);
      const cz = Math.round(originZ + stepZ * i);
      placed.push({ x: cx, y: originY, z: cz, type: 'bamboo' });
      placed.push({ x: cx + sideX, y: originY, z: cz + sideZ, type: 'bamboo' });
      if (i === 1 || i === 5) {
        placed.push({ x: cx - sideX, y: originY + 1, z: cz - sideZ, type: 'wood_ulin' });
        placed.push({ x: cx + sideX * 2, y: originY + 1, z: cz + sideZ * 2, type: 'wood_ulin' });
      }
    }
  } else {
    // Mini Rumah Adat panggung (raised stilts, bamboo walls, pointed thatch roof)
    const cx = Math.round(originX + stepX * 3);
    const cz = Math.round(originZ + stepZ * 3);
    // Floor platform (3x3)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        placed.push({ x: cx + dx, y: originY, z: cz + dz, type: 'wood_ulin' });
      }
    }
    // Corner pillars & bamboo walls
    for (let h = 1; h <= 2; h++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const isCorner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
          const isDoor = dx === -stepX && dz === -stepZ;
          if (isCorner) {
            placed.push({ x: cx + dx, y: originY + h, z: cz + dz, type: 'wood_ulin' });
          } else if ((Math.abs(dx) === 1 || Math.abs(dz) === 1) && !isDoor) {
            placed.push({ x: cx + dx, y: originY + h, z: cz + dz, type: 'bamboo' });
          }
        }
      }
    }
    // Traditional pitched thatch roof (Atap Ijuk)
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
          placed.push({ x: cx + dx, y: originY + 4, z: cz + dz, type: 'thatch_roof' });
        } else {
          placed.push({ x: cx + dx, y: originY + 3, z: cz + dz, type: 'thatch_roof' });
        }
      }
    }
    placed.push({ x: cx, y: originY + 5, z: cz, type: 'gold_garuda' });
  }

  return placed;
}
