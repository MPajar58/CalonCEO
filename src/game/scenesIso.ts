import { InteractionType, SceneId } from './types';

export interface Point2D {
  x: number; // normalized 0..1 across 16:9 image width
  y: number; // normalized 0..1 across 16:9 image height
}

export interface HotspotAction {
  id: string;
  label: string;
  type: InteractionType;
  sub?: string;
}

export interface IsoHotspot {
  id: string;
  type: InteractionType;
  label: string;
  hint: string;
  x: number; // feet / interaction anchor X (0..1)
  y: number; // feet / interaction anchor Y (0..1)
  labelX: number; // anchored nameplate center X (0..1) — sticks to building/item!
  labelY: number; // anchored nameplate center Y (0..1)
  radius: number; // normalized distance in 16:9 space
  partnerId?: string;
  /** Optional multiple actions shown inside the modern popup when clicked */
  actions?: HotspotAction[];
}

export interface IsoTrafficLane {
  start: Point2D;
  end: Point2D;
  speed: number;
  kind: 'angkot' | 'motor' | 'car';
  color: string;
  accentColor?: string;
  phaseOffset: number;
}

export interface IsoAmbientNpc {
  id: string;
  gender: 'male' | 'female';
  skinColor: string;
  hairStyle: 'short' | 'parted' | 'curly' | 'long' | 'bob' | 'hijab' | 'peci' | 'ponytail';
  hairColor: string;
  outfitStyle: 'casual' | 'batik' | 'campus' | 'hoodie' | 'flannel';
  shirtColor: string;
  pantsColor: string;
  tStart: number;
  tMin: number;
  tMax: number;
  speed: number;
  laneOffset: number;
}

export interface IsoSceneConfig {
  id: SceneId;
  label: string;
  shortLabel: string;
  subtitle: string;
  bgImage: string;
  isInterior: boolean;
  spriteScale: number;
  walkMode: 'corridor' | 'polygon';
  corridor?: { p0: Point2D; p1: Point2D; halfWidthY: number };
  polygon?: Point2D[];
  defaultSpawn: Point2D;
  hotspots: IsoHotspot[];
  ambientNpcs: IsoAmbientNpc[];
  trafficLanes?: IsoTrafficLane[];
  catSpot?: Point2D;
  fountainSpot?: Point2D;
  sunbeamZone?: { x: number; y: number; w: number; h: number };
  /** Auto-transition targets when walking off either end of the street */
  leftPortal?: { targetScene: SceneId; label: string; spawn: Point2D };
  rightPortal?: { targetScene: SceneId; label: string; spawn: Point2D };
}

export function pointInPolygon(p: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function closestPointOnSegment(p: Point2D, a: Point2D, b: Point2D): Point2D {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return { x: a.x, y: a.y };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

export function clampToScene(p: Point2D, scene: IsoSceneConfig): Point2D {
  if (scene.walkMode === 'corridor' && scene.corridor) {
    const { p0, p1, halfWidthY } = scene.corridor;
    const t = Math.max(0, Math.min(1, (p.x - p0.x) / (p1.x - p0.x || 1)));
    const centerX = p0.x + (p1.x - p0.x) * t;
    const centerY = p0.y + (p1.y - p0.y) * t;
    const clampedY = Math.max(centerY - halfWidthY, Math.min(centerY + halfWidthY, p.y));
    return { x: centerX, y: clampedY };
  }
  if (scene.walkMode === 'polygon' && scene.polygon && scene.polygon.length >= 3) {
    if (pointInPolygon(p, scene.polygon)) return p;
    let best = scene.polygon[0];
    let bestDist = Infinity;
    for (let i = 0; i < scene.polygon.length; i++) {
      const a = scene.polygon[i];
      const b = scene.polygon[(i + 1) % scene.polygon.length];
      const cand = closestPointOnSegment(p, a, b);
      const d = Math.hypot(cand.x - p.x, cand.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = cand;
      }
    }
    return best;
  }
  return { x: Math.max(0.08, Math.min(0.92, p.x)), y: Math.max(0.25, Math.min(0.88, p.y)) };
}

export function corridorProgress(p: Point2D, scene: IsoSceneConfig): number {
  if (!scene.corridor) return 0.5;
  const { p0, p1 } = scene.corridor;
  return (p.x - p0.x) / (p1.x - p0.x || 1);
}

export function corridorPoint(scene: IsoSceneConfig, t: number, yOffset = 0): Point2D {
  if (scene.corridor) {
    const { p0, p1 } = scene.corridor;
    return {
      x: p0.x + (p1.x - p0.x) * t,
      y: p0.y + (p1.y - p0.y) * t + yOffset,
    };
  }
  return { x: 0.2 + t * 0.6, y: 0.55 + yOffset };
}

export const ISO_SCENES: Record<SceneId, IsoSceneConfig> = {
  desa: {
    id: 'desa',
    label: 'Desa Sukamaju',
    shortLabel: 'Desa',
    subtitle: 'Rumah Warga',
    bgImage: '/src/assets/images/iso_desa_sukamaju_1798183561168.jpg',
    isInterior: false,
    spriteScale: 0.72,
    walkMode: 'corridor',
    corridor: {
      p0: { x: 0.08, y: 0.22 },
      p1: { x: 0.90, y: 0.83 },
      halfWidthY: 0.036,
    },
    defaultSpawn: { x: 0.50, y: 0.53 },
    catSpot: { x: 0.78, y: 0.73 },
    leftPortal: { targetScene: 'kampus_taman', label: 'Kampus & Taman', spawn: { x: 0.70, y: 0.65 } },
    rightPortal: { targetScene: 'jalan_niaga', label: 'Jalan Niaga', spawn: { x: 0.20, y: 0.29 } },
    hotspots: [
      {
        id: 'desa_ronda',
        type: 'house_tv',
        label: 'Pos Ronda',
        hint: 'Ngopi & santai bareng warga desa',
        x: 0.20,
        y: 0.31,
        labelX: 0.20,
        labelY: 0.19,
        radius: 0.085,
        actions: [{ id: 'relax', label: 'Duduk Santai', type: 'house_tv', sub: 'Pulihkan Mood' }],
      },
      {
        id: 'desa_mosque',
        type: 'mosque',
        label: 'Masjid Al-Ikhlas',
        hint: 'Beribadah & tenangkan hati',
        x: 0.35,
        y: 0.41,
        labelX: 0.36,
        labelY: 0.25,
        radius: 0.095,
        actions: [{ id: 'pray', label: 'Beribadah / Tenang', type: 'mosque', sub: '+28 Mood' }],
      },
      {
        id: 'desa_house',
        type: 'house_enter',
        label: 'Rumah Saya',
        hint: 'Masuk ke dalam rumah atau renovasi',
        x: 0.52,
        y: 0.54,
        labelX: 0.53,
        labelY: 0.35,
        radius: 0.10,
        actions: [
          { id: 'enter', label: 'Masuk Rumah', type: 'house_enter', sub: 'Istirahat, makan & mandi' },
          { id: 'upgrade', label: 'Renovasi Rumah', type: 'house_upgrade', sub: 'Upgrade hingga Villa Mewah' },
        ],
      },
      {
        id: 'desa_neighbor',
        type: 'house_upgrade',
        label: 'Rumah Pak RT',
        hint: 'Urus renovasi & perizinan rumah',
        x: 0.70,
        y: 0.67,
        labelX: 0.70,
        labelY: 0.45,
        radius: 0.085,
        actions: [{ id: 'renovate', label: 'Info Renovasi Rumah', type: 'house_upgrade', sub: 'Lihat tier rumah' }],
      },
    ],
    ambientNpcs: [
      {
        id: 'desa_warga_1',
        gender: 'male',
        skinColor: '#c28860',
        hairStyle: 'peci',
        hairColor: '#1d1b1b',
        outfitStyle: 'batik',
        shirtColor: '#2c6b4f',
        pantsColor: '#2e3136',
        tStart: 0.26,
        tMin: 0.14,
        tMax: 0.46,
        speed: 0.032,
        laneOffset: -0.012,
      },
      {
        id: 'desa_warga_2',
        gender: 'female',
        skinColor: '#e4b58e',
        hairStyle: 'hijab',
        hairColor: '#1d1b1b',
        outfitStyle: 'casual',
        shirtColor: '#d96b6b',
        pantsColor: '#4c5743',
        tStart: 0.74,
        tMin: 0.54,
        tMax: 0.86,
        speed: 0.028,
        laneOffset: 0.01,
      },
    ],
    trafficLanes: [
      {
        start: { x: -0.10, y: 0.24 },
        end: { x: 1.05, y: 1.09 },
        speed: 0.085,
        kind: 'angkot',
        color: '#0ea5e9',
        accentColor: '#facc15',
        phaseOffset: 0.12,
      },
      {
        start: { x: 0.90, y: 1.12 },
        end: { x: -0.12, y: 0.36 },
        speed: 0.11,
        kind: 'motor',
        color: '#ef4444',
        accentColor: '#1f2937',
        phaseOffset: 0.52,
      },
      {
        start: { x: -0.12, y: 0.24 },
        end: { x: 1.04, y: 1.09 },
        speed: 0.092,
        kind: 'car',
        color: '#10b981',
        accentColor: '#d1fae5',
        phaseOffset: 0.82,
      },
    ],
  },

  jalan_niaga: {
    id: 'jalan_niaga',
    label: 'Jalan Niaga',
    shortLabel: 'Niaga',
    subtitle: 'Area Kuliner & Butik',
    bgImage: '/src/assets/images/iso_jalan_niaga_1798183561735.jpg',
    isInterior: false,
    spriteScale: 0.80,
    walkMode: 'corridor',
    corridor: {
      p0: { x: 0.08, y: 0.21 },
      p1: { x: 0.91, y: 0.78 },
      halfWidthY: 0.04,
    },
    defaultSpawn: { x: 0.38, y: 0.42 },
    leftPortal: { targetScene: 'desa', label: 'Desa Sukamaju', spawn: { x: 0.80, y: 0.76 } },
    rightPortal: { targetScene: 'kota', label: 'Pusat Kota', spawn: { x: 0.22, y: 0.30 } },
    hotspots: [
      {
        id: 'niaga_warteg',
        type: 'warteg',
        label: 'Warteg Barokah',
        hint: 'Makan & minum hemat khas Indonesia',
        x: 0.40,
        y: 0.43,
        labelX: 0.41,
        labelY: 0.26,
        radius: 0.10,
        actions: [{ id: 'warteg', label: 'Buka Menu Warteg', type: 'warteg', sub: 'Makan & minum hemat' }],
      },
      {
        id: 'niaga_boutique',
        type: 'boutique',
        label: 'Butik & Batik',
        hint: 'Ganti pakaian, rambut, sepatu & gaya',
        x: 0.60,
        y: 0.56,
        labelX: 0.61,
        labelY: 0.35,
        radius: 0.10,
        actions: [{ id: 'boutique', label: 'Masuk Butik & Gaya', type: 'boutique', sub: 'Ubah penampilan' }],
      },
      {
        id: 'niaga_cafe',
        type: 'cafe',
        label: 'Kopi Nusantara',
        hint: 'Ngopi santai naikkan Energi & Mood',
        x: 0.81,
        y: 0.71,
        labelX: 0.83,
        labelY: 0.44,
        radius: 0.105,
        actions: [{ id: 'cafe', label: 'Pesan Kopi & Snack', type: 'cafe', sub: 'Energi & Mood naik' }],
      },
    ],
    ambientNpcs: [
      {
        id: 'niaga_cust_1',
        gender: 'female',
        skinColor: '#c28860',
        hairStyle: 'ponytail',
        hairColor: '#2c1e1a',
        outfitStyle: 'casual',
        shirtColor: '#f2b84b',
        pantsColor: '#2b4a70',
        tStart: 0.32,
        tMin: 0.14,
        tMax: 0.56,
        speed: 0.036,
        laneOffset: 0.01,
      },
      {
        id: 'niaga_cust_2',
        gender: 'male',
        skinColor: '#e4b58e',
        hairStyle: 'short',
        hairColor: '#1d1b1b',
        outfitStyle: 'hoodie',
        shirtColor: '#3a6ea5',
        pantsColor: '#25292e',
        tStart: 0.69,
        tMin: 0.45,
        tMax: 0.88,
        speed: 0.03,
        laneOffset: -0.014,
      },
    ],
    trafficLanes: [
      {
        start: { x: -0.10, y: 0.24 },
        end: { x: 1.04, y: 1.08 },
        speed: 0.095,
        kind: 'car',
        color: '#f59e0b',
        accentColor: '#fef3c7',
        phaseOffset: 0.28,
      },
      {
        start: { x: 0.86, y: 1.12 },
        end: { x: -0.12, y: 0.39 },
        speed: 0.078,
        kind: 'angkot',
        color: '#10b981',
        accentColor: '#fde047',
        phaseOffset: 0.68,
      },
      {
        start: { x: -0.10, y: 0.25 },
        end: { x: 1.04, y: 1.08 },
        speed: 0.118,
        kind: 'motor',
        color: '#8b5cf6',
        phaseOffset: 0.94,
      },
    ],
  },

  kota: {
    id: 'kota',
    label: 'Pusat Kota',
    shortLabel: 'Kota',
    subtitle: 'Kawasan Bisnis & Karir',
    bgImage: '/src/assets/images/iso_pusat_kota_1798183563104.jpg',
    isInterior: false,
    spriteScale: 0.78,
    walkMode: 'corridor',
    corridor: {
      p0: { x: 0.08, y: 0.20 },
      p1: { x: 0.91, y: 0.83 },
      halfWidthY: 0.042,
    },
    defaultSpawn: { x: 0.26, y: 0.34 },
    leftPortal: { targetScene: 'jalan_niaga', label: 'Jalan Niaga', spawn: { x: 0.80, y: 0.70 } },
    rightPortal: { targetScene: 'kampus_taman', label: 'Kampus & Taman', spawn: { x: 0.30, y: 0.37 } },
    hotspots: [
      {
        id: 'kota_office',
        type: 'office',
        label: 'Menara CEO',
        hint: 'Absen kerja, mini-game shift & karir',
        x: 0.26,
        y: 0.34,
        labelX: 0.28,
        labelY: 0.22,
        radius: 0.105,
        actions: [{ id: 'office', label: 'Masuk Menara CEO', type: 'office', sub: 'Shift kerja & promosi karir' }],
      },
      {
        id: 'kota_ruko',
        type: 'business_hub',
        label: 'Pusat Bisnis & Ruko',
        hint: 'Buka & kelola usaha pasif harian',
        x: 0.54,
        y: 0.54,
        labelX: 0.56,
        labelY: 0.35,
        radius: 0.105,
        actions: [{ id: 'business', label: 'Kelola Usaha & Ruko', type: 'business_hub', sub: 'Pendapatan pasif harian' }],
      },
      {
        id: 'kota_dealer',
        type: 'dealer',
        label: 'Dealer & Elektronik',
        hint: 'Beli elektronik, kendaraan & aset',
        x: 0.81,
        y: 0.74,
        labelX: 0.84,
        labelY: 0.49,
        radius: 0.11,
        actions: [{ id: 'dealer', label: 'Masuk Showroom Dealer', type: 'dealer', sub: 'Kendaraan & elektronik' }],
      },
    ],
    ambientNpcs: [
      {
        id: 'kota_emp_1',
        gender: 'male',
        skinColor: '#c28860',
        hairStyle: 'parted',
        hairColor: '#1d1b1b',
        outfitStyle: 'batik',
        shirtColor: '#9a6827',
        pantsColor: '#25292e',
        tStart: 0.36,
        tMin: 0.14,
        tMax: 0.65,
        speed: 0.038,
        laneOffset: 0.012,
      },
      {
        id: 'kota_emp_2',
        gender: 'female',
        skinColor: '#f2ceb4',
        hairStyle: 'bob',
        hairColor: '#3d281f',
        outfitStyle: 'campus',
        shirtColor: '#146b5c',
        pantsColor: '#25292e',
        tStart: 0.70,
        tMin: 0.46,
        tMax: 0.88,
        speed: 0.035,
        laneOffset: -0.012,
      },
    ],
    trafficLanes: [
      {
        start: { x: -0.10, y: 0.23 },
        end: { x: 1.04, y: 1.07 },
        speed: 0.105,
        kind: 'car',
        color: '#2563eb',
        accentColor: '#dbeafe',
        phaseOffset: 0.12,
      },
      {
        start: { x: 0.88, y: 1.12 },
        end: { x: -0.12, y: 0.37 },
        speed: 0.095,
        kind: 'motor',
        color: '#f97316',
        phaseOffset: 0.56,
      },
      {
        start: { x: 0.90, y: 1.12 },
        end: { x: -0.12, y: 0.38 },
        speed: 0.088,
        kind: 'car',
        color: '#e11d48',
        accentColor: '#ffe4e6',
        phaseOffset: 0.88,
      },
    ],
  },

  kampus_taman: {
    id: 'kampus_taman',
    label: 'Kampus & Taman',
    shortLabel: 'Kampus',
    subtitle: 'Universitas & Taman Kota',
    bgImage: '/src/assets/images/iso_kampus_taman_1798183564628.jpg',
    isInterior: false,
    spriteScale: 0.72,
    walkMode: 'polygon',
    polygon: [
      { x: 0.16, y: 0.36 },
      { x: 0.36, y: 0.22 },
      { x: 0.82, y: 0.32 },
      { x: 0.90, y: 0.56 },
      { x: 0.72, y: 0.85 },
      { x: 0.48, y: 0.74 },
      { x: 0.22, y: 0.48 },
    ],
    defaultSpawn: { x: 0.32, y: 0.38 },
    fountainSpot: { x: 0.70, y: 0.55 },
    leftPortal: { targetScene: 'kota', label: 'Pusat Kota', spawn: { x: 0.75, y: 0.69 } },
    rightPortal: { targetScene: 'desa', label: 'Desa Sukamaju', spawn: { x: 0.22, y: 0.32 } },
    hotspots: [
      {
        id: 'kt_campus',
        type: 'campus',
        label: 'Universitas Nusantara',
        hint: 'Daftar kuliah & raih gelar D3 / S1 / S2',
        x: 0.29,
        y: 0.34,
        labelX: 0.28,
        labelY: 0.20,
        radius: 0.105,
        actions: [{ id: 'campus', label: 'Masuk Kampus', type: 'campus', sub: 'Ambil kelas & raih gelar' }],
      },
      {
        id: 'partner_rina',
        type: 'park_partner',
        label: 'Rina Lestari',
        hint: 'Mahasiswi Desain',
        x: 0.57,
        y: 0.58,
        labelX: 0.57,
        labelY: 0.45,
        radius: 0.08,
        partnerId: 'rina',
        actions: [{ id: 'chat', label: 'Ajak Ngobrol / Kencan', type: 'park_partner', sub: 'Rina Lestari' }],
      },
      {
        id: 'partner_dina',
        type: 'park_partner',
        label: 'Dina Maharani',
        hint: 'Barista & Pengusaha',
        x: 0.66,
        y: 0.41,
        labelX: 0.66,
        labelY: 0.29,
        radius: 0.08,
        partnerId: 'dina',
        actions: [{ id: 'chat', label: 'Ajak Ngobrol / Kencan', type: 'park_partner', sub: 'Dina Maharani' }],
      },
      {
        id: 'partner_budi',
        type: 'park_partner',
        label: 'Budi Pratama',
        hint: 'Penggiat Startup',
        x: 0.82,
        y: 0.53,
        labelX: 0.83,
        labelY: 0.41,
        radius: 0.08,
        partnerId: 'budi',
        actions: [{ id: 'chat', label: 'Ajak Ngobrol / Kencan', type: 'park_partner', sub: 'Budi Pratama' }],
      },
      {
        id: 'partner_raka',
        type: 'park_partner',
        label: 'Raka Saputra',
        hint: 'Dosen Ekonomi',
        x: 0.72,
        y: 0.74,
        labelX: 0.73,
        labelY: 0.62,
        radius: 0.08,
        partnerId: 'raka',
        actions: [{ id: 'chat', label: 'Ajak Ngobrol / Kencan', type: 'park_partner', sub: 'Raka Saputra' }],
      },
    ],
    ambientNpcs: [],
  },

  house: {
    id: 'house',
    label: 'Dalam Rumah',
    shortLabel: 'Rumah',
    subtitle: 'Ruang Istirahat & Kamar Mandi Terpisah',
    bgImage: '/src/assets/images/iso_rumah_interior_v2_1798185290958.jpg',
    isInterior: true,
    spriteScale: 0.96,
    walkMode: 'polygon',
    polygon: [
      { x: 0.19, y: 0.61 },
      { x: 0.45, y: 0.40 },
      { x: 0.66, y: 0.53 },
      { x: 0.79, y: 0.63 },
      { x: 0.67, y: 0.76 },
      { x: 0.51, y: 0.72 },
      { x: 0.37, y: 0.83 },
      { x: 0.18, y: 0.67 },
    ],
    defaultSpawn: { x: 0.25, y: 0.61 },
    sunbeamZone: { x: 0.24, y: 0.36, w: 0.26, h: 0.34 },
    hotspots: [
      {
        id: 'in_exit',
        type: 'house_exit',
        label: 'Pintu Keluar',
        hint: 'Kembali ke jalan Desa Sukamaju',
        x: 0.19,
        y: 0.60,
        labelX: 0.16,
        labelY: 0.42,
        radius: 0.085,
        actions: [{ id: 'exit', label: 'Keluar ke Desa', type: 'house_exit', sub: 'Desa Sukamaju' }],
      },
      {
        id: 'in_eat',
        type: 'house_eat',
        label: 'Meja Termos',
        hint: 'Makan & minum hemat di rumah',
        x: 0.30,
        y: 0.74,
        labelX: 0.29,
        labelY: 0.81,
        radius: 0.08,
        actions: [
          { id: 'eat', label: 'Makan Nasi Goreng', type: 'house_eat', sub: '+48 Lapar · +12 Energi' },
          { id: 'drink', label: 'Minum Air Hangat', type: 'house_drink', sub: '+58 Minum · +6 Energi' },
        ],
      },
      {
        id: 'in_tv',
        type: 'house_tv',
        label: 'Televisi & Tikar',
        hint: 'Santai menonton & pulihkan Mood',
        x: 0.40,
        y: 0.49,
        labelX: 0.39,
        labelY: 0.32,
        radius: 0.085,
        actions: [{ id: 'tv', label: 'Nonton TV & Santai', type: 'house_tv', sub: 'Pulihkan Mood' }],
      },
      {
        id: 'in_bed',
        type: 'house_bed',
        label: 'Tempat Tidur',
        hint: 'Pilih berapa jam tidur untuk memulihkan Energi',
        x: 0.49,
        y: 0.46,
        labelX: 0.49,
        labelY: 0.29,
        radius: 0.09,
        actions: [{ id: 'sleep', label: 'Tidur (Pilih Jam)', type: 'house_bed', sub: '1–8 jam istirahat' }],
      },
      {
        id: 'in_wardrobe',
        type: 'house_wardrobe',
        label: 'Lemari Pakaian',
        hint: 'Ganti pakaian, rambut & gaya',
        x: 0.62,
        y: 0.51,
        labelX: 0.65,
        labelY: 0.33,
        radius: 0.085,
        actions: [
          { id: 'wardrobe', label: 'Ganti Pakaian & Gaya', type: 'house_wardrobe', sub: 'Lemari pribadi' },
          { id: 'upgrade', label: 'Renovasi Rumah', type: 'house_upgrade', sub: 'Upgrade interior & tier' },
        ],
      },
      {
        id: 'in_prayer',
        type: 'mosque',
        label: 'Sajadah',
        hint: 'Beribadah & tenangkan pikiran',
        x: 0.58,
        y: 0.60,
        labelX: 0.59,
        labelY: 0.54,
        radius: 0.075,
        actions: [{ id: 'pray', label: 'Berdoa & Tenang', type: 'mosque', sub: '+28 Mood' }],
      },
      {
        id: 'in_shower',
        type: 'house_shower',
        label: 'Kamar Mandi',
        hint: 'Ruang mandi terpisah — segar & bersih',
        x: 0.74,
        y: 0.66,
        labelX: 0.84,
        labelY: 0.49,
        radius: 0.105,
        actions: [{ id: 'shower', label: 'Mandi Segar', type: 'house_shower', sub: 'Kebersihan 100% · +12 Mood' }],
      },
    ],
    ambientNpcs: [],
  },
};

export function resolveSceneId(inHouse: boolean, sceneId?: SceneId): SceneId {
  if (inHouse) return 'house';
  if (sceneId && ISO_SCENES[sceneId] && sceneId !== 'house') return sceneId;
  return 'desa';
}

export function mapTeleportIdToScene(locId: string): { scene: SceneId; spawn: Point2D } {
  switch (locId) {
    case 'home':
      return { scene: 'desa', spawn: { x: 0.52, y: 0.54 } };
    case 'warteg':
      return { scene: 'jalan_niaga', spawn: { x: 0.40, y: 0.43 } };
    case 'boutique':
      return { scene: 'jalan_niaga', spawn: { x: 0.60, y: 0.56 } };
    case 'cafe':
      return { scene: 'jalan_niaga', spawn: { x: 0.81, y: 0.71 } };
    case 'office':
      return { scene: 'kota', spawn: { x: 0.26, y: 0.34 } };
    case 'business':
      return { scene: 'kota', spawn: { x: 0.54, y: 0.54 } };
    case 'dealer':
      return { scene: 'kota', spawn: { x: 0.81, y: 0.74 } };
    case 'campus':
      return { scene: 'kampus_taman', spawn: { x: 0.29, y: 0.34 } };
    case 'park':
      return { scene: 'kampus_taman', spawn: { x: 0.64, y: 0.55 } };
    default:
      return { scene: 'desa', spawn: { x: 0.50, y: 0.53 } };
  }
}
