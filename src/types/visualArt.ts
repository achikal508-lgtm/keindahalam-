/**
 * Types & Constants for Visual Art Direction, Color Palettes,
 * Character Design, Environment Design, and Dynamic VFX in Raja Ampat 360° VR
 */

export type VisualStylePreset = 'realistic_cinematic' | 'stylized_celshade' | 'retro_arcade';

export type TimeOfDayPreset = 'bright_noon' | 'golden_sunset' | 'bioluminescent_night';

export interface ColorSwatch {
  name: string;
  hex: string;
  role: string;
}

export interface CuratedColorPalette {
  id: string;
  name: { id: string; en: string };
  description: { id: string; en: string };
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  swatches: ColorSwatch[];
}

export interface CharacterDesignProfile {
  id: string;
  name: string;
  role: { id: string; en: string };
  personality: { id: string; en: string };
  visualSilhouette: { id: string; en: string };
  colorSignatures: string[];
  signatureGear: { id: string; en: string };
  voiceTone: { id: string; en: string };
  avatarEmoji: string;
}

export interface InteractiveEnvironmentElement {
  id: string;
  title: { id: string; en: string };
  category: 'biodiversity' | 'geology' | 'culture' | 'conservation';
  interactivity: { id: string; en: string };
  visualDetail: { id: string; en: string };
  location: string;
}

export interface VFXSettings {
  enableGodRays: boolean;
  enableUnderwaterCaustics: boolean;
  enablePlanktonParticles: boolean;
  enableScubaBubbles: boolean;
  enableBioluminescence: boolean;
  enableBloomGlow: boolean;
  timeOfDay: TimeOfDayPreset;
  visualStyle: VisualStylePreset;
  activePaletteId: string;
}

export const DEFAULT_VFX_SETTINGS: VFXSettings = {
  enableGodRays: true,
  enableUnderwaterCaustics: true,
  enablePlanktonParticles: true,
  enableScubaBubbles: true,
  enableBioluminescence: true,
  enableBloomGlow: true,
  timeOfDay: 'bright_noon',
  visualStyle: 'realistic_cinematic',
  activePaletteId: 'coral_cyan_navy'
};

export const CURATED_PALETTES: CuratedColorPalette[] = [
  {
    id: 'coral_cyan_navy',
    name: {
      id: 'Laguna Toska & Samudera Ultramarine (Utama)',
      en: 'Turquoise Lagoon & Ultramarine (Signature)'
    },
    description: {
      id: 'Palet alami khas kepulauan karst Raja Ampat: air laut pirus cerah, kedalaman biru dongker, dan pendaran terumbu karang hidup.',
      en: 'Signature Raja Ampat marine palette: vibrant turquoise shallows, deep ultramarine abyssal drop-offs, and vibrant living corals.'
    },
    primary: '#06b6d4',
    secondary: '#14b8a6',
    accent: '#f59e0b',
    background: '#020617',
    surface: '#0f172a',
    swatches: [
      { name: 'Lagoon Cyan', hex: '#06b6d4', role: 'Air Dangkal & Aksen VR' },
      { name: 'Teal Turquoise', hex: '#14b8a6', role: 'Terumbu Karang & Flora' },
      { name: 'Abyssal Ultramarine', hex: '#0f172a', role: 'Palung Laut & Latar Belakang' },
      { name: 'Coral Gold', hex: '#f59e0b', role: 'Lencana & Sorotan Interaktif' },
      { name: 'Pianemo White Sand', hex: '#f8fafc', role: 'Teks & Pantai' }
    ]
  },
  {
    id: 'golden_sunset_amber',
    name: {
      id: 'Senja Keemasan Arborek (Golden Hour)',
      en: 'Arborek Golden Sunset'
    },
    description: {
      id: 'Nuansa hangat magis saat matahari terbenam di selat Dampier, memantulkan pendaran jingga tembaga di permukaan air laut.',
      en: 'Warm magical tones of Dampier Strait sunsets, casting rich copper and rose glows across the calm ocean swells.'
    },
    primary: '#f97316',
    secondary: '#f43f5e',
    accent: '#fbbf24',
    background: '#1c1917',
    surface: '#292524',
    swatches: [
      { name: 'Sunset Amber', hex: '#f97316', role: 'Cahaya Utama Mentari' },
      { name: 'Coral Rose', hex: '#f43f5e', role: 'Semburat Awan Senja' },
      { name: 'Warm Gold', hex: '#fbbf24', role: 'Pantulan Riak Air' },
      { name: 'Dusk Violet', hex: '#6366f1', role: 'Bayangan Bukit Karst' },
      { name: 'Driftwood Dark', hex: '#1c1917', role: 'Latar Kayu Dermaga' }
    ]
  },
  {
    id: 'abyssal_bioluminescent',
    name: {
      id: 'Malam Samudra Berpendar (Bioluminescence)',
      en: 'Abyssal Bioluminescent Night'
    },
    description: {
      id: 'Nuansa malam misterius dengan plankton bercahaya neon, pendaran ubur-ubur, dan kilau pari manta di kegelapan laut dalam.',
      en: 'Mysterious midnight ocean aesthetic featuring glowing plankton, iridescent jellies, and neon manta silhouetted in deep navy.'
    },
    primary: '#22d3ee',
    secondary: '#a855f7',
    accent: '#34d399',
    background: '#020617',
    surface: '#090d16',
    swatches: [
      { name: 'Phosphor Cyan', hex: '#22d3ee', role: 'Pendaran Plankton Bawah Air' },
      { name: 'Bioluminescent Violet', hex: '#a855f7', role: 'Ubur-Ubur Abisal' },
      { name: 'Emerald Sparkle', hex: '#34d399', role: 'Sensor Selam & UI' },
      { name: 'Midnight Trench', hex: '#020617', role: 'Kegelapan Palung Laut' },
      { name: 'Starlight Silver', hex: '#e2e8f0', role: 'Bintang Langit Malam' }
    ]
  }
];

export const ICONIC_CHARACTERS: CharacterDesignProfile[] = [
  {
    id: 'captain_markus',
    name: 'Kapten Markus',
    role: { id: 'Tetua Pemandu Bahari & Tokoh Adat Arborek', en: 'Elder Boat Captain & Cultural Marine Guide' },
    personality: {
      id: 'Bijaksana, ramah, memiliki intuisi navigasi selat tanpa kompas, dan memegang teguh hukum adat Sasi Laut.',
      en: 'Wise, warm-hearted, intuitively reads ocean currents without compass, and staunchly upholds sacred Sasi customs.'
    },
    visualSilhouette: {
      id: 'Pria paruh baya tegap berkulit sawo matang terbakar mentari, topi anyaman lontar khas pesisir, dan senyum bersahaja.',
      en: 'Sturdy sun-bronzed elder with woven palmyra sun hat, weathered hands, and an inviting generational smile.'
    },
    colorSignatures: ['#78350f', '#0284c7', '#fef08a'],
    signatureGear: {
      id: 'Topi anyaman lontar, kalung taring babi hutan Papua, dan kain selempang tenun motif hiu.',
      en: 'Woven lontar palm hat, wild boar tusk necklace, and woven Papuan textile sash with shark motifs.'
    },
    voiceTone: { id: 'Berat, tenang, berwibawa khas dialek Papua pesisir', en: 'Deep, calm, resonant coastal Papuan cadence' },
    avatarEmoji: '👨🏾‍✈️'
  },
  {
    id: 'dr_althea',
    name: 'Dr. Althea Rumakiek',
    role: { id: 'Ilmuwan Biologi Laut & Peneliti Pari Manta', en: 'Marine Biologist & Manta Ray Specialist' },
    personality: {
      id: 'Cerdas, cekatan, antusias menjelaskan sains terumbu karang kepada wisatawan awam dengan analogi memikat.',
      en: 'Sharp, energetic scientist passionate about translating complex reef ecology into inspiring stories.'
    },
    visualSilhouette: {
      id: 'Wanita muda energik berwetsuit selam modern dengan dive computer holografis dan kamera identifikasi pola manta.',
      en: 'Agile diver in technical high-vis dive suit equipped with holographic wrist dive-computer and manta ID scanner.'
    },
    colorSignatures: ['#06b6d4', '#10b981', '#0f172a'],
    signatureGear: {
      id: 'Masker selam frameless karbon, slate pencatat terumbu, dan hidrofon perekam komunikasi paus.',
      en: 'Frameless carbon dive mask, waterproof reef survey slate, and acoustic hydrophone recorder.'
    },
    voiceTone: { id: 'Jelas, bersahabat, penuh antusiasme saintifik', en: 'Articulate, friendly, filled with scientific wonder' },
    avatarEmoji: '🤿'
  },
  {
    id: 'bripka_simon',
    name: 'Bripka Simon',
    role: { id: 'Polisi Patroli Air & Koordinator Pokmaswas', en: 'Water Patrol Officer & Community Ranger Lead' },
    personality: {
      id: 'Disiplin, waspada, melindungi suaka hiu dari penangkapan ilegal dengan pendekatan tegas namun bersahabat.',
      en: 'Disciplined, vigilant protector of marine sanctuaries from illegal anchoring and destructive fishing.'
    },
    visualSilhouette: {
      id: 'Sosok atletis dengan seragam rompi pelampung taktis oranye cerah, lencana konservasi, dan teropong binokular.',
      en: 'Athletic ranger wearing high-visibility tactical orange life-vest, conservation badge, and marine binoculars.'
    },
    colorSignatures: ['#f97316', '#1e293b', '#ffffff'],
    signatureGear: {
      id: 'Teropong laut jarak jauh, peluit sinyal maritim, dan tablet pemantau radar AIS kapal wisata.',
      en: 'Long-range marine binoculars, signal whistle, and AIS satellite vessel tracking tablet.'
    },
    voiceTone: { id: 'Tegas, sigap, ramah dan mengayomi', en: 'Authoritative, vigilant, yet welcoming to eco-travelers' },
    avatarEmoji: '👮🏾‍♂️'
  },
  {
    id: 'maya_explorer',
    name: 'Maya Nirmala',
    role: { id: 'Fotografer Satwa Liar & Petualang Konservasi', en: 'Wildlife Photojournalist & Conservation Traveler' },
    personality: {
      id: 'Rasa ingin tahu tinggi, sabar menunggu momentum terbaik satwa liar, penganut prinsip Zero Waste.',
      en: 'Curious, patient observer willing to wait hours for the perfect golden-hour wildlife breach.'
    },
    visualSilhouette: {
      id: 'Gadis muda ceria dengan topi rimba penjelajah, kamera dome port bawah air, dan tas ransel ramah lingkungan.',
      en: 'Cheerful explorer with safari sun hat, professional underwater dome housing, and recycled dry-bag.'
    },
    colorSignatures: ['#10b981', '#f59e0b', '#06b6d4'],
    signatureGear: {
      id: 'Kamera mirrorless dome-port bawah air, ransel waterproof daur ulang, dan tumbler stainless steel.',
      en: 'Underwater mirrorless dome camera, recycled ocean plastic dry-pack, and engraved metal flask.'
    },
    voiceTone: { id: 'Ceria, bersemangat, ekspresif', en: 'Vibrant, cheerful, full of creative spark' },
    avatarEmoji: '📸'
  }
];

export const INTERACTIVE_ENVIRONMENT_FEATURES: InteractiveEnvironmentElement[] = [
  {
    id: 'wooden_jetty_dock',
    title: { id: 'Dermaga Kayu Ulin Arborek & Tangga Selam', en: 'Ironwood Jetty & Dive Access Steps' },
    category: 'culture',
    interactivity: {
      id: 'Pemain dapat melangkah dengan suara ketukan kayu ulin realistis, berinteraksi dengan perahu bersandar, atau melompat langsung ke air laut dengan suara deburan splash 3D.',
      en: 'Players walk with authentic ironwood footstep echoes, inspect docked longboats, or dive directly into the water with 3D splash audio.'
    },
    visualDetail: {
      id: 'Tekstur serat kayu ulin yang lapuk alami oleh garam laut, tiang panggung berselimut teritip dan tiram, serta perahu kayu tradisional Papua.',
      en: 'Salt-weathered ironwood planks, submerged pilings encrusted with oysters and barnacles, and traditional Papuan outrigger boats.'
    },
    location: 'Posisi [0, 2.2, 50]'
  },
  {
    id: 'giant_clam_sanctuary',
    title: { id: 'Suaka Kima Raksasa (Tridacna gigas)', en: 'Giant Clam Living Sanctuary' },
    category: 'biodiversity',
    interactivity: {
      id: 'Ketika pemain mendekat di bawah air, mantel kima yang berwarna toska berpendar akan bereaksi menutup cangkangnya secara alami sebagai mekanisme proteksi.',
      en: 'As the diver swims closer, the iridescent turquoise mantle retracts and the dual fluted shells gently clamp shut in natural defense.'
    },
    visualDetail: {
      id: 'Cangkang bergelombang purba berukuran 1,5 meter dengan mantel bergradasi hijau toska, emas, dan bintik biru elektrik fotosintetik.',
      en: '1.5-meter fluted prehistoric shell with iridescent cyan-green mantle tissue cultivating symbiotic photosynthetic algae.'
    },
    location: 'Posisi [28, -2.8, -5]'
  },
  {
    id: 'manta_sandy_station',
    title: { id: 'Stasiun Pembersihan Manta Sandy 14m', en: 'Manta Sandy Deep Cleaning Station' },
    category: 'conservation',
    interactivity: {
      id: 'Pemain dapat mengamati kawanan ikan wrasse pembersih mendekati pari manta raksasa berbentang sayap 6 meter saat mereka melayang damai di atas arus laut.',
      en: 'Divers watch cleaner wrasses peck parasites off gliding 6-meter mantas hovering peacefully in the gentle current.'
    },
    visualDetail: {
      id: 'Palung berpasir putih dikelilingi formasi karang meja bommie, sinar matahari tembus air (God rays), dan partikel plankton mengambang.',
      en: 'White sandy amphitheater surrounded by coral bommies, sunlight caustics dancing on the seabed, and suspended plankton specks.'
    },
    location: 'Posisi [90, -11, 80]'
  },
  {
    id: 'pianemo_cliff_staircase',
    title: { id: '320 Anak Tangga Kayu Karst Pianemo', en: '320-Step Pianemo Karst Stairway' },
    category: 'geology',
    interactivity: {
      id: 'Mendaki tangga kayu dari permukaan laut hingga ketinggian 26 meter, memicu perubahan elevasi kamera, hembusan angin puncak, dan panorama kepulauan 360° spektakuler.',
      en: 'Climbing timber stairs from sea level to 26m altitude triggers camera elevation change, wind audio, and reveals the full 360° star lagoon.'
    },
    visualDetail: {
      id: 'Pegangan tangga kayu ulin, batuan gamping purba berselimut anggrek endemik, dan gardu pandang kayu beratap daun rumbia.',
      en: 'Ironwood balustrades, prehistoric fossilized karst cliffs studded with wild orchids, and a thatched roof observation deck.'
    },
    location: 'Posisi [-95, 26, -55]'
  }
];
