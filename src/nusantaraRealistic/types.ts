import { geoToWorld } from './indonesiaGeo';

export type IslandZoneId =
  | 'bali'
  | 'sumatera_utara'
  | 'jawa_tengah'
  | 'jawa_timur'
  | 'ntt'
  | 'kalimantan'
  | 'sulawesi_selatan'
  | 'maluku'
  | 'papua';

export type RealisticBiomeId = IslandZoneId | 'laut_nusantara';

export type TimeOfDayMode = 'auto' | 'pagi' | 'siang' | 'sore' | 'malam';

export type WebXRSessionMode = 'none' | 'vr' | 'ar';

export interface FruitBasketCounts {
  salak: number;
  manggis: number;
  rambutan: number;
  mangga: number;
  pisang: number;
  durian: number;
  nangka: number;
}

export interface RealisticRelicState {
  id: string;
  biome: IslandZoneId;
  name: string;
  locationLabel: string;
  position: [number, number, number];
  collected: boolean;
  color: string;
}

export interface RealisticPlayerStats {
  health: number;
  stamina: number;
  oxygen: number;
  isInWater: boolean;
  isUnderwater: boolean;
  isSailingBoat: boolean;
  isRidingHorse: boolean;
  isFlyingPlane: boolean;
  horseViewMode: 'first_person' | 'third_person';
  currentBiome: RealisticBiomeId;
  activeZone: IslandZoneId;
  timeOfDayMode: TimeOfDayMode;
  timeOfDayLabel: string;
  basketTotal: number;
  speedKmh: number;
  altitudeMeters: number;
  kerisUnlocked: boolean;
  xrMode: WebXRSessionMode;
  vrSupported: boolean;
  arSupported: boolean;
}

export interface MiniMapState {
  playerX: number;
  playerZ: number;
  yawRadians: number;
  horseX: number;
  horseZ: number;
  boatX: number;
  boatZ: number;
  planeX: number;
  planeZ: number;
  isRidingHorse: boolean;
  isSailingBoat: boolean;
  isFlyingPlane: boolean;
  activeDestinationId: IslandZoneId | null;
  activeZone: IslandZoneId;
  relics: RealisticRelicState[];
}

export interface NearbyInteractable {
  kind:
    | 'fruit'
    | 'relic'
    | 'water'
    | 'boat'
    | 'plane'
    | 'horse'
    | 'signpost'
    | 'wildlife'
    | 'villager'
    | 'candi_portal';
  label: string;
  hintKey: string;
  id?: string;
}

export interface VillageShopItem {
  id: string;
  name: string;
  description: string;
  pricePoints: number;
  healAmount: number;
  staminaAmount: number;
  rewardFruit?: keyof FruitBasketCounts;
}

export interface VillageDialogueState {
  npcId: string;
  name: string;
  role: string;
  villageName: string;
  greeting: string;
  lore: string;
  missionTip: string;
  rewardGranted: boolean;
  isVendor?: boolean;
  shopName?: string;
  shopItems?: VillageShopItem[];
}

export interface DestinationDistanceInfo {
  id: IslandZoneId;
  name: string;
  distanceMeters: number;
  bearingLabel: string;
}

export interface NusantaraDestinationDef {
  id: IslandZoneId;
  name: string;
  shortName: string;
  regionLabel: string;
  subtitle: string;
  weatherLabel: string;
  geographyInfo: string;
  cultureInfo: string;
  missionId: string;
  missionTitle: string;
  missionHint: string;
  /** Real WGS84 [longitude, latitude] used to compute world coords */
  lon: number;
  lat: number;
  /** Primary world anchor [x, z] converted from Natural Earth GeoJSON projection */
  position: [number, number];
  /** Local trailhead spawn [x, z] within the location patch */
  trailheadPosition: [number, number];
  /** Coastal harbor anchor for Kapal Pinisi [x, z] */
  harborBoatPosition: [number, number];
  /** Local airstrip / waterplane dock anchor for Pesawat Perintis [x, z] */
  airstripPosition: [number, number];
  /** Half-width of loaded local 3D patch (240m x 240m) */
  zoneRadius: number;
  accentColor: string;
}

function makeDestination(
  spec: Omit<
    NusantaraDestinationDef,
    'position' | 'trailheadPosition' | 'harborBoatPosition' | 'airstripPosition'
  > & {
    trailheadOffset: [number, number];
    harborOffset: [number, number];
    airstripOffset: [number, number];
  }
): NusantaraDestinationDef {
  const [wx, wz] = geoToWorld(spec.lon, spec.lat);
  return {
    id: spec.id,
    name: spec.name,
    shortName: spec.shortName,
    regionLabel: spec.regionLabel,
    subtitle: spec.subtitle,
    weatherLabel: spec.weatherLabel,
    geographyInfo: spec.geographyInfo,
    cultureInfo: spec.cultureInfo,
    missionId: spec.missionId,
    missionTitle: spec.missionTitle,
    missionHint: spec.missionHint,
    lon: spec.lon,
    lat: spec.lat,
    position: [wx, wz],
    trailheadPosition: [wx + spec.trailheadOffset[0], wz + spec.trailheadOffset[1]],
    harborBoatPosition: [wx + spec.harborOffset[0], wz + spec.harborOffset[1]],
    airstripPosition: [wx + spec.airstripOffset[0], wz + spec.airstripOffset[1]],
    zoneRadius: spec.zoneRadius,
    accentColor: spec.accentColor
  };
}

export const NUSANTARA_DESTINATIONS: NusantaraDestinationDef[] = [
  makeDestination({
    id: 'bali',
    name: 'Bali · Jatiluwih, Agung & Lempuyang',
    shortName: 'Bali',
    regionLabel: 'Kepulauan Sunda Kecil',
    subtitle: 'Sawah Terasering Jatiluwih · Gunung Agung · Candi Bentar Lempuyang',
    weatherLabel: 'Tropis Cerah & Angin Gunung',
    geographyInfo:
      'Terletak di timur Pulau Jawa (8,3° LS), Bali memiliki gunung api aktif Gunung Agung (3.142 m) dan lembah subur tempat irigasi Subak mengalirkan air ke terasering Jatiluwih.',
    cultureInfo:
      'Gerbang Candi Bentar di Pura Lempuyang melambangkan gerbang suci keseimbangan alam dan harmoni spiritual masyarakat Bali.',
    missionId: 'misi_bali',
    missionTitle: 'Harmoni Jatiluwih & Lempuyang',
    missionHint: 'Kunjungi Candi Bentar Lempuyang & kumpulkan Cahaya Subak di Jatiluwih [E]',
    lon: 115.24,
    lat: -8.38,
    trailheadOffset: [0, 18],
    harborOffset: [0, 82],
    airstripOffset: [34, 48],
    zoneRadius: 120,
    accentColor: '#fbbf24'
  }),
  makeDestination({
    id: 'sumatera_utara',
    name: 'Sumatera Utara · Danau Toba & Samosir',
    shortName: 'Sumut · Toba',
    regionLabel: 'Sumatera Bagian Utara',
    subtitle: 'Danau Toba · Pulau Samosir · Perbukitan · Rumah Bolon',
    weatherLabel: 'Sejuk Perbukitan & Kabut Danau',
    geographyInfo:
      'Danau Toba (2,6° LU) adalah danau vulkanik kaldera terbesar di dunia di rangkaian Bukit Barisan, dengan Pulau Samosir menjulang tepat di tengah perairannya.',
    cultureInfo:
      'Rumah Bolon merupakan rumah adat suku Batak Toba bertiang kayu kokoh dan atap melengkung dengan ukiran gorga bermakna tolak bala.',
    missionId: 'misi_sumatera_utara',
    missionTitle: 'Kaldera Toba & Rumah Bolon',
    missionHint: 'Menyeberang ke Pulau Samosir dan raih Pusaka Sinar Toba [E]',
    lon: 98.82,
    lat: 2.62,
    trailheadOffset: [46, 26],
    harborOffset: [78, 36],
    airstripOffset: [58, -18],
    zoneRadius: 120,
    accentColor: '#10b981'
  }),
  makeDestination({
    id: 'jawa_tengah',
    name: 'Jawa Tengah · Borobudur & Merapi',
    shortName: 'Jateng · Borobudur',
    regionLabel: 'Jawa Bagian Tengah',
    subtitle: 'Candi Borobudur · Gunung Merapi · Sawah Kedu',
    weatherLabel: 'Lembah Lembap & Awan Vulkanik',
    geographyInfo:
      'Dataran Kedu dikelilingi pegunungan subur serta Gunung Merapi yang sangat aktif, memasok abu mineral bagi hamparan sawah hijau Jawa Tengah.',
    cultureInfo:
      'Candi Borobudur dibangun dari jutaan balok batu andesit bertingkat dengan ratusan stupa lonceng berlubang sebagai monumen warisan dunia.',
    missionId: 'misi_jawa_tengah',
    missionTitle: 'Stupa Borobudur & Merapi',
    missionHint: 'Daki pelataran Candi Borobudur dengan latar Gunung Merapi [E]',
    lon: 110.22,
    lat: -7.6,
    trailheadOffset: [0, 34],
    harborOffset: [0, 84],
    airstripOffset: [42, 46],
    zoneRadius: 120,
    accentColor: '#a855f7'
  }),
  makeDestination({
    id: 'jawa_timur',
    name: 'Jawa Timur · Gunung Bromo & Lautan Pasir',
    shortName: 'Jatim · Bromo',
    regionLabel: 'Jawa Bagian Timur',
    subtitle: 'Kaldera Bromo · Lautan Pasir · Kabut Pagi',
    weatherLabel: 'Dingin Pegunungan & Kabut Pagi',
    geographyInfo:
      'Kompleks Pegunungan Tengger membentuk kaldera luas berisi Lautan Pasir vulkanik dengan kerucut Gunung Bromo yang mengepulkan uap belerang.',
    cultureInfo:
      'Masyarakat Tengger melestarikan tradisi Yadnya Kasada dan memanfaatkan kuda sandel sebagai sahabat perjalanan melintasi Lautan Pasir.',
    missionId: 'misi_jawa_timur',
    missionTitle: 'Fajar Kaldera Bromo',
    missionHint: 'Melintasi Lautan Pasir dengan Kuda [E]/[H] menuju kawah Bromo [E]',
    lon: 112.95,
    lat: -7.94,
    trailheadOffset: [42, 22],
    harborOffset: [58, -76],
    airstripOffset: [48, 52],
    zoneRadius: 120,
    accentColor: '#fb923c'
  }),
  makeDestination({
    id: 'ntt',
    name: 'Nusa Tenggara Timur · Pulau Padar & Komodo',
    shortName: 'NTT · Komodo',
    regionLabel: 'Nusa Tenggara',
    subtitle: 'Pulau Padar · Savana Kering · Komodo',
    weatherLabel: 'Kering Savana & Angin Tenggara',
    geographyInfo:
      'Kepulauan Komodo dan Pulau Padar di NTT memiliki perbukitan terjal dengan tiga teluk berpasir warna berbeda serta padang savana tropis kering.',
    cultureInfo:
      'Wilayah ini merupakan habitat asli Varanus komodoensis (Kadal Komodo) yang hidup berdampingan bersama tradisi pelaut masyarakat pesisir Flores.',
    missionId: 'misi_ntt',
    missionTitle: 'Penjaga Savana Komodo',
    missionHint: 'Jelajahi bukit Pulau Padar dan amati satwa Komodo [E]',
    lon: 119.5,
    lat: -8.58,
    trailheadOffset: [-24, 34],
    harborOffset: [-68, 72],
    airstripOffset: [34, 48],
    zoneRadius: 120,
    accentColor: '#eab308'
  }),
  makeDestination({
    id: 'kalimantan',
    name: 'Kalimantan · Sungai Kapuas & Orangutan',
    shortName: 'Kalimantan',
    regionLabel: 'Borneo Khatulistiwa',
    subtitle: 'Sungai Kapuas · Hutan Hujan · Orangutan · Rumah Panjang',
    weatherLabel: 'Lembap Hutan Hujan Khatulistiwa',
    geographyInfo:
      'Sungai Kapuas membentang sebagai sungai terpanjang di Indonesia (1.143 km) membelah hutan hujan tropis dataran rendah di garis khatulistiwa.',
    cultureInfo:
      'Rumah Panjang (Betang) suku Dayak menaungi banyak keluarga sekaligus di tepi sungai, menjadi pusat musyawarah serta pelestarian rimba dan orangutan.',
    missionId: 'misi_kalimantan',
    missionTitle: 'Rimba Kapuas & Rumah Panjang',
    missionHint: 'Seberangi jembatan Sungai Kapuas menuju Rumah Panjang [E]',
    lon: 111.45,
    lat: 0.35,
    trailheadOffset: [38, 34],
    harborOffset: [0, 82],
    airstripOffset: [48, -22],
    zoneRadius: 120,
    accentColor: '#84cc16'
  }),
  makeDestination({
    id: 'sulawesi_selatan',
    name: 'Sulawesi Selatan · Tana Toraja & Tongkonan',
    shortName: 'Sulsel · Toraja',
    regionLabel: 'Sulawesi Pegunungan',
    subtitle: 'Tana Toraja · Rumah Tongkonan · Perbukitan',
    weatherLabel: 'Sejuk Lembah & Kabut Pegunungan',
    geographyInfo:
      'Dataran tinggi Tana Toraja berada di pedalaman Sulawesi Selatan dengan lembah hijau berbukit kapur dan kabut pagi yang menyelimuti sawah pegunungan.',
    cultureInfo:
      'Rumah Tongkonan beratap melengkung menyerupai perahu leluhur dengan ukiran pa’ssura dan tanduk kerbau sebagai simbol kehormatan keluarga.',
    missionId: 'misi_sulawesi_selatan',
    missionTitle: 'Lembah Tongkonan Toraja',
    missionHint: 'Telusuri perkampungan Tongkonan di perbukitan Toraja [E]',
    lon: 119.86,
    lat: -3.05,
    trailheadOffset: [0, 36],
    harborOffset: [-74, 62],
    airstripOffset: [42, 42],
    zoneRadius: 120,
    accentColor: '#f43f5e'
  }),
  makeDestination({
    id: 'maluku',
    name: 'Maluku · Banda Neira & Gunung Api',
    shortName: 'Maluku · Banda',
    regionLabel: 'Kepulauan Rempah Timur',
    subtitle: 'Banda Neira · Gunung Api Tepi Laut · Kebun Pala',
    weatherLabel: 'Angin Laut & Hawa Rempah Tropis',
    geographyInfo:
      'Kepulauan Banda terdiri atas pulau vulkanik Banda Neira dan kerucut Gunung Api Banda yang menjulang langsung dari laut dalam Laut Banda.',
    cultureInfo:
      'Selama berabad-abad Banda Neira menjadi pusat perdagangan rempah dunia karena kebun pala (Myristica fragrans) endemiknya yang harum.',
    missionId: 'misi_maluku',
    missionTitle: 'Pala & Gunung Api Banda',
    missionHint: 'Jelajahi kebun pala Banda Neira di kaki Gunung Api tepi laut [E]',
    lon: 129.92,
    lat: -4.53,
    trailheadOffset: [-26, 26],
    harborOffset: [-68, 56],
    airstripOffset: [-48, -28],
    zoneRadius: 120,
    accentColor: '#ec4899'
  }),
  makeDestination({
    id: 'papua',
    name: 'Papua · Raja Ampat, Baliem & Puncak Jaya',
    shortName: 'Papua',
    regionLabel: 'Indonesia Timur (Merauke)',
    subtitle: 'Karst Raja Ampat · Lembah Baliem (Honai) · Puncak Jaya',
    weatherLabel: 'Laguna Cerah hingga Salju Pegunungan',
    geographyInfo:
      'Papua memadukan keanekaragaman ekstrem: gugusan pulau karst batu kapur Raja Ampat di barat, Lembah Baliem yang hijau, dan salju abadi Puncak Jaya (4.884 m).',
    cultureInfo:
      'Honai beratap jerami bundar menjaga kehangatan masyarakat Lembah Baliem, sementara burung Cenderawasih menjadi simbol keindahan tanah Papua.',
    missionId: 'misi_papua',
    missionTitle: 'Raja Ampat hingga Puncak Jaya',
    missionHint: 'Kunjungi Honai Lembah Baliem, karst Raja Ampat & Puncak Jaya [E]',
    lon: 134.8,
    lat: -2.45,
    trailheadOffset: [-12, 22],
    harborOffset: [-82, 48],
    airstripOffset: [18, 58],
    zoneRadius: 120,
    accentColor: '#22d3ee'
  })
];

export function getDestinationById(id: IslandZoneId): NusantaraDestinationDef {
  return NUSANTARA_DESTINATIONS.find((d) => d.id === id) || NUSANTARA_DESTINATIONS[0];
}

export interface NusantaraMissionDef {
  id: string;
  zone: IslandZoneId;
  title: string;
  description: string;
  rewardScore: number;
}

export const NUSANTARA_MISSIONS: NusantaraMissionDef[] = NUSANTARA_DESTINATIONS.map((dest) => ({
  id: dest.missionId,
  zone: dest.id,
  title: dest.missionTitle,
  description: dest.missionHint,
  rewardScore: dest.id === 'papua' ? 400 : 250
}));

export function areAllLocationMissionsComplete(completedMissions: string[]): boolean {
  return NUSANTARA_MISSIONS.every((m) => completedMissions.includes(m.id));
}
