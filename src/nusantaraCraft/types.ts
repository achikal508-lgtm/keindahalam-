export type BiomeId = 'garuda_center' | 'bromo' | 'raja_ampat' | 'bali' | 'kalimantan';

export type BlockType =
  | 'grass_bali'
  | 'soil'
  | 'stone'
  | 'sand_bromo'
  | 'volcanic_rock'
  | 'sand_white'
  | 'karst_rock'
  | 'coral_pink'
  | 'coral_blue'
  | 'jungle_grass'
  | 'wood_ulin'
  | 'leaves_tropical'
  | 'bamboo'
  | 'candi_stone'
  | 'gold_garuda'
  | 'water_clear'
  | 'water_subak'
  | 'lava_ember'
  | 'mud_clog'
  | 'thatch_roof';

export interface BlockDefinition {
  id: BlockType;
  name: string;
  color: number;
  secondaryColor: number;
  hardness: number;
  transparent?: boolean;
  emissive?: number;
  category: 'natural' | 'craft' | 'cultural' | 'puzzle';
  description: string;
}

export interface CraftRecipe {
  id: string;
  name: string;
  category: 'survival' | 'transport' | 'architecture';
  cost: Partial<Record<BlockType, number>>;
  description: string;
  targetBiomeHint?: BiomeId;
}

export interface SurvivalStats {
  health: number;      // 0 - 100
  hunger: number;      // 0 - 100 (juga berfungsi sebagai energi/stamina)
  stamina: number;     // 0 - 100
  oxygen: number;      // 0 - 100 (aktif saat menyelam)
  temperature: number; // -20 s/d 45 derajat Celcius (ideal 24-32)
  isInWater: boolean;
  isUnderwater: boolean;
  isNearCampfire: boolean;
  isInsideShelter: boolean;
  hasBoatEquipped: boolean;
  isOnBoat: boolean;
  isSandstormActive: boolean;
}

export interface BiomeMissionState {
  biomeId: Exclude<BiomeId, 'garuda_center'>;
  title: string;
  biomeLabel: string;
  steps: {
    id: string;
    label: string;
    done: boolean;
    progressText?: string;
  }[];
  crystalCollected: boolean;
  crystalPlacedOnGaruda: boolean;
}

export interface InventoryCounts {
  [key: string]: number;
}

export interface ActiveWorldEntity {
  id: string;
  kind: 'shark' | 'jellyfish' | 'wild_beast' | 'pearl' | 'crystal' | 'campfire' | 'boat';
  biome: BiomeId;
  x: number;
  y: number;
  z: number;
  collected?: boolean;
}

export const BLOCK_DEFINITIONS: Record<BlockType, BlockDefinition> = {
  grass_bali: {
    id: 'grass_bali',
    name: 'Rumput Terasering',
    color: 0x4caf50,
    secondaryColor: 0x2e7d32,
    hardness: 1,
    category: 'natural',
    description: 'Blok tanah subur berlapis rumput hijau sawah terasering.'
  },
  soil: {
    id: 'soil',
    name: 'Tanah Liat',
    color: 0x795548,
    secondaryColor: 0x5d4037,
    hardness: 1,
    category: 'natural',
    description: 'Tanah gembur Nusantara untuk berkebun atau dasar bangunan.'
  },
  stone: {
    id: 'stone',
    name: 'Batu Gunung',
    color: 0x78909c,
    secondaryColor: 0x546e7a,
    hardness: 2,
    category: 'natural',
    description: 'Batu alam keras hasil tambang lereng pegunungan.'
  },
  sand_bromo: {
    id: 'sand_bromo',
    name: 'Pasir Vulkanik Bromo',
    color: 0xc2a378,
    secondaryColor: 0x9e7b51,
    hardness: 1,
    category: 'natural',
    description: 'Pasir abu vulkanik hangat dari kaldera Tengger.'
  },
  volcanic_rock: {
    id: 'volcanic_rock',
    name: 'Batu Basalt Kawah',
    color: 0x423d3b,
    secondaryColor: 0x262322,
    hardness: 3,
    category: 'natural',
    description: 'Batuan vulkanik gelap di sekitar kawah aktif Bromo.'
  },
  sand_white: {
    id: 'sand_white',
    name: 'Pasir Putih Bahari',
    color: 0xf4e8c1,
    secondaryColor: 0xe2d09c,
    hardness: 1,
    category: 'natural',
    description: 'Pasir pantai halus kepulauan Raja Ampat.'
  },
  karst_rock: {
    id: 'karst_rock',
    name: 'Batu Karst Zamrud',
    color: 0x6b8e6b,
    secondaryColor: 0x8d9b87,
    hardness: 2,
    category: 'natural',
    description: 'Batu kapur khas gugusan pulau karst Wayag & Pianemo.'
  },
  coral_pink: {
    id: 'coral_pink',
    name: 'Karang Mawar',
    color: 0xf06292,
    secondaryColor: 0xd81b60,
    hardness: 1,
    category: 'natural',
    description: 'Terumbu karang hidup yang memancarkan warna cerah di dasar laut.'
  },
  coral_blue: {
    id: 'coral_blue',
    name: 'Karang Pirus',
    color: 0x26c6da,
    secondaryColor: 0x0097a7,
    hardness: 1,
    category: 'natural',
    description: 'Terumbu karang biru Segitiga Terumbu Karang.'
  },
  jungle_grass: {
    id: 'jungle_grass',
    name: 'Tanah Rimba Tropis',
    color: 0x2d7a47,
    secondaryColor: 0x1b4d2e,
    hardness: 1,
    category: 'natural',
    description: 'Lapisan lumut dan tanah hutan hujan Kalimantan.'
  },
  wood_ulin: {
    id: 'wood_ulin',
    name: 'Kayu Ulin Nusantara',
    color: 0x6d4c41,
    secondaryColor: 0x4e342e,
    hardness: 2,
    category: 'craft',
    description: 'Kayu besi kuat Kalimantan. Bahan utama perahu klotok, rumah adat & api unggun.'
  },
  leaves_tropical: {
    id: 'leaves_tropical',
    name: 'Dedaunan Tropis',
    color: 0x388e3c,
    secondaryColor: 0x1b5e20,
    hardness: 1,
    transparent: false,
    category: 'natural',
    description: 'Kanopi daun hijau rimbun peneduh hutan dan pulau karst.'
  },
  bamboo: {
    id: 'bamboo',
    name: 'Bambu Anyam',
    color: 0xaed581,
    secondaryColor: 0x7cb342,
    hardness: 1,
    category: 'cultural',
    description: 'Batang bambu lentur untuk membuat jembatan bambu & dinding rumah adat.'
  },
  candi_stone: {
    id: 'candi_stone',
    name: 'Batu Candi Andesit',
    color: 0x545963,
    secondaryColor: 0x3c4048,
    hardness: 2,
    category: 'cultural',
    description: 'Batu ukir tradisional Bali untuk altar dan gerbang Candi Bentar.'
  },
  gold_garuda: {
    id: 'gold_garuda',
    name: 'Ornamen Emas Garuda',
    color: 0xf59e0b,
    secondaryColor: 0xb45309,
    hardness: 3,
    emissive: 0x3a2000,
    category: 'cultural',
    description: 'Blok emas simbol kejayaan budaya Nusantara.'
  },
  water_clear: {
    id: 'water_clear',
    name: 'Air Laut Jernih',
    color: 0x06b6d4,
    secondaryColor: 0x0e7490,
    hardness: 99,
    transparent: true,
    category: 'natural',
    description: 'Air laut tropis sebening kristal.'
  },
  water_subak: {
    id: 'water_subak',
    name: 'Aliran Irigasi Subak',
    color: 0x38bdf8,
    secondaryColor: 0x0284c7,
    hardness: 99,
    transparent: true,
    category: 'puzzle',
    description: 'Aliran air suci sistem irigasi tradisional Bali.'
  },
  lava_ember: {
    id: 'lava_ember',
    name: 'Magma Kawah Bromo',
    color: 0xf97316,
    secondaryColor: 0xdc2626,
    hardness: 99,
    emissive: 0xd9480f,
    category: 'natural',
    description: 'Batuan pijar panas di jantung kawah Gunung Bromo.'
  },
  mud_clog: {
    id: 'mud_clog',
    name: 'Sumbatan Lumpur & Batu',
    color: 0x5c4738,
    secondaryColor: 0x3e2f24,
    hardness: 1,
    category: 'puzzle',
    description: 'Tumpukan lumpur penyumbat saluran irigasi Subak. Tambang untuk mengalirkan air!'
  },
  thatch_roof: {
    id: 'thatch_roof',
    name: 'Atap Ijuk Tradisional',
    color: 0x3e2723,
    secondaryColor: 0x281815,
    hardness: 1,
    category: 'cultural',
    description: 'Atap ijuk/sirap tradisional Rumah Adat Nusantara.'
  }
};

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'craft_campfire',
    name: 'Api Unggun',
    category: 'survival',
    cost: { wood_ulin: 3 },
    description: 'Menghangatkan suhu tubuh di malam dingin Bromo & memulihkan stamina.',
    targetBiomeHint: 'bromo'
  },
  {
    id: 'craft_boat',
    name: 'Perahu Klotok',
    category: 'transport',
    cost: { wood_ulin: 4 },
    description: 'Perahu kayu tradisional Kalimantan untuk berlayar cepat melintasi sungai & laut.',
    targetBiomeHint: 'kalimantan'
  },
  {
    id: 'build_bamboo_bridge',
    name: 'Jembatan Bambu',
    category: 'architecture',
    cost: { bamboo: 4, wood_ulin: 2 },
    description: 'Membangun struktur jembatan bambu tradisional sepanjang 5 blok di depan Anda.'
  },
  {
    id: 'build_rumah_adat',
    name: 'Rumah Adat Mini',
    category: 'architecture',
    cost: { wood_ulin: 6, bamboo: 4 },
    description: 'Mendirikan rumah adat panggung Nusantara untuk tempat berlindung dari badai & hewan buas.'
  }
];
