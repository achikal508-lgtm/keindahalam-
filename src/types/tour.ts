export type Language = 'id' | 'en';

export type HotspotCategory = 'biodiversity' | 'conservation' | 'culture' | 'geology';

export interface Hotspot {
  id: string;
  yaw: number; // in degrees, 0 to 360
  pitch: number; // in degrees, -90 to 90
  category: HotspotCategory;
  title: {
    id: string;
    en: string;
  };
  shortDesc: {
    id: string;
    en: string;
  };
  details: {
    id: string;
    en: string;
  };
  scientificName?: string;
  iucnStatus?: string;
  conservationTips: {
    id: string[];
    en: string[];
  };
}

export interface Scene {
  id: string;
  order: number;
  type: 'surface' | 'underwater';
  title: {
    id: string;
    en: string;
  };
  locationName: {
    id: string;
    en: string;
  };
  subtitle: {
    id: string;
    en: string;
  };
  imagePath: string;
  initialYaw: number;
  initialPitch: number;
  fov: number;
  durationSeconds: number; // For guided tour
  narration: {
    id: string;
    en: string;
  };
  hotspots: Hotspot[];
  actionPrompt?: {
    id: string;
    en: string;
    targetSceneId: string;
    actionType: 'dive' | 'surface' | 'next';
  };
}

export type TourMode = 'free_roam' | 'explore' | 'guided' | 'stereo_vr';

export type MovementStyle = 'smooth' | 'teleport';

export type PlayerLocomotionState = 'walking' | 'swimming_surface' | 'diving' | 'boating';

export interface FreeRoamLocation {
  id: string;
  name: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
  position: [number, number, number]; // [x, y, z]
  state: PlayerLocomotionState;
  icon: string;
}

export interface InspectableEntity {
  id: string;
  name: {
    id: string;
    en: string;
  };
  scientificName?: string;
  category: HotspotCategory;
  iucnStatus?: string;
  description: {
    id: string;
    en: string;
  };
  funFact: {
    id: string;
    en: string;
  };
  conservationNote: {
    id: string;
    en: string;
  };
  position: [number, number, number];
}

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  locationName: string;
  timestamp: string;
  depth: number;
}

export type MissionCategory = 'exploration' | 'wildlife' | 'conservation' | 'culture';

export interface TourismMission {
  id: string;
  category: MissionCategory;
  title: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
  objectiveHint: {
    id: string;
    en: string;
  };
  targetLocation: {
    name: {
      id: string;
      en: string;
    };
    coords?: [number, number, number];
  };
  xpReward: number;
  badgeName: {
    id: string;
    en: string;
  };
  badgeIcon: string;
  targetCount: number;
  triggerType: 'dive_depth' | 'summit_climb' | 'photo_wildlife' | 'inspect_entity' | 'visit_location' | 'sign_pledge' | 'photo_count';
  triggerTarget?: string;
  stampColor?: string;
}

export interface UserMissionState {
  missionId: string;
  currentCount: number;
  isCompleted: boolean;
  completedAt?: string;
  syncedToCloud?: boolean;
}

