import { NPCData, PlayerData, AuditLog, ServerStats } from '../types/roblox';

export const INITIAL_NPCS: NPCData[] = [
  {
    id: 'npc-merchant-1',
    name: 'Gideon the Wandering Trader',
    title: 'Pedagang Keliling Kerajaan',
    role: 'merchant',
    isSpawned: true,
    position: { x: -8, y: 0, z: -6 },
    rotation: 45,
    walkSpeed: 12,
    health: 200,
    maxHealth: 200,
    behavior: 'idle',
    patrolWaypoints: [
      { x: -8, y: 0, z: -6 },
      { x: -4, y: 0, z: -10 },
      { x: -12, y: 0, z: -8 }
    ],
    guardRadius: 10,
    aggroRadius: 0,
    attackDamage: 0,
    attackCooldown: 2,
    respawnTime: 10,
    appearance: {
      skinColor: '#fcd34d',
      torsoColor: '#0284c7',
      limbColor: '#1e293b',
      facePreset: 'smile',
      hairStyle: 'tophat',
      hairColor: '#0f172a',
      accessory: 'shield',
      rigType: 'R15'
    },
    currentAnimation: 'idle',
    proximityPrompt: {
      enabled: true,
      actionText: 'Buka Toko',
      objectText: 'Gideon',
      holdDuration: 0.5,
      maxActivationDistance: 14,
      requiresLineOfSight: false,
      keyCode: 'E'
    },
    dialogue: [
      {
        id: 'diag-1',
        speaker: 'Gideon',
        text: 'Salam petualang! Saya memiliki perlengkapan terlangka dari pelosok negeri. Mau melihat barang dagangan saya?',
        options: [
          { id: 'opt-1', label: 'Buka Toko Perlengkapan', action: 'open_shop' },
          { id: 'opt-2', label: 'Ada kabar angin terbaru?', nextDialogId: 'diag-2' },
          { id: 'opt-3', label: 'Sampai jumpa nanti.', action: 'close' }
        ]
      },
      {
        id: 'diag-2',
        speaker: 'Gideon',
        text: 'Hati-hati di gerbang timur! Pasukan Voidstalker terlihat berkeliaran mencari mangsa...',
        options: [
          { id: 'opt-4', label: 'Terima kasih atas infonya!', action: 'close' }
        ]
      }
    ],
    shopItems: [
      {
        id: 'item-katana',
        name: 'Neon Cyber Katana',
        price: 450,
        category: 'weapon',
        icon: '⚔️',
        stock: 5,
        description: 'Pedang berenergi plasma dengan tebasan berkecepatan tinggi.'
      },
      {
        id: 'item-shield',
        name: 'Aegis Energy Shield',
        price: 320,
        category: 'armor',
        icon: '🛡️',
        stock: 3,
        description: 'Perisai pelindung yang meredam 40% serangan musuh.'
      },
      {
        id: 'item-potion',
        name: 'Elixir of Swiftness',
        price: 80,
        category: 'potion',
        icon: '🧪',
        stock: 15,
        description: 'Meningkatkan WalkSpeed karakter sebesar +12 studs/s selama 30 detik.'
      },
      {
        id: 'item-medkit',
        name: 'Hyper Medkit',
        price: 120,
        category: 'potion',
        icon: '❤️',
        stock: 8,
        description: 'Memulihkan 75 HP seketika.'
      }
    ],
    statusText: 'Menunggu pembeli'
  },
  {
    id: 'npc-guard-1',
    name: 'Captain Aethelgard',
    title: 'Komandan Penjaga Benteng',
    role: 'guard',
    isSpawned: true,
    position: { x: 10, y: 0, z: -12 },
    rotation: 180,
    walkSpeed: 16,
    health: 500,
    maxHealth: 500,
    behavior: 'guard',
    patrolWaypoints: [
      { x: 10, y: 0, z: -12 },
      { x: 18, y: 0, z: -12 },
      { x: 10, y: 0, z: -6 }
    ],
    guardRadius: 18,
    aggroRadius: 15,
    attackDamage: 35,
    attackCooldown: 1.2,
    respawnTime: 15,
    appearance: {
      skinColor: '#fed7aa',
      torsoColor: '#1e3a8a',
      limbColor: '#3b82f6',
      facePreset: 'knight',
      hairStyle: 'helmet',
      hairColor: '#94a3b8',
      accessory: 'katana',
      rigType: 'R15'
    },
    currentAnimation: 'guard',
    proximityPrompt: {
      enabled: true,
      actionText: 'Lapor Petugas',
      objectText: 'Captain Aethelgard',
      holdDuration: 0.3,
      maxActivationDistance: 12,
      requiresLineOfSight: true,
      keyCode: 'E'
    },
    dialogue: [
      {
        id: 'diag-g1',
        speaker: 'Captain Aethelgard',
        text: 'Berhenti! Ini adalah perimeter aman benteng. Tetap waspada terhadap monster di luar benteng!',
        options: [
          { id: 'opt-g1', label: 'Siap komandan, kami akan berhati-hati.', action: 'close' },
          { id: 'opt-g2', label: 'Bolehkah saya membantu patroli?', nextDialogId: 'diag-g2' }
        ]
      },
      {
        id: 'diag-g2',
        speaker: 'Captain Aethelgard',
        text: 'Bagus! Jika kamu melihat Voidstalker Marauder, basmi mereka dan laporkan ke admin.',
        options: [
          { id: 'opt-g3', label: 'Saya terima tugas ini!', action: 'accept_quest' }
        ]
      }
    ],
    quest: {
      id: 'quest-guard-1',
      title: 'Patroli Gerbang Utara',
      objective: 'Kalahkan 3 Voidstalker Marauder di zona rintangan.',
      rewardExp: 250,
      rewardCoins: 500,
      requiredLevel: 2
    },
    statusText: 'Menjaga perimeter benteng'
  },
  {
    id: 'npc-guide-1',
    name: 'Lumira the Navigator',
    title: 'Pemandu Alam Semesta',
    role: 'guide',
    isSpawned: true,
    position: { x: 0, y: 0, z: -4 },
    rotation: 0,
    walkSpeed: 14,
    health: 150,
    maxHealth: 150,
    behavior: 'idle',
    patrolWaypoints: [
      { x: 0, y: 0, z: -4 },
      { x: 4, y: 0, z: -2 },
      { x: -4, y: 0, z: -2 }
    ],
    guardRadius: 8,
    aggroRadius: 0,
    attackDamage: 0,
    attackCooldown: 2,
    respawnTime: 10,
    appearance: {
      skinColor: '#fde68a',
      torsoColor: '#7c3aed',
      limbColor: '#c084fc',
      facePreset: 'cute',
      hairStyle: 'crown',
      hairColor: '#38bdf8',
      accessory: 'wings',
      rigType: 'R15'
    },
    currentAnimation: 'wave',
    proximityPrompt: {
      enabled: true,
      actionText: 'Tanya Petunjuk',
      objectText: 'Lumira',
      holdDuration: 0.2,
      maxActivationDistance: 15,
      requiresLineOfSight: false,
      keyCode: 'E'
    },
    dialogue: [
      {
        id: 'diag-l1',
        speaker: 'Lumira',
        text: 'Selamat datang di dunia simulasi Roblox Luau! Kamu bisa mengendalikan pemain dengan tombol WASD atau tombol sentuh di layar.',
        options: [
          { id: 'opt-l1', label: 'Bagaimana cara membuka Admin Panel?', nextDialogId: 'diag-l2' },
          { id: 'opt-l2', label: 'Bagaimana cara kerja Pathfinding NPC?', nextDialogId: 'diag-l3' },
          { id: 'opt-l3', label: 'Terima kasih, Lumira!', action: 'close' }
        ]
      },
      {
        id: 'diag-l2',
        speaker: 'Lumira',
        text: 'Tekan tombol F2 di keyboard atau klik tombol petir ⚡ neon di pojok kanan layar!',
        options: [
          { id: 'opt-l4', label: 'Keren, saya mengerti.', action: 'close' }
        ]
      },
      {
        id: 'diag-l3',
        speaker: 'Lumira',
        text: 'NPC musuh dan patroli menggunakan PathfindingService nyata untuk menghitung rute A* mengitari pilar dan rintangan tanpa menabrak!',
        options: [
          { id: 'opt-l5', label: 'Luar biasa!', action: 'close' }
        ]
      }
    ],
    statusText: 'Menyapa pengunjung baru'
  },
  {
    id: 'npc-enemy-1',
    name: 'Voidstalker Marauder',
    title: 'Musuh Bayangan Ruang Hampa',
    role: 'enemy',
    isSpawned: true,
    position: { x: 16, y: 0, z: 12 },
    rotation: 270,
    walkSpeed: 18,
    health: 300,
    maxHealth: 300,
    behavior: 'pathfind',
    patrolWaypoints: [
      { x: 16, y: 0, z: 12 },
      { x: 6, y: 0, z: 18 },
      { x: 20, y: 0, z: 22 },
      { x: 12, y: 0, z: 8 }
    ],
    guardRadius: 30,
    aggroRadius: 22,
    attackDamage: 20,
    attackCooldown: 1.0,
    respawnTime: 8,
    appearance: {
      skinColor: '#18181b',
      torsoColor: '#b91c1c',
      limbColor: '#7f1d1d',
      facePreset: 'evil',
      hairStyle: 'spikey',
      hairColor: '#ef4444',
      accessory: 'katana',
      rigType: 'R15'
    },
    currentAnimation: 'attack',
    proximityPrompt: {
      enabled: false,
      actionText: 'Serang',
      objectText: 'Voidstalker',
      holdDuration: 0,
      maxActivationDistance: 0,
      requiresLineOfSight: true,
      keyCode: 'F'
    },
    dialogue: [],
    statusText: 'Mengintai target (Aggro aktif)'
  },
  {
    id: 'npc-civilian-1',
    name: 'Cyber Scout Jax',
    title: 'Warga Neo-Blox',
    role: 'civilian',
    isSpawned: true,
    position: { x: -14, y: 0, z: 8 },
    rotation: 90,
    walkSpeed: 14,
    health: 100,
    maxHealth: 100,
    behavior: 'patrol',
    patrolWaypoints: [
      { x: -14, y: 0, z: 8 },
      { x: -8, y: 0, z: 14 },
      { x: -16, y: 0, z: 20 }
    ],
    guardRadius: 10,
    aggroRadius: 0,
    attackDamage: 0,
    attackCooldown: 2,
    respawnTime: 5,
    appearance: {
      skinColor: '#fed7aa',
      torsoColor: '#0f766e',
      limbColor: '#115e59',
      facePreset: 'determined',
      hairStyle: 'spikey',
      hairColor: '#06b6d4',
      accessory: 'goggles',
      rigType: 'R15'
    },
    currentAnimation: 'walk',
    proximityPrompt: {
      enabled: true,
      actionText: 'Menyapa',
      objectText: 'Jax',
      holdDuration: 0.1,
      maxActivationDistance: 10,
      requiresLineOfSight: false,
      keyCode: 'E'
    },
    dialogue: [
      {
        id: 'diag-c1',
        speaker: 'Jax',
        text: 'Hai! Saya sedang menguji modul kecepatan bionik baru. Kota ini terasa sangat futuristik ya?',
        options: [
          { id: 'opt-c1', label: 'Ya, selamat berolahraga!', action: 'close' }
        ]
      }
    ],
    statusText: 'Sedang berpatroli santai'
  }
];

export const INITIAL_PLAYERS: PlayerData[] = [
  {
    userId: 123456789,
    name: 'Builderman (Owner)',
    username: 'Builderman',
    displayName: 'Builderman (Owner)',
    role: 'Owner',
    ping: 28,
    health: 100,
    maxHealth: 100,
    walkSpeed: 16,
    position: { x: 0, y: 0, z: 6 },
    isBanned: false,
    isFrozen: false,
    coins: 15000,
    inventory: ['Neon Cyber Katana', 'Hyper Medkit']
  },
  {
    userId: 987654321,
    name: 'ScriptDev_Pro',
    username: 'ScriptDev_Pro',
    displayName: 'ScriptDev_Pro',
    role: 'SuperAdmin',
    ping: 34,
    health: 100,
    maxHealth: 100,
    walkSpeed: 16,
    position: { x: 4, y: 0, z: 5 },
    isBanned: false,
    isFrozen: false,
    coins: 4500,
    inventory: ['Aegis Energy Shield']
  },
  {
    userId: 887766554,
    name: 'AndroidWarrior',
    username: 'AndroidWarrior',
    displayName: 'AndroidWarrior',
    role: 'Moderator',
    ping: 58,
    health: 95,
    maxHealth: 100,
    walkSpeed: 16,
    position: { x: -5, y: 0, z: 3 },
    isBanned: false,
    isFrozen: false,
    coins: 1200,
    inventory: ['Elixir of Swiftness']
  },
  {
    userId: 554433221,
    name: 'GuestExplorer_77',
    username: 'GuestExplorer_77',
    displayName: 'GuestExplorer_77',
    role: 'Guest',
    ping: 72,
    health: 80,
    maxHealth: 100,
    walkSpeed: 16,
    position: { x: -8, y: 0, z: 10 },
    isBanned: false,
    isFrozen: false,
    coins: 150,
    inventory: []
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-10-14 07:15:02',
    adminUserId: 123456789,
    adminName: 'Builderman',
    action: 'SERVER_BOOT',
    category: 'security',
    details: 'Inisialisasi sistem otorisasi UserId & RemoteEvent listener berhasil',
    status: 'success'
  },
  {
    id: 'log-2',
    timestamp: '2026-10-14 07:15:05',
    adminUserId: 123456789,
    adminName: 'Builderman',
    action: 'SPAWN_ALL_DEFAULT_NPCS',
    category: 'spawn',
    details: '5 NPC template di-spawn ke workspace (Gideon, Aethelgard, Lumira, Voidstalker, Jax)',
    status: 'success'
  },
  {
    id: 'log-3',
    timestamp: '2026-10-14 07:16:30',
    adminUserId: 987654321,
    adminName: 'ScriptDev_Pro',
    action: 'PATHFINDING_INITIALIZED',
    category: 'security',
    details: 'Navmesh grid dihitung untuk 4 rintangan statis dengan resolusi 2 studs',
    status: 'success'
  }
];

export const INITIAL_SERVER_STATS: ServerStats = {
  uptimeSeconds: 1420,
  activePlayers: 4,
  activeNPCs: 5,
  serverFps: 60,
  memoryUsageMb: 412,
  networkPingMs: 32,
  dataStoreRequests: 18,
  securityViolations: 0
};
