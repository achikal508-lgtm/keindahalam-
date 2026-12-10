import { RobloxCharacter, CatalogItemPreset } from '../types/roblox';

export const ROBLOX_COLOR_PALETTE = [
  { name: 'Classic Yellow', hex: '#F5CD2F', category: 'Classic' },
  { name: 'Nougat Tan', hex: '#D7A678', category: 'Skin' },
  { name: 'Light Orange', hex: '#F08F4C', category: 'Skin' },
  { name: 'Pastel Brown', hex: '#8C5D38', category: 'Skin' },
  { name: 'Deep Bronze', hex: '#4A3222', category: 'Skin' },
  { name: 'Cyber Neon Cyan', hex: '#00F0FF', category: 'Neon' },
  { name: 'Neon Purple', hex: '#A855F7', category: 'Neon' },
  { name: 'Electric Violet', hex: '#6366F1', category: 'Neon' },
  { name: 'Neon Pink', hex: '#EC4899', category: 'Neon' },
  { name: 'Toxic Lime', hex: '#10B981', category: 'Neon' },
  { name: 'Bright Blue', hex: '#0072FF', category: 'Classic' },
  { name: 'Bright Red', hex: '#E53E3E', category: 'Classic' },
  { name: 'Dark Charcoal', hex: '#1E293B', category: 'Dark' },
  { name: 'Pure Obsidian', hex: '#0F172A', category: 'Dark' },
  { name: 'Ghost White', hex: '#F8FAFC', category: 'Light' },
  { name: 'Steel Silver', hex: '#94A3B8', category: 'Light' }
];

export const INITIAL_PRESET_CHARACTERS: RobloxCharacter[] = [
  {
    id: 'char-cyber-warrior',
    name: 'Cyberpunk Neon Ronin',
    creatorId: 'admin-system',
    creatorName: 'System Administrator',
    lastModifiedBy: 'admin-system',
    lastModifiedAt: new Date().toISOString(),
    version: 3,
    status: 'published',
    bodyType: 'R15',
    bodyColors: {
      head: '#00F0FF',
      torso: '#0F172A',
      leftArm: '#6366F1',
      rightArm: '#00F0FF',
      leftLeg: '#1E293B',
      rightLeg: '#1E293B'
    },
    proportions: {
      height: 1.05,
      width: 1.0,
      headScale: 1.0,
      depthScale: 1.0,
      bodyType: 0.8
    },
    face: {
      expression: 'cyber-eye',
      eyeColor: '#00F0FF',
      mouthStyle: 'cyber-grille'
    },
    hair: {
      id: 'hair-neon-mohawk',
      name: 'Cyber Neon Mohawk',
      style: 'neon-mohawk',
      color: '#00F0FF'
    },
    clothing: {
      shirtId: 'shirt-cyber-tech',
      shirtName: 'Exo Cyber Techwear',
      shirtColor: '#0F172A',
      shirtPattern: 'techwear',
      pantsId: 'pants-neon-grid',
      pantsName: 'Neon Grid Combat Joggers',
      pantsColor: '#1E293B',
      pantsPattern: 'neon-joggers',
      shoesId: 'shoes-cyber-hightops',
      shoesName: 'Grav High-Tops',
      shoesColor: '#00F0FF',
      gearId: 'gear-dual-katanas',
      gearName: 'Dual Plasma Katanas'
    },
    accessories: [
      {
        id: 'acc-cyber-visor',
        slot: 'face',
        name: 'Holo HUD Visor',
        modelType: 'visor',
        color: '#00F0FF',
        scale: 1.0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        offsetX: 0,
        offsetY: 0.1,
        offsetZ: 0.6
      },
      {
        id: 'acc-neon-wings',
        slot: 'back',
        name: 'Aero Plasma Wings',
        modelType: 'wings',
        color: '#A855F7',
        scale: 1.1,
        rotationX: 10,
        rotationY: 0,
        rotationZ: 0,
        offsetX: 0,
        offsetY: 0.1,
        offsetZ: -0.6
      }
    ],
    animation: {
      pose: 'heroic',
      emote: 'none',
      speed: 1.0,
      isPlaying: true
    },
    tags: ['Cyberpunk', 'R15', 'Featured', 'Neon'],
    description: 'Petarung neon berteknologi tinggi dengan pedang plasma ganda dan visor HUD futuristik.'
  },
  {
    id: 'char-classic-noob',
    name: 'Classic Golden Noob',
    creatorId: 'admin-system',
    creatorName: 'System Administrator',
    lastModifiedBy: 'admin-system',
    lastModifiedAt: new Date().toISOString(),
    version: 1,
    status: 'published',
    bodyType: 'Blocky',
    bodyColors: {
      head: '#F5CD2F',
      torso: '#0072FF',
      leftArm: '#F5CD2F',
      rightArm: '#F5CD2F',
      leftLeg: '#10B981',
      rightLeg: '#10B981'
    },
    proportions: {
      height: 1.0,
      width: 1.05,
      headScale: 1.05,
      depthScale: 1.0,
      bodyType: 0.0
    },
    face: {
      expression: 'smile',
      eyeColor: '#0F172A',
      mouthStyle: 'classic-smile'
    },
    hair: {
      id: 'hair-none',
      name: 'No Hair (Classic Bald)',
      style: 'bald',
      color: '#F5CD2F'
    },
    clothing: {
      shirtId: 'shirt-plain-noob',
      shirtName: 'Original Blue Shirt',
      shirtColor: '#0072FF',
      shirtPattern: 'plain',
      pantsId: 'pants-plain-green',
      pantsName: 'Classic Green Slacks',
      pantsColor: '#10B981',
      pantsPattern: 'slacks',
      shoesId: 'shoes-classic',
      shoesName: 'Bare Block Shoes',
      shoesColor: '#10B981',
      gearId: 'none',
      gearName: 'None'
    },
    accessories: [],
    animation: {
      pose: 'wave',
      emote: 'cheer',
      speed: 1.0,
      isPlaying: true
    },
    tags: ['Classic', 'Blocky', 'Legendary'],
    description: 'Karakter ikonik Roblox era emas dengan palet warna legendaris kuning, biru, dan hijau.'
  },
  {
    id: 'char-void-knight',
    name: 'Void Shadow Sovereign',
    creatorId: 'admin-system',
    creatorName: 'System Administrator',
    lastModifiedBy: 'admin-system',
    lastModifiedAt: new Date().toISOString(),
    version: 2,
    status: 'draft',
    bodyType: 'R15',
    bodyColors: {
      head: '#4A3222',
      torso: '#1E1B4B',
      leftArm: '#7C3AED',
      rightArm: '#7C3AED',
      leftLeg: '#0F172A',
      rightLeg: '#0F172A'
    },
    proportions: {
      height: 1.15,
      width: 1.1,
      headScale: 0.95,
      depthScale: 1.05,
      bodyType: 1.0
    },
    face: {
      expression: 'serious',
      eyeColor: '#A855F7',
      mouthStyle: 'smirk'
    },
    hair: {
      id: 'hair-spiky-black',
      name: 'Shadow Spikes',
      style: 'cyber-spiky',
      color: '#0F172A'
    },
    clothing: {
      shirtId: 'shirt-neon-armor',
      shirtName: 'Dark Matter Plate Armor',
      shirtColor: '#1E1B4B',
      shirtPattern: 'neon-armor',
      pantsId: 'pants-tactical',
      pantsName: 'Obsidian Reinforced Greaves',
      pantsColor: '#0F172A',
      pantsPattern: 'tactical',
      shoesId: 'shoes-boots',
      shoesName: 'Iron Combat Boots',
      shoesColor: '#1E1B4B',
      gearId: 'gear-shield',
      gearName: 'Aegis of the Void'
    },
    accessories: [
      {
        id: 'acc-valkyrie-helm',
        slot: 'hat',
        name: 'Valkyrie Helm of Radiance',
        modelType: 'valkyrie',
        color: '#A855F7',
        scale: 1.05,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        offsetX: 0,
        offsetY: 0.75,
        offsetZ: 0
      }
    ],
    animation: {
      pose: 'battle',
      emote: 'none',
      speed: 1.0,
      isPlaying: true
    },
    tags: ['Armor', 'Dark', 'VIP'],
    description: 'Kesatria kegelapan bersenjatakan perisai void dan helm valkyrie mistis.'
  }
];

export const CATALOG_PRESETS: CatalogItemPreset[] = [
  // HATS
  {
    id: 'hat-fedora',
    name: 'Midnight Fedora',
    category: 'hat',
    previewColor: '#0F172A',
    iconName: 'Crown',
    isAllowed: true,
    defaultData: { modelType: 'fedora', color: '#1E293B', scale: 1.0, offsetY: 0.7 }
  },
  {
    id: 'hat-valkyrie',
    name: 'Valkyrie Helm',
    category: 'hat',
    previewColor: '#A855F7',
    iconName: 'Shield',
    isAllowed: true,
    defaultData: { modelType: 'valkyrie', color: '#A855F7', scale: 1.05, offsetY: 0.75 }
  },
  {
    id: 'hat-cyber-visor',
    name: 'Holo Visor Matrix',
    category: 'hat',
    previewColor: '#00F0FF',
    iconName: 'Glasses',
    isAllowed: true,
    defaultData: { modelType: 'visor', color: '#00F0FF', scale: 0.95, offsetY: 0.1, offsetZ: 0.6 }
  },
  {
    id: 'hat-horns',
    name: 'Neon Cyber Horns',
    category: 'hat',
    previewColor: '#EC4899',
    iconName: 'Sparkles',
    isAllowed: true,
    defaultData: { modelType: 'horns', color: '#EC4899', scale: 1.1, offsetY: 0.8 }
  },

  // HAIR
  {
    id: 'hair-mohawk',
    name: 'Neon Punk Mohawk',
    category: 'hair',
    previewColor: '#00F0FF',
    iconName: 'Flame',
    isAllowed: true,
    defaultData: { style: 'neon-mohawk', color: '#00F0FF' }
  },
  {
    id: 'hair-spiky',
    name: 'Cyber Spiky Hair',
    category: 'hair',
    previewColor: '#A855F7',
    iconName: 'Zap',
    isAllowed: true,
    defaultData: { style: 'cyber-spiky', color: '#A855F7' }
  },
  {
    id: 'hair-anime',
    name: 'Anime Flowing Tufts',
    category: 'hair',
    previewColor: '#6366F1',
    iconName: 'Wind',
    isAllowed: true,
    defaultData: { style: 'anime-tuft', color: '#6366F1' }
  },
  {
    id: 'hair-parted',
    name: 'Sleek Gentleman Part',
    category: 'hair',
    previewColor: '#1E293B',
    iconName: 'User',
    isAllowed: true,
    defaultData: { style: 'parted-classic', color: '#1E293B' }
  },
  {
    id: 'hair-afro',
    name: 'Cloud Afro',
    category: 'hair',
    previewColor: '#4A3222',
    iconName: 'Circle',
    isAllowed: true,
    defaultData: { style: 'curly-afro', color: '#4A3222' }
  },
  {
    id: 'hair-bald',
    name: 'Classic Smooth (No Hair)',
    category: 'hair',
    previewColor: '#94A3B8',
    iconName: 'MinusCircle',
    isAllowed: true,
    defaultData: { style: 'bald', color: '#94A3B8' }
  },

  // SHIRTS
  {
    id: 'shirt-techwear',
    name: 'Exo Cyber Techwear',
    category: 'shirt',
    previewColor: '#0F172A',
    iconName: 'Shirt',
    isAllowed: true,
    defaultData: { pattern: 'techwear', color: '#0F172A' }
  },
  {
    id: 'shirt-neon-armor',
    name: 'Chrono Neon Armor',
    category: 'shirt',
    previewColor: '#7C3AED',
    iconName: 'Shield',
    isAllowed: true,
    defaultData: { pattern: 'neon-armor', color: '#7C3AED' }
  },
  {
    id: 'shirt-hoodie',
    name: 'Streetwear Violet Hoodie',
    category: 'shirt',
    previewColor: '#8B5CF6',
    iconName: 'Shirt',
    isAllowed: true,
    defaultData: { pattern: 'hoodie', color: '#8B5CF6' }
  },
  {
    id: 'shirt-tuxedo',
    name: 'Agent Black Tuxedo',
    category: 'shirt',
    previewColor: '#0F172A',
    iconName: 'Award',
    isAllowed: true,
    defaultData: { pattern: 'tuxedo', color: '#0F172A' }
  },
  {
    id: 'shirt-stripes',
    name: 'Retro Synth Wave Tee',
    category: 'shirt',
    previewColor: '#EC4899',
    iconName: 'Layers',
    isAllowed: true,
    defaultData: { pattern: 'stripes', color: '#EC4899' }
  },

  // PANTS
  {
    id: 'pants-grid',
    name: 'Neon Grid Joggers',
    category: 'pants',
    previewColor: '#00F0FF',
    iconName: 'Layers',
    isAllowed: true,
    defaultData: { pattern: 'neon-joggers', color: '#1E293B' }
  },
  {
    id: 'pants-cargo',
    name: 'Tactical Cargo Pants',
    category: 'pants',
    previewColor: '#334155',
    iconName: 'Pocket',
    isAllowed: true,
    defaultData: { pattern: 'cargo', color: '#334155' }
  },
  {
    id: 'pants-slacks',
    name: 'Formal Fitted Slacks',
    category: 'pants',
    previewColor: '#0F172A',
    iconName: 'Columns',
    isAllowed: true,
    defaultData: { pattern: 'slacks', color: '#0F172A' }
  },

  // GEAR & ACCESSORIES
  {
    id: 'gear-katanas',
    name: 'Twin Plasma Katanas',
    category: 'gear',
    previewColor: '#00F0FF',
    iconName: 'Crosshair',
    isAllowed: true,
    defaultData: { modelType: 'katanas', color: '#00F0FF' }
  },
  {
    id: 'gear-wings',
    name: 'Plasma Light Wings',
    category: 'accessory',
    previewColor: '#A855F7',
    iconName: 'Feather',
    isAllowed: true,
    defaultData: { modelType: 'wings', color: '#A855F7' }
  },
  {
    id: 'gear-pet',
    name: 'Bloxy Cyber Companion',
    category: 'accessory',
    previewColor: '#F5CD2F',
    iconName: 'Smile',
    isAllowed: true,
    defaultData: { modelType: 'pet', color: '#F5CD2F' }
  }
];
