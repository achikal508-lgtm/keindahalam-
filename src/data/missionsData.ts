import { TourismMission } from '../types/tour';

export const RAJA_AMPAT_MISSIONS: TourismMission[] = [
  {
    id: 'mission_captain_markus',
    category: 'culture',
    title: {
      id: 'Temui Kapten Markus & Tradisi Bahari',
      en: 'Meet Captain Markus & Marine Lore'
    },
    description: {
      id: 'Temui tetua bahari Kapten Markus di dermaga kayu Arborek untuk mempelajari kearifan navigasi bintang, arus selat, dan pengawasan laut swadaya (Pokmaswas).',
      en: 'Meet elder boat captain Markus on Arborek wooden pier to learn generational celestial navigation, tidal currents, and customary community marine protection.'
    },
    objectiveHint: {
      id: 'Dekati dan klik Kapten Markus di dermaga kayu Arborek',
      en: 'Approach and click Captain Markus at Arborek wooden pier'
    },
    targetLocation: {
      name: {
        id: 'Dermaga Kayu Arborek',
        en: 'Arborek Wooden Jetty'
      },
      coords: [2.5, 2.2, 58]
    },
    xpReward: 200,
    badgeName: {
      id: 'Murid Kapten Bahari',
      en: 'Seafarer Apprentice'
    },
    badgeIcon: '⚓',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'tourist_captain_markus',
    stampColor: '#0284c7'
  },
  {
    id: 'mission_manta_photo',
    category: 'wildlife',
    title: {
      id: 'Abadikan Sang Raksasa Manta',
      en: 'Photograph the Oceanic Giant Manta'
    },
    description: {
      id: 'Selami palung suaka Manta Sandy (kedalaman -12m) dan abadikan foto megah Pari Manta Samudra (Mobula birostris) yang sedang meluncur anggun di atas terumbu karang.',
      en: 'Plunge into Manta Sandy sanctuary (-12m depth) and use the virtual camera to capture the majestic Giant Oceanic Manta soaring above coral cleaning stations.'
    },
    objectiveHint: {
      id: 'Gunakan kamera dan abadikan foto Pari Manta di kedalaman',
      en: 'Use camera to snap photo of Giant Manta underwater'
    },
    targetLocation: {
      name: {
        id: 'Palung Suaka Manta Sandy (-12m)',
        en: 'Manta Sandy Deep Sanctuary (-12m)'
      },
      coords: [90, -11, 80]
    },
    xpReward: 300,
    badgeName: {
      id: 'Fotografer Sang Raksasa',
      en: 'Oceanic Giant Photographer'
    },
    badgeIcon: '📸',
    targetCount: 1,
    triggerType: 'photo_wildlife',
    triggerTarget: 'manta_ray_giant',
    stampColor: '#0ea5e9'
  },
  {
    id: 'mission_turtle_spotter',
    category: 'wildlife',
    title: {
      id: 'Sahabat Penyu Sisik Langka',
      en: 'Hawksbill Turtle Guardian'
    },
    description: {
      id: 'Temukan dan pelajari Penyu Sisik (Eretmochelys imbricata) yang berenang anggun di perairan dangkal dekat pantai berpasir putih.',
      en: 'Locate and inspect the critically endangered Hawksbill Sea Turtle gracefully swimming through shallow turquoise coastal waters.'
    },
    objectiveHint: {
      id: 'Dekati & klik Penyu Sisik di taman terumbu dangkal',
      en: 'Approach & click Hawksbill Turtle in shallow reef'
    },
    targetLocation: {
      name: {
        id: 'Laguna Terumbu Dangkal',
        en: 'Shallow Coral Lagoon'
      },
      coords: [38, -3.5, 12]
    },
    xpReward: 200,
    badgeName: {
      id: 'Sahabat Penyu Bahari',
      en: 'Sea Turtle Guardian'
    },
    badgeIcon: '🐢',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'hawksbill_turtle',
    stampColor: '#10b981'
  },
  {
    id: 'mission_cendrawasih_spot',
    category: 'wildlife',
    title: {
      id: 'Tarian Cendrawasih Merah di Kanopi',
      en: 'Red Bird-of-Paradise Sanctuary'
    },
    description: {
      id: 'Observasi burung surga endemik Papua, Burung Cendrawasih Merah (Paradisaea rubra), yang bertengger di kanopi pepohonan lereng bukit karst Pianemo.',
      en: 'Observe the endemic Red Bird-of-Paradise perched within tropical canopy foliage along Pianemo’s karst limestone hillsides.'
    },
    objectiveHint: {
      id: 'Dekati & klik Burung Cendrawasih Merah di pohon karst',
      en: 'Approach & click Red Bird-of-Paradise in karst forest'
    },
    targetLocation: {
      name: {
        id: 'Kanopi Bukit Karst Pianemo',
        en: 'Pianemo Karst Forest Canopy'
      },
      coords: [-85, 18, -40]
    },
    xpReward: 300,
    badgeName: {
      id: 'Saksi Burung Surga',
      en: 'Paradise Bird Witness'
    },
    badgeIcon: '🪶',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'cendrawasih_bird',
    stampColor: '#f43f5e'
  },
  {
    id: 'mission_shark_safari',
    category: 'wildlife',
    title: {
      id: 'Ekspedisi Hiu Karang Sirip Hitam',
      en: 'Blacktip Reef Shark Expedition'
    },
    description: {
      id: 'Selami lereng terumbu luar untuk mengamati Hiu Karang Sirip Hitam (Carcharhinus melanopterus), predator puncak yang menjaga keseimbangan genetika ikan karang.',
      en: 'Dive into outer reef slopes to observe the Blacktip Reef Shark, an essential apex predator maintaining reef equilibrium.'
    },
    objectiveHint: {
      id: 'Selami tubir karang & klik Hiu Karang Sirip Hitam',
      en: 'Dive to outer reef drop-off & click Blacktip Shark'
    },
    targetLocation: {
      name: {
        id: 'Tubir Karang Luar (-7m)',
        en: 'Outer Reef Drop-off (-7m)'
      },
      coords: [70, -7, 45]
    },
    xpReward: 250,
    badgeName: {
      id: 'Penjaga Apex Terumbu',
      en: 'Reef Apex Watcher'
    },
    badgeIcon: '🦈',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'blacktip_shark',
    stampColor: '#38bdf8'
  },
  {
    id: 'mission_coconut_crab',
    category: 'wildlife',
    title: {
      id: 'Ketam Kenari Penjaga Hutan Kelapa',
      en: 'Coconut Crab Sentinel'
    },
    description: {
      id: 'Temukan Kepiting Kelapa / Ketam Kenari (Birgus latro), artropoda darat terbesar di dunia yang mampu membelah buah kelapa utuh dengan capit kuatnya.',
      en: 'Find the giant Coconut Crab (Birgus latro), Earth’s largest terrestrial arthropod capable of cracking coconuts with its powerful claws.'
    },
    objectiveHint: {
      id: 'Cari & klik Kepiting Kelapa di bawah pohon kelapa pantai',
      en: 'Find & click Coconut Crab beneath beach coconut palms'
    },
    targetLocation: {
      name: {
        id: 'Pantai Pasir Putih Arborek',
        en: 'Arborek White Sand Beach'
      },
      coords: [-62, 1.4, 28]
    },
    xpReward: 200,
    badgeName: {
      id: 'Penemu Ketam Kenari',
      en: 'Coconut Crab Tracker'
    },
    badgeIcon: '🦀',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'coconut_crab',
    stampColor: '#d97706'
  },
  {
    id: 'mission_coral_research',
    category: 'conservation',
    title: {
      id: 'Peneliti Terumbu Karang & Kima Raksasa',
      en: 'Coral Garden & Giant Clam Biologist'
    },
    description: {
      id: 'Lakukan inspeksi biologis pada Kima Raksasa (Tridacna gigas) yang berumur puluhan tahun dan koloni karang Acropora bercabang di Sawandarek.',
      en: 'Conduct biological inspection on multi-decade old Giant Clams (Tridacna gigas) and branching Acropora coral colonies at Sawandarek.'
    },
    objectiveHint: {
      id: 'Klik Kima Raksasa di dasar taman karang',
      en: 'Click Giant Clam or coral bommie in reef bed'
    },
    targetLocation: {
      name: {
        id: 'Taman Karang Sawandarek',
        en: 'Sawandarek Coral Garden'
      },
      coords: [28, -2.8, -5]
    },
    xpReward: 250,
    badgeName: {
      id: 'Biolog Terumbu Karang',
      en: 'Marine Reef Biologist'
    },
    badgeIcon: '🪸',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'giant_clam',
    stampColor: '#ec4899'
  },
  {
    id: 'mission_pianemo_summit',
    category: 'exploration',
    title: {
      id: 'Penakluk 320 Tangga Karst Pianemo',
      en: 'Pianemo Karst Summit Conqueror'
    },
    description: {
      id: 'Daki tangga kayu ulin konservasi hingga mencapai puncak gardu pandang Pianemo (ketinggian >22 meter) untuk menikmati panorama gugusan karst zamrud legendaris.',
      en: 'Ascend the 320-step ironwood conservation boardwalk to the highest summit deck (>22m elevation) overlooking the legendary emerald karst archipelago.'
    },
    objectiveHint: {
      id: 'Capai gardu pandang puncak Pianemo (Ketinggian >22m)',
      en: 'Reach Pianemo highest summit deck (>22m elevation)'
    },
    targetLocation: {
      name: {
        id: 'Puncak Bukit Karst Pianemo',
        en: 'Pianemo Karst Summit Peak'
      },
      coords: [-95, 26, -55]
    },
    xpReward: 300,
    badgeName: {
      id: 'Penjelajah Puncak Karst',
      en: 'Karst Peak Explorer'
    },
    badgeIcon: '⛰️',
    targetCount: 1,
    triggerType: 'summit_climb',
    triggerTarget: 'pianemo_peak',
    stampColor: '#14b8a6'
  },
  {
    id: 'mission_karst_cave',
    category: 'exploration',
    title: {
      id: 'Penjelajah Gua Karst Laut Prasejarah',
      en: 'Prehistoric Marine Karst Cave'
    },
    description: {
      id: 'Telusuri ceruk gua batuan gamping karst kuno dengan formasi stalaktit menawan yang menjorok langsung ke air laguna zamrud yang hening.',
      en: 'Explore the ancient marine limestone karst cavern adorned with hanging stalactites plunging directly into tranquil emerald lagoon waters.'
    },
    objectiveHint: {
      id: 'Kunjungi lokasi Gua Karst Laut Prasejarah',
      en: 'Visit Prehistoric Marine Karst Cave'
    },
    targetLocation: {
      name: {
        id: 'Gua Karst Laut Prasejarah',
        en: 'Prehistoric Marine Karst Cave'
      },
      coords: [-110, 1.8, 90]
    },
    xpReward: 200,
    badgeName: {
      id: 'Speleolog Bahari',
      en: 'Marine Speleologist'
    },
    badgeIcon: '🧭',
    targetCount: 1,
    triggerType: 'visit_location',
    triggerTarget: 'karst_cave',
    stampColor: '#8b5cf6'
  },
  {
    id: 'mission_cultural_sasi',
    category: 'culture',
    title: {
      id: 'Perahu Longboat & Kearifan Sasi Laut',
      en: 'Papuan Longboat & Sasi Custom'
    },
    description: {
      id: 'Kunjungi perahu kayu tradisional bersemang (katir) suku Maya di dermaga dan pelajari hukum adat Sasi Laut yang melarang eksploitasi berlebihan demi regenerasi alam.',
      en: 'Inspect the traditional Papuan outrigger longboat docked at the jetty and learn the indigenous Sasi Laut custom enforcing zero overfishing.'
    },
    objectiveHint: {
      id: 'Klik perahu longboat kayu tradisional di dermaga',
      en: 'Click traditional longboat moored at jetty'
    },
    targetLocation: {
      name: {
        id: 'Tambatan Perahu Longboat',
        en: 'Wooden Longboat Mooring'
      },
      coords: [-5, 0.4, 62]
    },
    xpReward: 200,
    badgeName: {
      id: 'Duta Budaya Sasi Laut',
      en: 'Sasi Marine Custom Ambassador'
    },
    badgeIcon: '🛶',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'wooden_longboat',
    stampColor: '#f59e0b'
  },
  {
    id: 'mission_homestay_visit',
    category: 'culture',
    title: {
      id: 'Ekowisata Homestay Ramah Lingkungan',
      en: 'Indigenous Coastal Homestay Visit'
    },
    description: {
      id: 'Kunjungi rumah panggung kayu beratap rumbia suku pesisir Arborek yang mengusung konsep ekowisata berbasis komunitas (Community-Based Ecotourism).',
      en: 'Visit the traditional stilt house made from local timber and thatch, showcasing community-owned sustainable hospitality.'
    },
    objectiveHint: {
      id: 'Klik & amati Rumah Panggung Adat Pesisir',
      en: 'Click & inspect Coastal Stilt House'
    },
    targetLocation: {
      name: {
        id: 'Rumah Panggung Adat Arborek',
        en: 'Arborek Coastal Stilt House'
      },
      coords: [-25, 2.8, 85]
    },
    xpReward: 200,
    badgeName: {
      id: 'Sahabat Desa Adat',
      en: 'Indigenous Community Friend'
    },
    badgeIcon: '🏡',
    targetCount: 1,
    triggerType: 'inspect_entity',
    triggerTarget: 'honai_stilt_house',
    stampColor: '#6366f1'
  },
  {
    id: 'mission_photo_safari',
    category: 'exploration',
    title: {
      id: 'Album Kenangan Safari Wisata (3 Foto)',
      en: 'Travel Photo Safari (Snap 3 Photos)'
    },
    description: {
      id: 'Gunakan kamera virtual di HUD untuk memotret setidaknya 3 momen indah selama berwisata di Raja Ampat (tersimpan di album kenangan ekspedisi).',
      en: 'Use the in-game HUD camera to capture at least 3 scenic travel snapshots during your Raja Ampat journey.'
    },
    objectiveHint: {
      id: 'Ambil 3 foto wisata menggunakan tombol Kamera',
      en: 'Capture 3 travel photos using the Camera tool'
    },
    targetLocation: {
      name: {
        id: 'Spot Wisata Bebas Raja Ampat',
        en: 'Any Raja Ampat Scenic Spot'
      }
    },
    xpReward: 250,
    badgeName: {
      id: 'Dokumenter Wisata Bahari',
      en: 'Marine Photojournalist'
    },
    badgeIcon: '📷',
    targetCount: 3,
    triggerType: 'photo_count',
    triggerTarget: '3_photos',
    stampColor: '#a855f7'
  },
  {
    id: 'mission_conservation_pledge',
    category: 'conservation',
    title: {
      id: 'Ikrar Resmi Wisatawan Lestari',
      en: 'Official Ocean Guardian Pledge'
    },
    description: {
      id: 'Tanda tangani 5 prinsip wisata ramah lingkungan Raja Ampat: anti-plastik sekali pakai, sunscreen ramah karang, tidak menyentuh karang, hormati adat, dan terbitkan sertifikat resmi.',
      en: 'Sign the 5 regenerative tourism principles: zero single-use plastics, reef-safe sunscreen, touch-no-corals, honor customs, and generate your certificate.'
    },
    objectiveHint: {
      id: 'Tandatangani Ikrar Lestari & terbitkan sertifikat',
      en: 'Sign the Ocean Pledge & create certificate'
    },
    targetLocation: {
      name: {
        id: 'Pusat Konservasi Kelestarian',
        en: 'Marine Conservation Center'
      }
    },
    xpReward: 350,
    badgeName: {
      id: 'Duta Kelestarian Dunia',
      en: 'Global Conservation Ambassador'
    },
    badgeIcon: '🛡️',
    targetCount: 1,
    triggerType: 'sign_pledge',
    stampColor: '#059669'
  }
];

export function calculateExplorerLevel(totalXp: number): {
  level: number;
  rankTitle: { id: string; en: string };
  nextLevelXp: number;
  progressPercent: number;
} {
  const ranks = [
    { minXp: 0, title: { id: 'Wisatawan Pemula', en: 'Novice Traveler' } },
    { minXp: 250, title: { id: 'Penjelajah Pesisir', en: 'Coastal Explorer' } },
    { minXp: 600, title: { id: 'Penyelam Terumbu', en: 'Reef Diver' } },
    { minXp: 1100, title: { id: 'Biolog Bahari Papua', en: 'Papua Marine Biologist' } },
    { minXp: 1700, title: { id: 'Duta Kelestarian Adat', en: 'Heritage Conservation Ambassador' } },
    { minXp: 2500, title: { id: 'Duta Kehormatan Raja Ampat', en: 'Grand Raja Ampat Ambassador' } }
  ];

  let currentRankIndex = 0;
  for (let i = ranks.length - 1; i >= 0; i--) {
    if (totalXp >= ranks[i].minXp) {
      currentRankIndex = i;
      break;
    }
  }

  const level = currentRankIndex + 1;
  const currentRank = ranks[currentRankIndex];
  const nextRank = ranks[currentRankIndex + 1];

  if (!nextRank) {
    return {
      level,
      rankTitle: currentRank.title,
      nextLevelXp: totalXp,
      progressPercent: 100
    };
  }

  const currentLevelBase = currentRank.minXp;
  const xpInCurrentLevel = totalXp - currentLevelBase;
  const xpNeededForNext = nextRank.minXp - currentLevelBase;
  const progressPercent = Math.min(100, Math.max(0, (xpInCurrentLevel / xpNeededForNext) * 100));

  return {
    level,
    rankTitle: currentRank.title,
    nextLevelXp: nextRank.minXp,
    progressPercent
  };
}
