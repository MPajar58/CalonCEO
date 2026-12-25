import { InteractionType, SceneId } from './types';

export interface SceneHotspot {
  id: string;
  type: InteractionType;
  label: string;
  hint: string;
  xNorm: number; // 0..1 across the 16:9 canvas width
  radiusNorm: number;
  labelYNorm: number; // height for floating comic sign bubble
  partnerId?: string;
}

export interface AmbientNpcDef {
  id: string;
  gender: 'male' | 'female';
  skinColor: string;
  hairStyle: 'short' | 'parted' | 'curly' | 'long' | 'bob' | 'hijab' | 'peci' | 'ponytail';
  hairColor: string;
  outfitStyle: 'casual' | 'batik' | 'campus' | 'hoodie' | 'flannel';
  shirtColor: string;
  pantsColor: string;
  startNorm: number;
  minNorm: number;
  maxNorm: number;
  speed: number;
}

export interface Scene2DConfig {
  id: SceneId;
  label: string;
  shortLabel: string;
  subtitle: string;
  bgImage: string;
  walkYNorm: number; // feet baseline in 0..1 of 16:9 world
  spriteScale: number; // base scale for character sprites
  minXNorm: number;
  maxXNorm: number;
  defaultSpawnX: number;
  isInterior: boolean;
  hotspots: SceneHotspot[];
  ambientNpcs: AmbientNpcDef[];
  /** Edge portal arrows for seamless side-to-side comic street navigation */
  leftPortal?: { targetScene: SceneId; label: string; spawnX: number };
  rightPortal?: { targetScene: SceneId; label: string; spawnX: number };
}

export const OUTDOOR_SCENES: SceneId[] = ['desa', 'jalan_niaga', 'kota', 'kampus_taman'];

export const SCENES_2D: Record<SceneId, Scene2DConfig> = {
  desa: {
    id: 'desa',
    label: 'Desa Sukamaju',
    shortLabel: 'Desa',
    subtitle: 'Rumahmu, Masjid Al-Ikhlas & Pos Ronda',
    bgImage: '/src/assets/images/bg_desa_sukamaju_1798182557784.jpg',
    walkYNorm: 0.855,
    spriteScale: 1.0,
    minXNorm: 0.06,
    maxXNorm: 0.94,
    defaultSpawnX: 0.48,
    isInterior: false,
    rightPortal: { targetScene: 'jalan_niaga', label: 'Jalan Niaga', spawnX: 0.08 },
    hotspots: [
      {
        id: 'desa_mosque',
        type: 'mosque',
        label: 'Masjid Al-Ikhlas',
        hint: 'Tenangkan pikiran & pulihkan Mood',
        xNorm: 0.145,
        radiusNorm: 0.09,
        labelYNorm: 0.34,
      },
      {
        id: 'desa_house',
        type: 'house_enter',
        label: 'Masuk Rumah',
        hint: 'Istirahat, makan, mandi, lemari & renovasi',
        xNorm: 0.485,
        radiusNorm: 0.11,
        labelYNorm: 0.36,
      },
      {
        id: 'desa_ronda',
        type: 'house_tv',
        label: 'Pos Ronda Desa',
        hint: 'Ngopi & santai bareng warga',
        xNorm: 0.855,
        radiusNorm: 0.085,
        labelYNorm: 0.42,
      },
    ],
    ambientNpcs: [
      {
        id: 'villager_1',
        gender: 'male',
        skinColor: '#c28860',
        hairStyle: 'peci',
        hairColor: '#1d1b1b',
        outfitStyle: 'batik',
        shirtColor: '#2c6b4f',
        pantsColor: '#2e3136',
        startNorm: 0.25,
        minNorm: 0.18,
        maxNorm: 0.42,
        speed: 0.025,
      },
      {
        id: 'villager_2',
        gender: 'female',
        skinColor: '#e4b58e',
        hairStyle: 'hijab',
        hairColor: '#1d1b1b',
        outfitStyle: 'casual',
        shirtColor: '#d96b6b',
        pantsColor: '#4c5743',
        startNorm: 0.72,
        minNorm: 0.58,
        maxNorm: 0.83,
        speed: 0.028,
      },
    ],
  },

  jalan_niaga: {
    id: 'jalan_niaga',
    label: 'Jalan Niaga',
    shortLabel: 'Niaga',
    subtitle: 'Warteg Barokah, Butik & Batik, Kopi Nusantara',
    bgImage: '/src/assets/images/bg_jalan_niaga_1798182557036.jpg',
    walkYNorm: 0.895,
    spriteScale: 1.04,
    minXNorm: 0.05,
    maxXNorm: 0.95,
    defaultSpawnX: 0.22,
    isInterior: false,
    leftPortal: { targetScene: 'desa', label: 'Desa Sukamaju', spawnX: 0.91 },
    rightPortal: { targetScene: 'kota', label: 'Pusat Kota', spawnX: 0.08 },
    hotspots: [
      {
        id: 'niaga_warteg',
        type: 'warteg',
        label: 'Warteg Barokah',
        hint: 'Makan & minum hemat khas Indonesia',
        xNorm: 0.205,
        radiusNorm: 0.11,
        labelYNorm: 0.24,
      },
      {
        id: 'niaga_boutique',
        type: 'boutique',
        label: 'Butik & Batik',
        hint: 'Ganti pakaian, rambut, sepatu & gaya',
        xNorm: 0.505,
        radiusNorm: 0.11,
        labelYNorm: 0.28,
      },
      {
        id: 'niaga_cafe',
        type: 'cafe',
        label: 'Kopi Nusantara',
        hint: 'Ngopi santai & naikkan energi + mood',
        xNorm: 0.825,
        radiusNorm: 0.11,
        labelYNorm: 0.25,
      },
    ],
    ambientNpcs: [
      {
        id: 'cust_1',
        gender: 'female',
        skinColor: '#c28860',
        hairStyle: 'ponytail',
        hairColor: '#2c1e1a',
        outfitStyle: 'casual',
        shirtColor: '#f2b84b',
        pantsColor: '#2b4a70',
        startNorm: 0.34,
        minNorm: 0.14,
        maxNorm: 0.52,
        speed: 0.032,
      },
      {
        id: 'cust_2',
        gender: 'male',
        skinColor: '#e4b58e',
        hairStyle: 'short',
        hairColor: '#1d1b1b',
        outfitStyle: 'hoodie',
        shirtColor: '#3a6ea5',
        pantsColor: '#25292e',
        startNorm: 0.68,
        minNorm: 0.45,
        maxNorm: 0.88,
        speed: 0.03,
      },
    ],
  },

  kota: {
    id: 'kota',
    label: 'Pusat Kota',
    shortLabel: 'Kota',
    subtitle: 'Menara CEO, Ruko Usaha & Dealer',
    bgImage: '/src/assets/images/bg_pusat_kota_1798182556476.jpg',
    walkYNorm: 0.865,
    spriteScale: 0.96,
    minXNorm: 0.05,
    maxXNorm: 0.95,
    defaultSpawnX: 0.22,
    isInterior: false,
    leftPortal: { targetScene: 'jalan_niaga', label: 'Jalan Niaga', spawnX: 0.91 },
    rightPortal: { targetScene: 'kampus_taman', label: 'Kampus & Taman', spawnX: 0.08 },
    hotspots: [
      {
        id: 'kota_office',
        type: 'office',
        label: 'Menara CEO',
        hint: 'Absen kerja, mini-game shift & karir',
        xNorm: 0.21,
        radiusNorm: 0.115,
        labelYNorm: 0.46,
      },
      {
        id: 'kota_ruko',
        type: 'business_hub',
        label: 'Pusat Bisnis & Ruko',
        hint: 'Buka & kelola usaha pasif harian',
        xNorm: 0.505,
        radiusNorm: 0.115,
        labelYNorm: 0.45,
      },
      {
        id: 'kota_dealer',
        type: 'dealer',
        label: 'Dealer & Elektronik',
        hint: 'Beli elektronik, kendaraan & aset',
        xNorm: 0.81,
        radiusNorm: 0.115,
        labelYNorm: 0.36,
      },
    ],
    ambientNpcs: [
      {
        id: 'worker_1',
        gender: 'male',
        skinColor: '#c28860',
        hairStyle: 'parted',
        hairColor: '#1d1b1b',
        outfitStyle: 'batik',
        shirtColor: '#9a6827',
        pantsColor: '#25292e',
        startNorm: 0.32,
        minNorm: 0.12,
        maxNorm: 0.62,
        speed: 0.036,
      },
      {
        id: 'worker_2',
        gender: 'female',
        skinColor: '#f2ceb4',
        hairStyle: 'bob',
        hairColor: '#3d281f',
        outfitStyle: 'campus',
        shirtColor: '#146b5c',
        pantsColor: '#25292e',
        startNorm: 0.72,
        minNorm: 0.48,
        maxNorm: 0.9,
        speed: 0.031,
      },
    ],
  },

  kampus_taman: {
    id: 'kampus_taman',
    label: 'Kampus & Taman',
    shortLabel: 'Kampus',
    subtitle: 'Universitas Nusantara & Taman Kota Pasangan',
    bgImage: '/src/assets/images/bg_kampus_taman_1798182558572.jpg',
    walkYNorm: 0.915,
    spriteScale: 0.98,
    minXNorm: 0.05,
    maxXNorm: 0.95,
    defaultSpawnX: 0.28,
    isInterior: false,
    leftPortal: { targetScene: 'kota', label: 'Pusat Kota', spawnX: 0.91 },
    hotspots: [
      {
        id: 'kt_campus',
        type: 'campus',
        label: 'Universitas Nusantara',
        hint: 'Daftar kuliah & raih gelar D3 / S1 / S2',
        xNorm: 0.25,
        radiusNorm: 0.11,
        labelYNorm: 0.41,
      },
      {
        id: 'partner_rina',
        type: 'park_partner',
        label: 'Rina Lestari',
        hint: 'Mahasiswi Desain · Ajak ngobrol',
        xNorm: 0.56,
        radiusNorm: 0.075,
        labelYNorm: 0.62,
        partnerId: 'rina',
      },
      {
        id: 'partner_dina',
        type: 'park_partner',
        label: 'Dina Maharani',
        hint: 'Barista & Pengusaha · Ajak ngobrol',
        xNorm: 0.68,
        radiusNorm: 0.075,
        labelYNorm: 0.62,
        partnerId: 'dina',
      },
      {
        id: 'partner_budi',
        type: 'park_partner',
        label: 'Budi Pratama',
        hint: 'Penggiat Startup · Ajak ngobrol',
        xNorm: 0.80,
        radiusNorm: 0.075,
        labelYNorm: 0.62,
        partnerId: 'budi',
      },
      {
        id: 'partner_raka',
        type: 'park_partner',
        label: 'Raka Saputra',
        hint: 'Dosen Ekonomi · Ajak ngobrol',
        xNorm: 0.91,
        radiusNorm: 0.075,
        labelYNorm: 0.62,
        partnerId: 'raka',
      },
    ],
    ambientNpcs: [
      {
        id: 'student_1',
        gender: 'male',
        skinColor: '#c28860',
        hairStyle: 'curly',
        hairColor: '#1d1b1b',
        outfitStyle: 'flannel',
        shirtColor: '#b63932',
        pantsColor: '#2b4a70',
        startNorm: 0.15,
        minNorm: 0.08,
        maxNorm: 0.44,
        speed: 0.029,
      },
    ],
  },

  house: {
    id: 'house',
    label: 'Dalam Rumah',
    shortLabel: 'Rumah',
    subtitle: 'Ruang Tamu · Kamar & Dapur · Kamar Mandi',
    bgImage: '/src/assets/images/bg_rumah_interior_1798182558685.jpg',
    walkYNorm: 0.925,
    spriteScale: 1.18,
    minXNorm: 0.06,
    maxXNorm: 0.94,
    defaultSpawnX: 0.14,
    isInterior: true,
    hotspots: [
      {
        id: 'in_exit',
        type: 'house_exit',
        label: 'Keluar',
        hint: 'Kembali ke Desa Sukamaju',
        xNorm: 0.085,
        radiusNorm: 0.065,
        labelYNorm: 0.34,
      },
      {
        id: 'in_upgrade',
        type: 'house_upgrade',
        label: 'Renovasi',
        hint: 'Upgrade rumah hingga Villa Mewah',
        xNorm: 0.18,
        radiusNorm: 0.06,
        labelYNorm: 0.45,
      },
      {
        id: 'in_tv',
        type: 'house_tv',
        label: 'Santai Sofa',
        hint: 'Pulihkan Mood di ruang tamu',
        xNorm: 0.295,
        radiusNorm: 0.075,
        labelYNorm: 0.56,
      },
      {
        id: 'in_bed',
        type: 'house_bed',
        label: 'Tidur',
        hint: 'Pulihkan Energi penuh',
        xNorm: 0.465,
        radiusNorm: 0.075,
        labelYNorm: 0.55,
      },
      {
        id: 'in_wardrobe',
        type: 'house_wardrobe',
        label: 'Lemari',
        hint: 'Ganti pakaian, rambut & gaya',
        xNorm: 0.555,
        radiusNorm: 0.055,
        labelYNorm: 0.39,
      },
      {
        id: 'in_eat',
        type: 'house_eat',
        label: 'Makan & Minum',
        hint: 'Masak & minum hemat di dapur',
        xNorm: 0.645,
        radiusNorm: 0.07,
        labelYNorm: 0.52,
      },
      {
        id: 'in_shower',
        type: 'house_shower',
        label: 'Mandi',
        hint: 'Bersihkan badan & segarkan Mood',
        xNorm: 0.855,
        radiusNorm: 0.09,
        labelYNorm: 0.42,
      },
    ],
    ambientNpcs: [],
  },
};

export function resolveSceneId(inHouse: boolean, sceneId?: SceneId, posX?: number): SceneId {
  if (inHouse) return 'house';
  if (sceneId && SCENES_2D[sceneId] && sceneId !== 'house') return sceneId;
  if (posX !== undefined && posX >= 0 && posX <= 1) return 'desa';
  return 'desa';
}

export function mapTeleportIdToScene(locId: string): { scene: SceneId; xNorm: number } {
  switch (locId) {
    case 'home':
      return { scene: 'desa', xNorm: 0.485 };
    case 'warteg':
      return { scene: 'jalan_niaga', xNorm: 0.205 };
    case 'boutique':
      return { scene: 'jalan_niaga', xNorm: 0.505 };
    case 'cafe':
      return { scene: 'jalan_niaga', xNorm: 0.825 };
    case 'office':
      return { scene: 'kota', xNorm: 0.21 };
    case 'business':
      return { scene: 'kota', xNorm: 0.505 };
    case 'dealer':
      return { scene: 'kota', xNorm: 0.81 };
    case 'campus':
      return { scene: 'kampus_taman', xNorm: 0.25 };
    case 'park':
      return { scene: 'kampus_taman', xNorm: 0.68 };
    default:
      return { scene: 'desa', xNorm: 0.485 };
  }
}
