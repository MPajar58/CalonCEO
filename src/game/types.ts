export type Gender = 'male' | 'female';
export type HairStyle =
  | 'short'
  | 'parted'
  | 'wolfcut'
  | 'pompadour'
  | 'curly'
  | 'long'
  | 'bob'
  | 'ponytail'
  | 'hijab'
  | 'peci';
export type OutfitStyle =
  | 'casual'
  | 'batik'
  | 'campus'
  | 'hoodie'
  | 'jacket'
  | 'flannel'
  | 'blazer'
  | 'suit';
export type PantsStyle = 'slim' | 'cargo' | 'shorts' | 'skirt';
export type ShoeStyle = 'sneakers' | 'loafers' | 'boots' | 'sandals';
export type AccessoryStyle = 'none' | 'glasses' | 'sunglasses' | 'cap' | 'tote' | 'watch';
export type WeatherType = 'sunny' | 'rain';
export type EducationLevel = 'SMA/SMK' | 'D3' | 'S1' | 'S2';
export type LifePath = 'undecided' | 'kuliah' | 'kerja';
export type ZoneMode = 'outdoor' | 'house';
export type SceneId = 'desa' | 'jalan_niaga' | 'kota' | 'kampus_taman' | 'house';
export type AttendanceStatus = 'pending' | 'present' | 'absent' | 'holiday';
export type ShiftPreset = 'pagi' | 'siang' | 'weekend';

export type InteractionType =
  | 'house_enter'
  | 'house_exit'
  | 'house_bed'
  | 'house_eat'
  | 'house_drink'
  | 'house_shower'
  | 'house_wardrobe'
  | 'house_upgrade'
  | 'house_tv'
  | 'campus'
  | 'office'
  | 'warteg'
  | 'cafe'
  | 'minimarket'
  | 'dealer'
  | 'boutique'
  | 'business_hub'
  | 'park_partner'
  | 'mosque';

export interface CharacterAppearance {
  gender: Gender;
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  shirtColor: string;
  pantsStyle?: PantsStyle;
  pantsColor: string;
  shoeStyle?: ShoeStyle;
  shoeColor: string;
  accessory?: AccessoryStyle;
}

export interface NeedsStats {
  energy: number;
  hunger: number;
  thirst: number;
  hygiene: number;
  mood: number;
}

export interface FamilyState {
  partnerId: string | null;
  partnerName: string | null;
  affection: number;
  isMarried: boolean;
  childrenCount: number;
  familyMood: number;
}

export interface PartnerDef {
  id: string;
  name: string;
  gender: Gender;
  role: string;
  bio: string;
  locationLabel: string;
  favoriteGift: string;
  giftCost: number;
  appearance: CharacterAppearance;
  position: { x: number; z: number };
}

export type JobMiniGameType = 'barista' | 'kurir' | 'admin' | 'executive';

export interface JobSchedule {
  workDays: number[]; // 0=Senin .. 6=Minggu
  startHour: number;  // e.g. 8
  endHour: number;    // e.g. 17
  label: string;
  allowShiftChoice: boolean;
  isOffice: boolean;
}

export interface JobDef {
  id: string;
  title: string;
  company: string;
  educationReq: EducationLevel;
  minShiftsCompleted: number;
  payPerShift: number;
  energyCost: number;
  hungerCost: number;
  thirstCost: number;
  hygieneCost: number;
  description: string;
  miniGame: JobMiniGameType;
  schedule: JobSchedule;
}

export interface BusinessDef {
  id: string;
  name: string;
  category: string;
  price: number;
  dailyIncome: number;
  description: string;
  color: string;
}

export type AssetCategory = 'elektronik' | 'kendaraan' | 'barang';

export interface AssetItemDef {
  id: string;
  name: string;
  category: AssetCategory;
  price: number;
  description: string;
  moodBonus: number;
  speedBonus?: number;
  placement?: 'living' | 'bedroom' | 'garage' | 'wear';
  color: string;
}

export interface HouseTierDef {
  level: number;
  name: string;
  subtitle: string;
  upgradeCost: number;
  value: number;
  wallColor: string;
  accentColor: string;
  roofColor: string;
  floorColor: string;
  restBonus: number;
  moodBonus: number;
  features: string[];
}

export interface PlayerSaveData {
  uid: string;
  playerName: string;
  appearance: CharacterAppearance;
  cash: number;
  day: number;
  timeOfDay: number;
  weather: WeatherType;
  lifePath: LifePath;
  education: EducationLevel;
  studyProgress: number;
  currentJobId: string;
  shiftPreset: ShiftPreset;
  attendanceStatus: AttendanceStatus;
  remindedDay: number;
  shiftsCompleted: number;
  houseLevel: number;
  needs: NeedsStats;
  ownedAssets: string[];
  equippedVehicleId: string | null;
  ownedBusinesses: string[];
  family: FamilyState;
  claimedMissions: string[];
  totalEarned: number;
  posX: number;
  posZ: number;
  inHouse: boolean;
  sceneId?: SceneId;
  updatedAt?: unknown;
  createdAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  playerName: string;
  jobTitle: string;
  houseLevel: number;
  businessCount: number;
  netWorth: number;
  cash: number;
  hasSpouse: boolean;
  gender: Gender;
  skinColor: string;
  shirtColor: string;
  updatedAt?: unknown;
}

export interface PresencePlayer {
  uid: string;
  playerName: string;
  jobTitle: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  inHouse: boolean;
  houseLevel: number;
  vehicleId: string;
  gender: Gender;
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  shirtColor: string;
  pantsColor: string;
  greeting: string;
  greetingAt: number;
  sceneId?: SceneId;
  updatedAt?: unknown;
}

export interface InteractionSpot {
  id: string;
  type: InteractionType;
  label: string;
  hint: string;
  zone: ZoneMode;
  x: number;
  z: number;
  radius: number;
  partnerId?: string;
}

export interface StoryMission {
  id: string;
  chapter: number;
  title: string;
  description: string;
  rewardCash: number;
  isComplete: (save: PlayerSaveData, netWorth: number) => boolean;
}

export type ActiveModal =
  | null
  | 'game_menu'
  | 'choice_path'
  | 'campus'
  | 'office'
  | 'work_minigame'
  | 'house_upgrade'
  | 'shop'
  | 'business'
  | 'wardrobe'
  | 'partner'
  | 'food_store'
  | 'inventory'
  | 'missions'
  | 'map'
  | 'leaderboard'
  | 'multiplayer'
  | 'settings';
