/**
 * TypeScript Interfaces for Roblox Admin Panel & NPC Manager Suite
 */

export type AdminRole = 'Owner' | 'SuperAdmin' | 'Admin' | 'Moderator' | 'Guest';

export type NpcArchetype = 'merchant' | 'guard' | 'guide' | 'enemy' | 'quest_giver' | string;
export type NPCRole = NpcArchetype;

export type NpcBehavior = 'idle' | 'patrol' | 'follow' | 'guard' | 'pathfinding' | 'pathfind' | string;
export type NPCBehavior = NpcBehavior;

export type NpcAnimationState = 'idle' | 'walk' | 'run' | 'wave' | 'attack' | 'dance' | 'defeat' | string;
export type NPCAnimation = NpcAnimationState;

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface Waypoint {
  id: string;
  x: number;
  y: number;
  z: number;
  waitTime: number; // in seconds
}

export interface DialogueChoice {
  id?: string;
  text?: string;
  label?: string;
  nextDialogId?: string;
  action?: 'open_shop' | 'accept_quest' | 'close' | string;
}

export interface DialogueNode {
  id: string;
  speaker?: string;
  message?: string;
  text?: string;
  choices?: DialogueChoice[];
  options?: DialogueChoice[];
}

export interface QuestItem {
  id: string;
  title: string;
  description?: string;
  objective?: string;
  rewardGold?: number;
  rewardCoins?: number;
  rewardExp?: number;
  requiredItem?: string;
  targetCount?: number;
  requiredLevel?: number;
}

export interface MerchantItem {
  id: string;
  name: string;
  price: number;
  description: string;
  iconName?: string;
  icon?: string;
  category?: string;
  stock?: number;
}

export type ShopItem = MerchantItem;

export interface NpcAppearance {
  skinColor: string; // Hex color
  torsoColor: string;
  legsColor?: string;
  armsColor?: string;
  limbColor?: string;
  faceStyle?: 'smile' | 'serious' | 'cyborg' | 'demon' | 'guard' | 'elder' | string;
  facePreset?: string;
  hairStyle?: 'none' | 'spiky' | 'spikey' | 'mohawk' | 'dreadlocks' | 'long' | 'hood' | 'helmet' | 'crown' | string;
  hairColor: string;
  accessory?: 'none' | 'sword_back' | 'merchant_backpack' | 'wings' | 'shield_guard' | 'crown' | 'katana' | 'goggles' | string;
  r15Rig?: boolean;
  rigType?: 'R6' | 'R15' | string;
}

export interface NpcData {
  id: string;
  name: string;
  title?: string;
  archetype?: NpcArchetype;
  role?: NpcArchetype;
  behavior: NpcBehavior;
  health: number;
  maxHealth: number;
  walkSpeed: number;
  position: { x: number; y: number; z: number };
  rotation?: any;
  currentAnimation?: NpcAnimationState | string;
  isSpawned: boolean;
  respawnTime: number; // seconds
  attackDamage: number;
  attackCooldown?: number;
  detectionRadius?: number;
  guardRadius?: number;
  aggroRadius?: number;
  appearance: NpcAppearance;
  waypoints?: Waypoint[];
  patrolWaypoints?: Waypoint[] | any[];
  proximityPrompt: {
    enabled: boolean;
    actionText: string;
    objectText: string;
    holdDuration: number;
    maxActivationDistance: number;
    requiresLineOfSight: boolean;
    keyCode?: string;
  };
  dialogueTree?: DialogueNode[];
  dialogue?: DialogueNode[];
  quest?: QuestItem;
  shopItems?: MerchantItem[];
  statusText?: string;
  pathfindingSettings?: {
    agentRadius: number;
    agentHeight: number;
    agentCanJump: boolean;
    waypointSpacing: number;
  };
}

export type NPCData = NpcData;

export interface PlayerData {
  userId: number;
  username: string;
  displayName: string;
  name?: string;
  role: AdminRole;
  health: number;
  maxHealth: number;
  walkSpeed?: number;
  ping: number;
  position: { x: number; y: number; z: number };
  isBanned: boolean;
  isFrozen: boolean;
  coins?: number;
  inventory?: string[];
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  adminUsername: string;
  adminUserId: number;
  action: string;
  target: string;
  details: string;
  category: 'spawn' | 'edit' | 'despawn' | 'player_action' | 'security' | 'system' | string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  adminUsername?: string;
  adminName?: string;
  adminUserId: number;
  action: string;
  details: string;
  category?: string;
  status?: 'success' | 'denied' | 'error' | string;
}

export interface ServerStats {
  playerCount?: number;
  activePlayers?: number;
  maxPlayers?: number;
  serverUptime?: number;
  uptimeSeconds?: number;
  averagePing?: number;
  memoryUsageMb?: number;
  heartbeatRate?: number;
  serverFps?: number;
  networkPingMs?: number;
  activeNPCs?: number;
  dataStoreRequests?: number;
  securityViolations?: number;
}

export interface AdminWhitelistEntry {
  userId: number;
  username: string;
  role: AdminRole;
  addedBy: string;
  addedAt: string;
}

export interface RobloxCharacter {
  id: string;
  name: string;
  role?: string;
  description?: string;
  status?: string;
  bodyType?: string;
  bodyColors?: any;
  proportions?: any;
  face?: any;
  hair?: any;
  clothing?: any;
  accessories?: any[];
  animations?: any;
  animation?: any;
  tags?: string[];
  likes?: number;
  downloads?: number;
  isFeatured?: boolean;
  price?: number;
  avatarUrl?: string;
  creatorId?: number | string;
  creatorName?: string;
  lastModifiedBy?: string;
  lastModifiedEmail?: string;
  lastModifiedAt?: string;
  version?: number;
  appearance?: NpcAppearance;
}

export interface CharacterHistoryEntry {
  id: string;
  characterId: string;
  characterName?: string;
  action: string;
  changedBy: string;
  changedByEmail?: string;
  userEmail?: string;
  timestamp: string;
  changesSummary?: string;
  changeSummary?: string;
}

export interface CatalogItemPreset {
  id: string;
  name: string;
  category: string;
  assetId?: string;
  icon?: string;
  iconName?: string;
  previewColor?: string;
  isAllowed?: boolean;
  defaultData?: any;
}

export interface LuauScriptFile {
  name: string;
  path: string;
  type: string;
  category: string;
  description: string;
  code: string;
}
