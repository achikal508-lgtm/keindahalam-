import { NpcData, PlayerData, AdminWhitelistEntry } from '../types/roblox';

export const INITIAL_NPCS: NpcData[] = [
  {
    id: 'npc-pedagang-aris',
    name: 'Pedagang Aris (Merchant)',
    archetype: 'merchant',
    behavior: 'idle',
    health: 250,
    maxHealth: 250,
    walkSpeed: 14,
    position: { x: 12.5, y: 3.0, z: -24.0 },
    rotation: { yaw: 180, pitch: 0 },
    isSpawned: true,
    respawnTime: 10,
    attackDamage: 0,
    detectionRadius: 15,
    appearance: {
      skinColor: '#d4a373',
      torsoColor: '#1e3a8a', // Deep navy
      legsColor: '#374151',  // Charcoal
      armsColor: '#d4a373',
      faceStyle: 'smile',
      hairStyle: 'spiky',
      hairColor: '#171717',
      accessory: 'merchant_backpack',
      r15Rig: true
    },
    waypoints: [],
    proximityPrompt: {
      enabled: true,
      actionText: 'Buka Toko',
      objectText: 'Pedagang Aris',
      holdDuration: 0.5,
      maxActivationDistance: 12,
      requiresLineOfSight: false
    },
    dialogueTree: [
      {
        id: 'root',
        speaker: 'Pedagang Aris',
        message: 'Halo petualang! Saya menjual perlengkapan bertahan hidup dan ramuan stamina terbaik di kepulauan ini.',
        choices: [
          { text: 'Tunjukkan barang daganganmu!', action: 'open_shop' },
          { text: 'Ada kabar angin terbaru?', nextDialogId: 'rumors' },
          { text: 'Sampai jumpa nanti.', action: 'close' }
        ]
      },
      {
        id: 'rumors',
        speaker: 'Pedagang Aris',
        message: 'Hati-hati jika pergi ke utara! Penjaga benteng sedang bersiaga karena bandit sering berkeliaran di dekat gua karst.',
        choices: [
          { text: 'Terima kasih informasinya!', action: 'close' }
        ]
      }
    ],
    shopItems: [
      { id: 'item-potion-hp', name: 'Ramuan Darah (Health Potion)', price: 50, description: 'Memulihkan 75 HP seketika.', iconName: 'Heart' },
      { id: 'item-speed-boots', name: 'Sepatu Selam Cepat (Speed Fins)', price: 180, description: 'Menambah +8 WalkSpeed saat berenang.', iconName: 'Zap' },
      { id: 'item-wooden-shield', name: 'Perisai Kayu Besi Papua', price: 250, description: 'Mengurangi kerusakan serangan 25%.', iconName: 'Shield' }
    ],
    pathfindingSettings: {
      agentRadius: 2.0,
      agentHeight: 5.0,
      agentCanJump: true,
      waypointSpacing: 4.0
    }
  },
  {
    id: 'npc-penjaga-benteng',
    name: 'Penjaga Benteng Kael (Guard)',
    archetype: 'guard',
    behavior: 'patrol',
    health: 500,
    maxHealth: 500,
    walkSpeed: 16,
    position: { x: -45.0, y: 5.2, z: 18.0 },
    rotation: { yaw: 90, pitch: 0 },
    isSpawned: true,
    respawnTime: 20,
    attackDamage: 35,
    detectionRadius: 24,
    appearance: {
      skinColor: '#a16207',
      torsoColor: '#7c3aed', // Neon purple armor
      legsColor: '#1e1b4b',
      armsColor: '#7c3aed',
      faceStyle: 'guard',
      hairStyle: 'mohawk',
      hairColor: '#451a03',
      accessory: 'shield_guard',
      r15Rig: true
    },
    waypoints: [
      { id: 'wp-1', x: -45.0, y: 5.2, z: 18.0, waitTime: 3 },
      { id: 'wp-2', x: -20.0, y: 5.2, z: 22.0, waitTime: 2 },
      { id: 'wp-3', x: -15.0, y: 5.2, z: -10.0, waitTime: 4 },
      { id: 'wp-4', x: -40.0, y: 5.2, z: -5.0, waitTime: 2 }
    ],
    proximityPrompt: {
      enabled: true,
      actionText: 'Bicara',
      objectText: 'Penjaga Kael',
      holdDuration: 0.2,
      maxActivationDistance: 10,
      requiresLineOfSight: true
    },
    dialogueTree: [
      {
        id: 'root',
        speaker: 'Penjaga Benteng Kael',
        message: 'Berhenti! Wilayah ini berada di bawah pengawasan penjaga. Tunjukkan bahwa kamu bukan bandit penyusup.',
        choices: [
          { text: 'Saya hanya penjelajah damai.', nextDialogId: 'peaceful' },
          { text: 'Siapa yang kamu jaga di sini?', nextDialogId: 'guard_info' }
        ]
      },
      {
        id: 'peaceful',
        speaker: 'Penjaga Benteng Kael',
        message: 'Bagus. Jaga sikapmu, jangan merusak fasilitas, dan laporkan jika melihat monster atau penjarah.',
        choices: [
          { text: 'Siap laksanakan, Penjaga!', action: 'close' }
        ]
      },
      {
        id: 'guard_info',
        speaker: 'Penjaga Benteng Kael',
        message: 'Kami melindungi artefak kuno dan para penduduk dari serangan makhluk bawah tanah.',
        choices: [
          { text: 'Saya mengerti.', action: 'close' }
        ]
      }
    ],
    pathfindingSettings: {
      agentRadius: 2.2,
      agentHeight: 5.2,
      agentCanJump: true,
      waypointSpacing: 3.5
    }
  },
  {
    id: 'npc-pemandu-wisata',
    name: 'Pemandu Roni (Tour Guide)',
    archetype: 'guide',
    behavior: 'follow',
    health: 200,
    maxHealth: 200,
    walkSpeed: 18,
    position: { x: 0.0, y: 3.5, z: 45.0 },
    rotation: { yaw: 0, pitch: 0 },
    isSpawned: true,
    respawnTime: 15,
    attackDamage: 0,
    detectionRadius: 18,
    appearance: {
      skinColor: '#b45309',
      torsoColor: '#06b6d4', // Neon Cyan
      legsColor: '#0f172a',
      armsColor: '#b45309',
      faceStyle: 'smile',
      hairStyle: 'dreadlocks',
      hairColor: '#0a0a0a',
      accessory: 'none',
      r15Rig: true
    },
    waypoints: [],
    proximityPrompt: {
      enabled: true,
      actionText: 'Minta Bantuan Panduan',
      objectText: 'Pemandu Roni',
      holdDuration: 0.3,
      maxActivationDistance: 12,
      requiresLineOfSight: false
    },
    dialogueTree: [
      {
        id: 'root',
        speaker: 'Pemandu Roni',
        message: 'Selamat datang! Saya siap memandu Anda menjelajahi pulau-pulau eksotis dan spot tersembunyi. Mau saya temani?',
        choices: [
          { text: 'Ikuti saya berkeliling!', action: 'close' },
          { text: 'Jelaskan sejarah tempat ini.', nextDialogId: 'history' }
        ]
      },
      {
        id: 'history',
        speaker: 'Pemandu Roni',
        message: 'Tempat ini dibangun oleh leluhur pelaut ribuan tahun lalu yang hidup berdampingan dengan alam laut.',
        choices: [
          { text: 'Menakjubkan sekali.', action: 'close' }
        ]
      }
    ],
    pathfindingSettings: {
      agentRadius: 2.0,
      agentHeight: 5.0,
      agentCanJump: true,
      waypointSpacing: 3.0
    }
  },
  {
    id: 'npc-musuh-karst',
    name: 'Grom the Shadow Orc (Enemy)',
    archetype: 'enemy',
    behavior: 'pathfinding',
    health: 350,
    maxHealth: 350,
    walkSpeed: 20,
    position: { x: 75.0, y: 4.0, z: -80.0 },
    rotation: { yaw: 270, pitch: 0 },
    isSpawned: true,
    respawnTime: 30,
    attackDamage: 45,
    detectionRadius: 28,
    appearance: {
      skinColor: '#15803d', // Dark Orc Green
      torsoColor: '#3b0764', // Dark Purple
      legsColor: '#172554',
      armsColor: '#15803d',
      faceStyle: 'demon',
      hairStyle: 'none',
      hairColor: '#000000',
      accessory: 'sword_back',
      r15Rig: true
    },
    waypoints: [
      { id: 'wpe-1', x: 75.0, y: 4.0, z: -80.0, waitTime: 1 },
      { id: 'wpe-2', x: 90.0, y: 4.0, z: -60.0, waitTime: 2 },
      { id: 'wpe-3', x: 60.0, y: 4.0, z: -50.0, waitTime: 1 }
    ],
    proximityPrompt: {
      enabled: false,
      actionText: '',
      objectText: '',
      holdDuration: 0,
      maxActivationDistance: 0,
      requiresLineOfSight: false
    },
    dialogueTree: [],
    pathfindingSettings: {
      agentRadius: 2.5,
      agentHeight: 5.5,
      agentCanJump: true,
      waypointSpacing: 2.5
    }
  },
  {
    id: 'npc-tetua-adat',
    name: 'Tetua Maya (Quest Giver)',
    archetype: 'quest_giver',
    behavior: 'guard',
    health: 400,
    maxHealth: 400,
    walkSpeed: 12,
    position: { x: -85.0, y: 26.0, z: -55.0 },
    rotation: { yaw: 45, pitch: 0 },
    isSpawned: true,
    respawnTime: 10,
    attackDamage: 0,
    detectionRadius: 16,
    appearance: {
      skinColor: '#854d0e',
      torsoColor: '#e11d48', // Vibrant crimson
      legsColor: '#f8fafc',
      armsColor: '#854d0e',
      faceStyle: 'elder',
      hairStyle: 'long',
      hairColor: '#e2e8f0', // Silver elder hair
      accessory: 'crown',
      r15Rig: true
    },
    waypoints: [],
    proximityPrompt: {
      enabled: true,
      actionText: 'Terima Quest Leluhur',
      objectText: 'Tetua Maya',
      holdDuration: 0.8,
      maxActivationDistance: 14,
      requiresLineOfSight: true
    },
    dialogueTree: [
      {
        id: 'root',
        speaker: 'Tetua Maya',
        message: 'Salam, anak muda. Pulau suci ini membutuhkan bantuanmu untuk mengamankan 3 Kristal Laut yang hilang.',
        choices: [
          { text: 'Saya bersedia membantu!', action: 'accept_quest' },
          { text: 'Apa hadiah yang akan saya terima?', nextDialogId: 'rewards' },
          { text: 'Saya belum siap saat ini.', action: 'close' }
        ]
      },
      {
        id: 'rewards',
        speaker: 'Tetua Maya',
        message: 'Leluhur akan menganugerahimu 500 Koin Emas, 1200 EXP, dan Mahkota Perlindungan Laut.',
        choices: [
          { text: 'Tawaran yang hebat, saya terima!', action: 'accept_quest' }
        ]
      }
    ],
    quest: {
      id: 'quest-laut-suci',
      title: 'Misi Penyelamatan Kristal Karang Suci',
      description: 'Kalahkan Grom the Shadow Orc dan pulihkan 3 pecahan kristal energi di area bukit utara.',
      rewardGold: 500,
      rewardExp: 1200,
      requiredItem: 'Pecahan Kristal Karang',
      targetCount: 3
    },
    pathfindingSettings: {
      agentRadius: 2.0,
      agentHeight: 5.0,
      agentCanJump: false,
      waypointSpacing: 4.0
    }
  }
];

export const INITIAL_PLAYERS: PlayerData[] = [
  {
    userId: 123456789,
    username: 'NexusOwner',
    displayName: 'Nexus [Owner]',
    role: 'Owner',
    health: 100,
    maxHealth: 100,
    walkSpeed: 16,
    ping: 32,
    position: { x: 5.0, y: 3.5, z: 10.0 },
    isBanned: false,
    isFrozen: false
  },
  {
    userId: 987654321,
    username: 'CyberAdmin99',
    displayName: 'CyberAdmin',
    role: 'Admin',
    health: 100,
    maxHealth: 100,
    walkSpeed: 24,
    ping: 48,
    position: { x: -12.0, y: 5.0, z: -15.0 },
    isBanned: false,
    isFrozen: false
  },
  {
    userId: 554433221,
    username: 'IndoGamer_Pro',
    displayName: 'Budi_Gamer',
    role: 'Moderator',
    health: 85,
    maxHealth: 100,
    walkSpeed: 16,
    ping: 65,
    position: { x: 18.0, y: 3.0, z: -20.0 },
    isBanned: false,
    isFrozen: false
  },
  {
    userId: 778899001,
    username: 'Guest_Speedster',
    displayName: 'NoobRunner',
    role: 'Moderator',
    health: 100,
    maxHealth: 100,
    walkSpeed: 16,
    ping: 110,
    position: { x: 42.0, y: 3.8, z: 30.0 },
    isBanned: false,
    isFrozen: false
  }
];

export const INITIAL_WHITELIST: AdminWhitelistEntry[] = [
  {
    userId: 123456789,
    username: 'NexusOwner',
    role: 'Owner',
    addedBy: 'System Root',
    addedAt: '2026-10-10 12:00:00'
  },
  {
    userId: 987654321,
    username: 'CyberAdmin99',
    role: 'Admin',
    addedBy: 'NexusOwner',
    addedAt: '2026-10-11 14:20:10'
  },
  {
    userId: 554433221,
    username: 'IndoGamer_Pro',
    role: 'Moderator',
    addedBy: 'CyberAdmin99',
    addedAt: '2026-10-12 09:15:33'
  }
];
