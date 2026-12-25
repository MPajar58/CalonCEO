import {
  AssetItemDef,
  BusinessDef,
  CharacterAppearance,
  EducationLevel,
  HouseTierDef,
  InteractionSpot,
  JobDef,
  PartnerDef,
  PlayerSaveData,
  ShiftPreset,
  StoryMission,
} from './types';

// 1 hari di dalam game = 12 menit nyata (720 detik), lebih santai seperti Warung Life Simulator
export const GAME_DAY_DURATION_SECONDS = 720;

export const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function getWeekdayIndex(day: number): number {
  return ((Math.max(1, Math.floor(day)) - 1) % 7 + 7) % 7;
}

export function getWeekdayName(day: number): string {
  return DAY_NAMES[getWeekdayIndex(day)];
}

export const SKIN_TONES = [
  { id: 'putih-gading', label: 'Putih Gading', hex: '#f2ceb4' },
  { id: 'kuning-langsat', label: 'Kuning Langsat', hex: '#e4b58e' },
  { id: 'sawo-matang', label: 'Sawo Matang', hex: '#c28860' },
  { id: 'coklat-eksotis', label: 'Coklat Manis', hex: '#94613f' },
  { id: 'gelap-hangat', label: 'Coklat Gelap', hex: '#6f452b' },
];

export const HAIR_COLORS = [
  { id: 'hitam', label: 'Hitam', hex: '#1d1b1b' },
  { id: 'coklat-tua', label: 'Coklat Tua', hex: '#3d281f' },
  { id: 'chestnut', label: 'Coklat Hangat', hex: '#6d3e28' },
  { id: 'ash-brown', label: 'Ash Brown', hex: '#7a685b' },
  { id: 'burgundy', label: 'Burgundy', hex: '#632934' },
  { id: 'blonde-tip', label: 'Caramel', hex: '#a47d51' },
  { id: 'abu', label: 'Silver Ash', hex: '#70777f' },
];

export const SHIRT_COLORS = [
  { id: 'emerald', label: 'Zamrud', hex: '#146b5c' },
  { id: 'batik-emas', label: 'Sogan Emas', hex: '#9a6827' },
  { id: 'merah', label: 'Merah Nusantara', hex: '#b63932' },
  { id: 'biru', label: 'Denim Blue', hex: '#285a8f' },
  { id: 'sage', label: 'Sage Green', hex: '#6a8775' },
  { id: 'krem', label: 'Cream Minimal', hex: '#e3dbc8' },
  { id: 'navy', label: 'Navy', hex: '#1f2e45' },
  { id: 'charcoal', label: 'Charcoal', hex: '#2c3035' },
  { id: 'terracotta', label: 'Terracotta', hex: '#b05a42' },
  { id: 'plum', label: 'Mauve Plum', hex: '#6b3e62' },
];

export const PANTS_COLORS = [
  { id: 'charcoal', label: 'Hitam Abu', hex: '#25292e' },
  { id: 'denim', label: 'Indigo Jeans', hex: '#2b4a70' },
  { id: 'light-denim', label: 'Ice Denim', hex: '#6d8bad' },
  { id: 'khaki', label: 'Khaki Chino', hex: '#968061' },
  { id: 'olive', label: 'Olive Cargo', hex: '#4c5743' },
  { id: 'coklat', label: 'Espresso', hex: '#4a3629' },
  { id: 'putih', label: 'Broken White', hex: '#dfdacf' },
];

export const SHOE_COLORS = [
  { id: 'putih', label: 'Putih Sneakers', hex: '#edeae2' },
  { id: 'hitam', label: 'Hitam Matte', hex: '#1a1c1f' },
  { id: 'coklat', label: 'Kulit Coklat', hex: '#623a22' },
  { id: 'marun', label: 'Marun', hex: '#752528' },
  { id: 'navy', label: 'Navy Gum', hex: '#24354c' },
  { id: 'emas', label: 'Amber Tan', hex: '#b3833e' },
];

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  gender: 'male',
  skinColor: '#c28860',
  hairStyle: 'parted',
  hairColor: '#1d1b1b',
  outfitStyle: 'batik',
  shirtColor: '#146b5c',
  pantsStyle: 'slim',
  pantsColor: '#25292e',
  shoeStyle: 'sneakers',
  shoeColor: '#edeae2',
  accessory: 'watch',
};

export const HOUSE_TIERS: HouseTierDef[] = [
  {
    level: 1,
    name: 'Kontrakan 3 Petak',
    subtitle: 'Rumah awal sederhana di Desa Sukamaju',
    upgradeCost: 0,
    value: 15_000_000,
    wallColor: '#e2dacb',
    accentColor: '#567567',
    roofColor: '#a64d32',
    floorColor: '#c4bdb0',
    restBonus: 1,
    moodBonus: 0,
    features: ['Ruang Tamu sederhana', 'Kamar tidur + dapur kecil', 'Kamar mandi bak'],
  },
  {
    level: 2,
    name: 'Rumah Sederhana',
    subtitle: 'Cat hangat, keramik rapi, lebih nyaman',
    upgradeCost: 15_000_000,
    value: 35_000_000,
    wallColor: '#eee4cf',
    accentColor: '#3f7261',
    roofColor: '#9e3e28',
    floorColor: '#dad4c6',
    restBonus: 1.2,
    moodBonus: 8,
    features: ['Lantai keramik bersih', 'Pagar depan & teras', 'Kasur springbed + meja makan'],
  },
  {
    level: 3,
    name: 'Rumah Minimalis',
    subtitle: 'Desain modern kayu-batu khas perumahan kota',
    upgradeCost: 60_000_000,
    value: 105_000_000,
    wallColor: '#f2f0ea',
    accentColor: '#245247',
    roofColor: '#343e44',
    floorColor: '#e0d9cc',
    restBonus: 1.4,
    moodBonus: 16,
    features: ['Fasad minimalis tropis', 'Sofa L & dapur granit', 'Kamar mandi shower modern'],
  },
  {
    level: 4,
    name: 'Rumah Modern 2 Lantai',
    subtitle: 'Hunian luas untuk keluarga mapan',
    upgradeCost: 200_000_000,
    value: 320_000_000,
    wallColor: '#f6f4ee',
    accentColor: '#8d6938',
    roofColor: '#252d33',
    floorColor: '#d0c0a7',
    restBonus: 1.65,
    moodBonus: 26,
    features: ['2 lantai kaca modern', 'Taman & teras luas', 'Ruang keluarga mewah + bathtub'],
  },
  {
    level: 5,
    name: 'Villa Mewah CEO',
    subtitle: 'Istana tropis dengan kolam renang pribadi',
    upgradeCost: 650_000_000,
    value: 1_050_000_000,
    wallColor: '#faf8f2',
    accentColor: '#d9a441',
    roofColor: '#1f262a',
    floorColor: '#e9e2d4',
    restBonus: 2,
    moodBonus: 40,
    features: ['Kolam renang & pilar emas', 'Interior marmer & lampu gantung', 'Garasi mobil sport'],
  },
];

export const EDUCATION_ORDER: EducationLevel[] = ['SMA/SMK', 'D3', 'S1', 'S2'];

export function educationRank(edu: EducationLevel): number {
  return EDUCATION_ORDER.indexOf(edu);
}

export const JOBS: JobDef[] = [
  {
    id: 'barista',
    title: 'Barista Kopi',
    company: 'Kopi Senja Nusantara',
    educationReq: 'SMA/SMK',
    minShiftsCompleted: 0,
    payPerShift: 420_000,
    energyCost: 16,
    hungerCost: 12,
    thirstCost: 10,
    hygieneCost: 8,
    description: 'Menyeduh kopi lokal & melayani pelanggan kafe.',
    miniGame: 'barista',
    schedule: {
      workDays: [0, 1, 2, 3, 4, 5],
      startHour: 8,
      endHour: 16,
      label: 'Sen–Sab · 08:00–16:00',
      allowShiftChoice: true,
      isOffice: false,
    },
  },
  {
    id: 'kurir',
    title: 'Kurir Ekspedisi',
    company: 'Kilat Nusantara Logistik',
    educationReq: 'SMA/SMK',
    minShiftsCompleted: 2,
    payPerShift: 580_000,
    energyCost: 20,
    hungerCost: 16,
    thirstCost: 15,
    hygieneCost: 14,
    description: 'Sortir & antar paket dari desa ke pusat kota tepat waktu.',
    miniGame: 'kurir',
    schedule: {
      workDays: [0, 1, 2, 3, 4, 5],
      startHour: 8,
      endHour: 17,
      label: 'Sen–Sab · 08:00–17:00',
      allowShiftChoice: true,
      isOffice: false,
    },
  },
  {
    id: 'admin',
    title: 'Staf Administrasi',
    company: 'CV Maju Bersama',
    educationReq: 'SMA/SMK',
    minShiftsCompleted: 5,
    payPerShift: 850_000,
    energyCost: 17,
    hungerCost: 12,
    thirstCost: 10,
    hygieneCost: 7,
    description: 'Verifikasi invoice, pembukuan, dan laporan toko.',
    miniGame: 'admin',
    schedule: {
      workDays: [0, 1, 2, 3, 4],
      startHour: 8,
      endHour: 17,
      label: 'Sen–Jum · 08:00–17:00',
      allowShiftChoice: true,
      isOffice: true,
    },
  },
  {
    id: 'supervisor',
    title: 'Supervisor Operasional',
    company: 'PT Sentosa Niaga',
    educationReq: 'D3',
    minShiftsCompleted: 9,
    payPerShift: 1_650_000,
    energyCost: 19,
    hungerCost: 13,
    thirstCost: 11,
    hygieneCost: 8,
    description: 'Memimpin tim layanan dan validasi target penjualan.',
    miniGame: 'admin',
    schedule: {
      workDays: [0, 1, 2, 3, 4],
      startHour: 8,
      endHour: 17,
      label: 'Sen–Jum · 08:00–17:00',
      allowShiftChoice: true,
      isOffice: true,
    },
  },
  {
    id: 'manager',
    title: 'Manager Proyek',
    company: 'PT Nusantara Digital Tbk',
    educationReq: 'S1',
    minShiftsCompleted: 14,
    payPerShift: 3_500_000,
    energyCost: 21,
    hungerCost: 13,
    thirstCost: 11,
    hygieneCost: 8,
    description: 'Memutuskan strategi ekspansi bisnis dan tim lintas divisi.',
    miniGame: 'executive',
    schedule: {
      workDays: [0, 1, 2, 3, 4],
      startHour: 8,
      endHour: 17,
      label: 'Sen–Jum · 08:00–17:00',
      allowShiftChoice: false,
      isOffice: true,
    },
  },
  {
    id: 'director',
    title: 'Direktur Operasional',
    company: 'Garuda Kapital Grup',
    educationReq: 'S1',
    minShiftsCompleted: 22,
    payPerShift: 7_200_000,
    energyCost: 22,
    hungerCost: 14,
    thirstCost: 11,
    hygieneCost: 8,
    description: 'Merancang keputusan strategis perusahaan skala nasional.',
    miniGame: 'executive',
    schedule: {
      workDays: [0, 1, 2, 3, 4],
      startHour: 8,
      endHour: 17,
      label: 'Sen–Jum · 08:00–17:00',
      allowShiftChoice: false,
      isOffice: true,
    },
  },
  {
    id: 'ceo',
    title: 'CEO & Komisaris',
    company: 'Nusantara Holding Corp',
    educationReq: 'S2',
    minShiftsCompleted: 30,
    payPerShift: 15_500_000,
    energyCost: 22,
    hungerCost: 13,
    thirstCost: 11,
    hygieneCost: 7,
    description: 'Puncak karir eksekutif dengan pengaruh ekonomi besar.',
    miniGame: 'executive',
    schedule: {
      workDays: [0, 1, 2, 3, 4],
      startHour: 8,
      endHour: 17,
      label: 'Sen–Jum · 08:00–17:00',
      allowShiftChoice: false,
      isOffice: true,
    },
  },
];

export function getEffectiveWorkSchedule(job: JobDef, preset: ShiftPreset, day: number) {
  const wd = getWeekdayIndex(day); // 0=Senin .. 6=Minggu
  let startHour = job.schedule.startHour;
  let endHour = job.schedule.endHour;
  let workDays = job.schedule.workDays;

  if (job.schedule.allowShiftChoice && preset === 'siang') {
    startHour = 13;
    endHour = 21;
  } else if (job.schedule.allowShiftChoice && preset === 'weekend') {
    startHour = 9;
    endHour = 17;
    workDays = [1, 2, 3, 5, 6]; // Tue, Wed, Thu, Sat, Sun
  }

  const isWorkDay = workDays.includes(wd);
  return {
    isWorkDay,
    isWeekend: wd === 5 || wd === 6,
    startHour,
    endHour,
    label: `${String(startHour).padStart(2, '0')}:00–${String(endHour).padStart(2, '0')}:00`,
  };
}

export const BUSINESSES: BusinessDef[] = [
  {
    id: 'warkop',
    name: 'Warung Kopi & Mie',
    category: 'Kuliner',
    price: 10_000_000,
    dailyIncome: 1_150_000,
    description: 'Usaha kopi sachet, gorengan, dan mie instan favorit warga.',
    color: '#c97a2b',
  },
  {
    id: 'laundry',
    name: 'Laundry Kiloan Bersih',
    category: 'Jasa',
    price: 25_000_000,
    dailyIncome: 2_800_000,
    description: 'Layanan cuci setrika cepat di dekat kampus.',
    color: '#2c7e8a',
  },
  {
    id: 'minimarket',
    name: 'Minimarket Sembako',
    category: 'Ritel',
    price: 65_000_000,
    dailyIncome: 6_800_000,
    description: 'Toko kebutuhan harian ramai di persimpangan kota.',
    color: '#2d7a4f',
  },
  {
    id: 'kafe_modern',
    name: 'Kafe Modern KopiKita',
    category: 'Kuliner Premium',
    price: 150_000_000,
    dailyIncome: 16_000_000,
    description: 'Tongkrongan estetik mahasiswa dan pekerja kantoran.',
    color: '#6b472b',
  },
  {
    id: 'agency_digital',
    name: 'Agensi Teknologi & Digital',
    category: 'Teknologi',
    price: 350_000_000,
    dailyIncome: 38_000_000,
    description: 'Jasa pembuatan aplikasi & pemasaran digital korporat.',
    color: '#2a4d82',
  },
  {
    id: 'properti_tower',
    name: 'Kost & Menara Properti',
    category: 'Properti',
    price: 750_000_000,
    dailyIncome: 82_000_000,
    description: 'Aset properti komersial dengan pendapatan sewa stabil.',
    color: '#9c7822',
  },
];

export const ASSETS_CATALOG: AssetItemDef[] = [
  { id: 'hp_flagship', name: 'Smartphone Pro', category: 'elektronik', price: 4_500_000, description: 'Komunikasi & produktivitas kerja lebih lancar.', moodBonus: 4, color: '#283038' },
  { id: 'laptop_kerja', name: 'Laptop Kerja Ultra', category: 'elektronik', price: 12_000_000, description: 'Ditaruh di meja rumah, bonus +10% gaji kerja.', moodBonus: 7, placement: 'bedroom', color: '#5c6670' },
  { id: 'smart_tv', name: 'Smart TV 55 Inch', category: 'elektronik', price: 9_500_000, description: 'Tampil di ruang tamu rumah untuk hiburan keluarga.', moodBonus: 9, placement: 'living', color: '#1b2024' },
  { id: 'ac_inverter', name: 'AC Inverter 1 PK', category: 'elektronik', price: 5_500_000, description: 'Membuat kamar tetap sejuk saat cuaca cerah terik.', moodBonus: 8, placement: 'bedroom', color: '#ecebe6' },
  { id: 'konsol_game', name: 'Konsol Game Next-Gen', category: 'elektronik', price: 8_000_000, description: 'Pulihkan mood lebih cepat saat santai di rumah.', moodBonus: 10, placement: 'living', color: '#f2f1ed' },
  { id: 'home_theater', name: 'Home Theater Premium', category: 'elektronik', price: 28_000_000, description: 'Audio bioskop mewah untuk ruang tamu CEO.', moodBonus: 15, placement: 'living', color: '#2b241d' },
  { id: 'sepeda', name: 'Sepeda Lipat', category: 'kendaraan', price: 2_200_000, description: 'Hemat & sehat untuk berkeliling desa dan kampus.', moodBonus: 3, speedBonus: 1.45, placement: 'garage', color: '#2b7a69' },
  { id: 'motor_matic', name: 'Motor Matic 125cc', category: 'kendaraan', price: 18_500_000, description: 'Andalan anak muda Indonesia ke kampus dan kantor.', moodBonus: 6, speedBonus: 2.05, placement: 'garage', color: '#b63932' },
  { id: 'motor_sport', name: 'Motor Sport 250cc', category: 'kendaraan', price: 68_000_000, description: 'Kencang dan gagah di jalan raya kota.', moodBonus: 11, speedBonus: 2.45, placement: 'garage', color: '#1f2833' },
  { id: 'mobil_city', name: 'Mobil City Car', category: 'kendaraan', price: 165_000_000, description: 'Anti kehujanan dan nyaman membawa pasangan.', moodBonus: 16, speedBonus: 2.65, placement: 'garage', color: '#e6e4de' },
  { id: 'mobil_suv', name: 'SUV Keluarga Mewah', category: 'kendaraan', price: 420_000_000, description: 'Tangguh, lapang, dan berwibawa untuk keluarga.', moodBonus: 22, speedBonus: 2.85, placement: 'garage', color: '#243038' },
  { id: 'mobil_sport', name: 'Supercar CEO', category: 'kendaraan', price: 1_250_000_000, description: 'Simbol puncak kesuksesan di kota.', moodBonus: 35, speedBonus: 3.3, placement: 'garage', color: '#d9a441' },
  { id: 'batik_sutra', name: 'Batik Sutra Premium', category: 'barang', price: 3_000_000, description: 'Busana berkelas untuk acara resmi & bertemu klien.', moodBonus: 5, placement: 'wear', color: '#9a6827' },
  { id: 'jam_emas', name: 'Jam Tangan Emas', category: 'barang', price: 22_000_000, description: 'Aksesoris elegan penambah nilai kekayaan.', moodBonus: 8, placement: 'wear', color: '#d9a441' },
  { id: 'lukisan_nusantara', name: 'Lukisan Sawah Nusantara', category: 'barang', price: 15_000_000, description: 'Hiasan dinding artistik di ruang tamu.', moodBonus: 10, placement: 'living', color: '#3f7349' },
  { id: 'brankas_emas', name: 'Brankas & Emas Batangan', category: 'barang', price: 120_000_000, description: 'Simpanan logam mulia untuk dongkrak ranking kekayaan.', moodBonus: 18, placement: 'bedroom', color: '#c4962c' },
];

export const PARTNERS: PartnerDef[] = [
  {
    id: 'rina',
    name: 'Rina Lestari',
    gender: 'female',
    role: 'Mahasiswi Desain & Ilustrator',
    bio: 'Ramah, gemar melukis pemandangan desa, dan rajin menabung.',
    locationLabel: 'Taman Kota',
    favoriteGift: 'Buket Bunga & Kopi Susu',
    giftCost: 150_000,
    appearance: {
      gender: 'female',
      skinColor: '#e4b58e',
      hairStyle: 'hijab',
      hairColor: '#1d1b1b',
      outfitStyle: 'blazer',
      shirtColor: '#285a8f',
      pantsStyle: 'skirt',
      pantsColor: '#dfdacf',
      shoeStyle: 'loafers',
      shoeColor: '#623a22',
      accessory: 'tote',
    },
    position: { x: 11, z: -2 },
  },
  {
    id: 'dina',
    name: 'Dina Maharani',
    gender: 'female',
    role: 'Barista & Calon Pengusaha',
    bio: 'Ceria, suka berbagi resep kopi lokal, dan punya mimpi besar.',
    locationLabel: 'Taman Kota',
    favoriteGift: 'Coklat & Roti Bakar',
    giftCost: 180_000,
    appearance: {
      gender: 'female',
      skinColor: '#c28860',
      hairStyle: 'bob',
      hairColor: '#3d281f',
      outfitStyle: 'batik',
      shirtColor: '#b63932',
      pantsStyle: 'slim',
      pantsColor: '#25292e',
      shoeStyle: 'sneakers',
      shoeColor: '#edeae2',
      accessory: 'glasses',
    },
    position: { x: 17, z: 3 },
  },
  {
    id: 'budi',
    name: 'Budi Pratama',
    gender: 'male',
    role: 'Teknisi & Penggiat Startup',
    bio: 'Pekerja keras, humoris, dan selalu mendukung rencana keluarga.',
    locationLabel: 'Taman Kota',
    favoriteGift: 'Kopi Tubruk & Martabak',
    giftCost: 160_000,
    appearance: {
      gender: 'male',
      skinColor: '#c28860',
      hairStyle: 'wolfcut',
      hairColor: '#1d1b1b',
      outfitStyle: 'hoodie',
      shirtColor: '#146b5c',
      pantsStyle: 'cargo',
      pantsColor: '#4c5743',
      shoeStyle: 'sneakers',
      shoeColor: '#edeae2',
      accessory: 'cap',
    },
    position: { x: 13, z: 6 },
  },
  {
    id: 'raka',
    name: 'Raka Saputra',
    gender: 'male',
    role: 'Dosen Muda Ekonomi',
    bio: 'Tenang, bijak soal keuangan, dan senang diskusi bisnis.',
    locationLabel: 'Taman Kota',
    favoriteGift: 'Buku Bisnis & Teh Hangat',
    giftCost: 200_000,
    appearance: {
      gender: 'male',
      skinColor: '#e4b58e',
      hairStyle: 'pompadour',
      hairColor: '#1d1b1b',
      outfitStyle: 'batik',
      shirtColor: '#9a6827',
      pantsStyle: 'slim',
      pantsColor: '#25292e',
      shoeStyle: 'loafers',
      shoeColor: '#623a22',
      accessory: 'glasses',
    },
    position: { x: 20, z: -4 },
  },
];

export const WORLD_SPOTS: InteractionSpot[] = [
  { id: 'house_door', type: 'house_enter', label: 'Masuk Rumah', hint: 'Istirahat, makan, mandi, ganti pakaian & upgrade rumah', zone: 'outdoor', x: -24, z: 10.5, radius: 3.6 },
  { id: 'mosque_spot', type: 'mosque', label: 'Masjid Al-Ikhlas', hint: 'Tenangkan pikiran & pulihkan mood', zone: 'outdoor', x: -36, z: -12, radius: 4.2 },
  { id: 'campus_spot', type: 'campus', label: 'Universitas Nusantara', hint: 'Daftar kuliah & selesaikan kelas untuk gelar D3/S1/S2', zone: 'outdoor', x: -6, z: -26, radius: 5.5 },
  ...PARTNERS.map<InteractionSpot>((p) => ({
    id: `partner_${p.id}`,
    type: 'park_partner',
    label: `Bicara dengan ${p.name}`,
    hint: `${p.role} · Taman Kota`,
    zone: 'outdoor',
    x: p.position.x,
    z: p.position.z,
    radius: 3.4,
    partnerId: p.id,
  })),
  { id: 'office_spot', type: 'office', label: 'Menara Perkantoran', hint: 'Absen kerja, mini-game shift & jadwal karir', zone: 'outdoor', x: 34, z: -22, radius: 5.6 },
  { id: 'business_spot', type: 'business_hub', label: 'Pusat Bisnis & Ruko', hint: 'Buka & kelola usaha sendiri untuk pendapatan pasif', zone: 'outdoor', x: 36, z: 4, radius: 5.0 },
  { id: 'warteg_spot', type: 'warteg', label: 'Warteg Barokah', hint: 'Makan & minum hemat khas Indonesia', zone: 'outdoor', x: -10, z: 24, radius: 4.4 },
  { id: 'cafe_spot', type: 'cafe', label: 'Kafe Kopi Nusantara', hint: 'Ngopi & naikkan mood & energi', zone: 'outdoor', x: 16, z: 24, radius: 4.4 },
  { id: 'dealer_spot', type: 'dealer', label: 'Dealer & Elektronik', hint: 'Beli elektronik rumah, kendaraan, dan barang mewah', zone: 'outdoor', x: 38, z: 26, radius: 5.0 },
  { id: 'boutique_spot', type: 'boutique', label: 'Butik & Batik', hint: 'Ganti gaya pakaian, rambut, sepatu & aksesoris', zone: 'outdoor', x: 2, z: 24, radius: 4.2 },
  // Indoor - Rumah 3 Ruang
  { id: 'inside_exit', type: 'house_exit', label: 'Keluar Rumah', hint: 'Kembali ke Desa Sukamaju & peta kota', zone: 'house', x: -4.2, z: 4.6, radius: 2.3 },
  { id: 'inside_upgrade', type: 'house_upgrade', label: 'Renovasi & Upgrade Rumah', hint: 'Tingkatkan dari Kontrakan 3 Petak jadi Villa Mewah', zone: 'house', x: -6.4, z: -1.8, radius: 2.2 },
  { id: 'inside_tv', type: 'house_tv', label: 'Santai di Ruang Tamu', hint: 'Nonton & pulihkan mood di sofa', zone: 'house', x: -4.2, z: -2.2, radius: 2.2 },
  { id: 'inside_wardrobe', type: 'house_wardrobe', label: 'Lemari Pakaian', hint: 'Ganti pakaian, rambut & aksesoris', zone: 'house', x: -1.6, z: -3.2, radius: 2.0 },
  { id: 'inside_bed', type: 'house_bed', label: 'Kasur (Tidur)', hint: 'Pulihkan energi penuh', zone: 'house', x: 1.5, z: -2.4, radius: 2.3 },
  { id: 'inside_eat', type: 'house_eat', label: 'Dapur (Makan)', hint: 'Masak nasi goreng / mie telur hemat di rumah', zone: 'house', x: 1.6, z: 2.4, radius: 2.2 },
  { id: 'inside_drink', type: 'house_drink', label: 'Dispenser (Minum)', hint: 'Minum air putih / teh hangat gratis', zone: 'house', x: -0.2, z: 2.7, radius: 2.0 },
  { id: 'inside_shower', type: 'house_shower', label: 'Kamar Mandi', hint: 'Mandi biar segar dan bersih', zone: 'house', x: 5.8, z: -0.8, radius: 2.6 },
];

export interface TeleportLocation {
  id: string;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  desc: string;
  camYaw: number;
  camPitch: number;
  camDist: number;
}

// Cozy street-level 3/4 camera framing inspired by Warung Life Simulator
export const TELEPORT_LOCATIONS: TeleportLocation[] = [
  { id: 'home', label: 'Rumah (Desa)', shortLabel: 'Rumah', x: -24, z: 12.2, desc: 'Hunian & istirahat', camYaw: 0.14, camPitch: 0.34, camDist: 10.6 },
  { id: 'campus', label: 'Universitas Nusantara', shortLabel: 'Kampus', x: -6, z: -21.5, desc: 'Kuliah & gelar', camYaw: -0.14, camPitch: 0.30, camDist: 12.4 },
  { id: 'park', label: 'Taman Kota', shortLabel: 'Taman', x: 14, z: 2.2, desc: 'Kenalan pasangan', camYaw: 0.36, camPitch: 0.34, camDist: 10.8 },
  { id: 'office', label: 'Menara Perkantoran', shortLabel: 'Kantor', x: 35, z: -16.8, desc: 'Absen kerja & karir', camYaw: -0.22, camPitch: 0.28, camDist: 12.8 },
  { id: 'business', label: 'Pusat Bisnis & Ruko', shortLabel: 'Ruko', x: 32, z: 4, desc: 'Buka usaha', camYaw: -1.12, camPitch: 0.32, camDist: 11.4 },
  { id: 'warteg', label: 'Warteg Barokah', shortLabel: 'Warteg', x: -10, z: 20.4, desc: 'Makan & minum', camYaw: 3.04, camPitch: 0.32, camDist: 10.2 },
  { id: 'boutique', label: 'Butik & Batik', shortLabel: 'Butik', x: 2, z: 20.4, desc: 'Ganti pakaian', camYaw: 3.10, camPitch: 0.32, camDist: 10.2 },
  { id: 'cafe', label: 'Kafe Kopi', shortLabel: 'Kafe', x: 16, z: 20.4, desc: 'Ngopi santai', camYaw: 3.22, camPitch: 0.32, camDist: 10.4 },
  { id: 'dealer', label: 'Dealer & Elektronik', shortLabel: 'Dealer', x: 36, z: 23.8, desc: 'Beli aset', camYaw: 2.86, camPitch: 0.33, camDist: 11.4 },
];

export interface DialogueChoice {
  label: string;
  reply: string;
  affectionDelta: number;
  moodDelta: number;
  familyMoodDelta?: number;
  cashCost?: number;
}

export interface DialogueStage {
  stage: number;
  title: string;
  prompt: string;
  choices: [DialogueChoice, DialogueChoice, DialogueChoice];
}

export const PARTNER_DIALOGUES: Record<string, DialogueStage[]> = {
  rina: [
    {
      stage: 1,
      title: 'Tahap 1 · Perkenalan',
      prompt: 'Halo! Baru lihat kamu di Taman Kota nih. Aku lagi sketsa air mancur biar nggak jenuh.',
      choices: [
        { label: 'Sketsamu bagus banget! Boleh lihat?', reply: 'Wah makasih! Aku senang banget ada yang apresiasi gambar manual kayak gini.', affectionDelta: 15, moodDelta: 10 },
        { label: 'Aku lagi sibuk cari uang, cuma lewat.', reply: 'Oh gitu ya... semangat terus ya kerjanya, jangan lupa istirahat.', affectionDelta: 3, moodDelta: 2 },
        { label: 'Desain kayak gitu laku memangnya?', reply: 'Hmm, komentar kamu agak tajam ya. Tapi lumayan kok buat portofolio.', affectionDelta: -6, moodDelta: -4 },
      ],
    },
    {
      stage: 2,
      title: 'Tahap 2 · Ngobrol Santai',
      prompt: 'Kalau sore begini enaknya ngapain ya? Aku lagi mikir mau bikin ilustrasi tentang desa kita.',
      choices: [
        { label: 'Yuk keliling sawah sambil jajan es teh!', reply: 'Seru banget! Pasti banyak warna indah buat inspirasi sketsaku.', affectionDelta: 16, moodDelta: 12, cashCost: 30_000 },
        { label: 'Ceritain dong mimpi terbesarmu!', reply: 'Aku pengen punya studio kreatif sendiri yang bisa buka lapangan kerja.', affectionDelta: 13, moodDelta: 8 },
        { label: 'Biasa aja sih, mending rebahan.', reply: 'Haha iya juga kadang butuh istirahat, cuma agak sayang sore cerah begini.', affectionDelta: -2, moodDelta: 2 },
      ],
    },
    {
      stage: 3,
      title: 'Tahap 3 · Kencan Pertama',
      prompt: 'Makasih ya selalu nemenin aku. Jujur... aku nyaman banget tiap ngobrol sama kamu.',
      choices: [
        { label: 'Aku juga nyaman. Mau kencan di Kopi Nusantara?', reply: 'Aku mau banget! Senang rasanya hubungan kita makin dekat.', affectionDelta: 18, moodDelta: 14, cashCost: 120_000 },
        { label: 'Kamu bikin semangat kerjaku naik terus!', reply: 'Aduh bisa aja! Kita saling dukung ya biar sama-sama sukses.', affectionDelta: 14, moodDelta: 10 },
        { label: 'Temenan biasa aja dulu kali ya.', reply: 'Oh... iya nggak apa-apa, kita santai aja dulu.', affectionDelta: -8, moodDelta: -5 },
      ],
    },
    {
      stage: 4,
      title: 'Tahap 4 · Serius & Komitmen',
      prompt: 'Kamu udah kerja keras banget buat masa depan. Menurutmu... kita siap ke jenjang serius?',
      choices: [
        { label: 'Aku siap bangun masa depan bareng kamu!', reply: 'Jujur aku terharu. Kalau tabunganmu sudah siap, ayo kita resmikan!', affectionDelta: 18, moodDelta: 15 },
        { label: 'Yuk kita nabung bareng untuk rumah impian.', reply: 'Setuju banget! Rumah kecil yang hangat jauh lebih berharga.', affectionDelta: 14, moodDelta: 12 },
        { label: 'Nanti dulu ya, aku masih ragu.', reply: 'Aku ngerti kok, tapi jangan gantung perasaan aku terlalu lama ya.', affectionDelta: -10, moodDelta: -6 },
      ],
    },
    {
      stage: 5,
      title: 'Tahap 5 · Kehidupan Keluarga',
      prompt: 'Sayang, gimana kerjaanmu hari ini? Aku udah siapin teh hangat buat kamu di rumah nanti.',
      choices: [
        { label: 'Makasih sayang, peluk dulu dong!', reply: 'Capekku langsung hilang lihat kamu pulang dengan senyum begini.', affectionDelta: 8, moodDelta: 16, familyMoodDelta: 16 },
        { label: 'Aku mau beliin perlengkapan rumah baru!', reply: 'Wah makin betah deh keluarga kita di rumah. Makasih ya!', affectionDelta: 6, moodDelta: 12, familyMoodDelta: 14, cashCost: 150_000 },
        { label: 'Lagi capek banget, ngobrol nanti aja.', reply: 'Iya istirahat dulu ya... kabari kalau butuh bantuan apa pun.', affectionDelta: -2, moodDelta: -3, familyMoodDelta: -8 },
      ],
    },
  ],
  dina: [
    {
      stage: 1,
      title: 'Tahap 1 · Perkenalan',
      prompt: 'Hai! Lagi istirahat nih habis racik kopi. Kamu tim kopi susu gula aren atau kopi hitam?',
      choices: [
        { label: 'Kopi susu gula aren dong, kayak senyummu!', reply: 'Waduh baru kenal udah gombal aja! Tapi lucu kok, salam kenal ya.', affectionDelta: 16, moodDelta: 12 },
        { label: 'Kopi hitam pahit biar semangat kerja.', reply: 'Wah selera klasik! Mantap, orang pekerja keras biasanya suka tuh.', affectionDelta: 12, moodDelta: 8 },
        { label: 'Nggak suka kopi, bikin pusing.', reply: 'Yaah sayang banget, padahal kopi lokal Nusantara enak-enak lho.', affectionDelta: -5, moodDelta: -2 },
      ],
    },
    {
      stage: 2,
      title: 'Tahap 2 · Ngobrol Santai',
      prompt: 'Suatu hari aku pengen buka kedai kopi sendiri. Menurut kamu lokasi strategisnya di mana?',
      choices: [
        { label: 'Dekat kampus & ruko, pasti ramai tiap sore!', reply: 'Pinter banget idemu! Kapan-kapan bantu aku bikin konsepnya ya.', affectionDelta: 17, moodDelta: 10 },
        { label: 'Nanti aku dukung dan jadi pelanggan setiamu!', reply: 'Asik! Diskon spesial deh khusus buat kamu.', affectionDelta: 13, moodDelta: 9 },
        { label: 'Persaingan kafe sekarang ketat banget lho.', reply: 'Bener sih, tapi kalau nggak dicoba kapan majunya?', affectionDelta: -3, moodDelta: -2 },
      ],
    },
    {
      stage: 3,
      title: 'Tahap 3 · Kencan Pertama',
      prompt: 'Lucu ya, dulu cuma kenalan di taman. Sekarang tiap hari aku nungguin kabar dari kamu.',
      choices: [
        { label: 'Aku traktir roti bakar coklat kesukaanmu yuk!', reply: 'Yes! Kamu perhatian banget, bikin hatiku makin luluh.', affectionDelta: 19, moodDelta: 15, cashCost: 100_000 },
        { label: 'Aku juga selalu mikirin kamu waktu kerja.', reply: 'Aduh manis banget! Semoga kita terus bareng ya.', affectionDelta: 15, moodDelta: 12 },
        { label: 'Oh gitu ya, aku biasa aja sih.', reply: 'Hmm oke deh... mungkin cuma perasaanku aja.', affectionDelta: -10, moodDelta: -6 },
      ],
    },
    {
      stage: 4,
      title: 'Tahap 4 · Serius & Komitmen',
      prompt: 'Kalau kita nikah nanti, kamu mau kita tetap ngejar usaha bareng-bareng nggak?',
      choices: [
        { label: 'Pasti! Kita jadi pasangan CEO paling kompak!', reply: 'Yes! Mimpi terbesarku itu punya partner hidup sekaligus bisnis.', affectionDelta: 18, moodDelta: 15 },
        { label: 'Yang penting keluarga bahagia dan saling dukung.', reply: 'Kata-katamu adem banget. Aku makin yakin milih kamu.', affectionDelta: 15, moodDelta: 12 },
        { label: 'Kayaknya mending kamu di rumah aja deh.', reply: 'Wah aku masih punya banyak mimpi sendiri, coba dipikir ulang ya.', affectionDelta: -9, moodDelta: -5 },
      ],
    },
    {
      stage: 5,
      title: 'Tahap 5 · Kehidupan Keluarga',
      prompt: 'Pagi sayang! Kopi hangat spesial udah jadi nih. Hari ini mau fokus kerja atau usaha?',
      choices: [
        { label: 'Dua-duanya, demi masa depan keluarga kita!', reply: 'Semangat terus ya! Aku selalu bangga punya kamu.', affectionDelta: 8, moodDelta: 16, familyMoodDelta: 16 },
        { label: 'Nanti malam kita ajak keluarga makan di luar!', reply: 'Yeay! Pasti seru banget kumpul sambil cerita-cerita.', affectionDelta: 10, moodDelta: 14, familyMoodDelta: 18, cashCost: 180_000 },
        { label: 'Nggak usah repot bikin kopi deh.', reply: 'Oh ya udah... padahal aku bikinnya pakai penuh sayang lho.', affectionDelta: -2, moodDelta: -2, familyMoodDelta: -7 },
      ],
    },
  ],
  budi: [
    {
      stage: 1,
      title: 'Tahap 1 · Perkenalan',
      prompt: 'Halo bro/sis! Lagi santai di Taman Kota nih habis debug proyek startup. Kamu kerja di mana?',
      choices: [
        { label: 'Lagi merintis karir menuju CEO! Semangat!', reply: 'Gokil visinya! Suka nih sama orang yang punya ambisi besar.', affectionDelta: 16, moodDelta: 10 },
        { label: 'Masih belajar & kerja keras selangkah demi selangkah.', reply: 'Keren banget proses itu penting. Salam kenal dari aku Budi!', affectionDelta: 13, moodDelta: 8 },
        { label: 'Nggak usah kepo lah.', reply: 'Waduh santai aja kali, cuma mau kenal kok haha.', affectionDelta: -7, moodDelta: -4 },
      ],
    },
    {
      stage: 2,
      title: 'Tahap 2 · Ngobrol Santai',
      prompt: 'Tahu nggak, aku selalu percaya konsistensi ngalahin bakat. Kamu setuju nggak?',
      choices: [
        { label: 'Setuju banget! Kerja keras tiap hari pasti kebayar.', reply: 'Satu frekuensi banget kita! Asyik deh ngobrol sama kamu.', affectionDelta: 16, moodDelta: 10 },
        { label: 'Yuk ngopi tubruk sambil bahas ide bisnis!', reply: 'Gas! Aku traktir gorengannya kalau kamu mau diskusi.', affectionDelta: 14, moodDelta: 12, cashCost: 40_000 },
        { label: 'Menurutku yang penting hoki aja.', reply: 'Haha hoki sih perlu, tapi kalau nggak gerak susah juga.', affectionDelta: -2, moodDelta: 1 },
      ],
    },
    {
      stage: 3,
      title: 'Tahap 3 · Kencan Pertama',
      prompt: 'Boleh jujur nggak? Aku jarang banget bisa cerita sejujur ini sama orang selain kamu.',
      choices: [
        { label: 'Kamu selalu bisa cerita apa pun ke aku!', reply: 'Makasih banget... aku jadi makin sayang sama kepribadianmu.', affectionDelta: 18, moodDelta: 14 },
        { label: 'Sama, kamu bikin hariku jauh lebih ringan.', reply: 'Senang banget dengernya. Jalan bareng lebih sering yuk?', affectionDelta: 16, moodDelta: 12 },
        { label: 'Ya udah sih, aku lagi nggak pengen denger curhat.', reply: 'Oh maaf ya kalau aku ganggu waktumu.', affectionDelta: -10, moodDelta: -5 },
      ],
    },
    {
      stage: 4,
      title: 'Tahap 4 · Serius & Komitmen',
      prompt: 'Aku serius pengen jaga kamu dan bangun rumah tangga yang solid. Kamu mau jalan bareng selamanya?',
      choices: [
        { label: 'Aku mau! Kita hadapi susah senang bersama.', reply: 'Mantap! Kalau tabungan sudah cukup, langsung lamar ya!', affectionDelta: 19, moodDelta: 16 },
        { label: 'Ayo kita matangkan finansial & komitmen bareng.', reply: 'Dewasa banget cara pikirmu. Itu yang bikin aku makin yakin.', affectionDelta: 15, moodDelta: 12 },
        { label: 'Aku belum siap berkomitmen sekarang.', reply: 'Oke, aku hargai keputusanmu. Kita pelan-pelan aja.', affectionDelta: -9, moodDelta: -5 },
      ],
    },
    {
      stage: 5,
      title: 'Tahap 5 · Kehidupan Keluarga',
      prompt: 'Hari ini aku selesaiin kerjaan lebih awal biar bisa bantu beresin rumah bareng kamu.',
      choices: [
        { label: 'Kamu pasangan terbaik, makasih banyak ya!', reply: 'Sama-sama! Keluarga kita selalu nomor satu buatku.', affectionDelta: 10, moodDelta: 16, familyMoodDelta: 18 },
        { label: 'Ayo pesan martabak spesial buat malam ini!', reply: 'Asik! Suasana rumah langsung makin hangat nih.', affectionDelta: 8, moodDelta: 14, familyMoodDelta: 15, cashCost: 100_000 },
        { label: 'Terserah deh, aku lagi fokus sendiri.', reply: 'Iya baiklah, aku tunggu di ruang tamu ya.', affectionDelta: -3, moodDelta: -2, familyMoodDelta: -8 },
      ],
    },
  ],
  raka: [
    {
      stage: 1,
      title: 'Tahap 1 · Perkenalan',
      prompt: 'Selamat sore. Saya Raka, dosen muda ekonomi. Senang melihat anak muda rajin di kota ini.',
      choices: [
        { label: 'Salam kenal Pak Raka! Boleh minta tips keuangan?', reply: 'Panggil Raka saja biar santai. Tentu, prinsip pertama: pisahkan aset & gaya hidup.', affectionDelta: 15, moodDelta: 10 },
        { label: 'Wah keren! Pasti seru diskusi soal investasi.', reply: 'Betul sekali, jarang ada yang seantusias kamu soal ekonomi.', affectionDelta: 14, moodDelta: 9 },
        { label: 'Teori kampus biasanya beda sama lapangan.', reply: 'Pandangan menarik, justru keduanya saling melengkapi kok.', affectionDelta: -3, moodDelta: -1 },
      ],
    },
    {
      stage: 2,
      title: 'Tahap 2 · Ngobrol Santai',
      prompt: 'Menurutmu, ukuran sukses yang sejati itu kekayaan materi atau ketenangan keluarga?',
      choices: [
        { label: 'Keduanya penting: ekonomi kuat, keluarga hangat.', reply: 'Jawaban yang sangat bijak! Pola pikir seorang pemimpin sejati.', affectionDelta: 18, moodDelta: 11 },
        { label: 'Keluarga bahagia dulu, uang bisa dicari bersama.', reply: 'Saya setuju, rumah yang tenang adalah sumber energi terbaik.', affectionDelta: 14, moodDelta: 12 },
        { label: 'Uang adalah segalanya, titik.', reply: 'Kekayaan memang penting, tapi jangan sampai hati terasa kosong.', affectionDelta: -5, moodDelta: -3 },
      ],
    },
    {
      stage: 3,
      title: 'Tahap 3 · Kencan Pertama',
      prompt: 'Terus terang, ngobrol denganmu membuat saya lupa waktu. Maukah kita makan malam santai?',
      choices: [
        { label: 'Dengan senang hati! Aku juga nyaman di dekatmu.', reply: 'Terima kasih. Kamu membawa kehangatan baru dalam hidup saya.', affectionDelta: 18, moodDelta: 15 },
        { label: 'Boleh! Biar aku yang traktir teh hangat & makan malam.', reply: 'Wah sangat sopan, rasanya saya beruntung mengenalmu.', affectionDelta: 16, moodDelta: 12, cashCost: 150_000 },
        { label: 'Sepertinya aku lebih nyaman jadi teman diskusi saja.', reply: 'Saya mengerti dan menghormati batasanmu.', affectionDelta: -9, moodDelta: -5 },
      ],
    },
    {
      stage: 4,
      title: 'Tahap 4 · Serius & Komitmen',
      prompt: 'Saya sudah memikirkan masa depan dengan matang. Saya ingin membangun rumah tangga bersamamu.',
      choices: [
        { label: 'Aku siap menjadi pendamping hidupmu, Raka!', reply: 'Hati saya lega dan bahagia sekali. Mari kita rencanakan pernikahan kita.', affectionDelta: 19, moodDelta: 16 },
        { label: 'Ayo kita susun tabungan & visi keluarga bersama.', reply: 'Sempurna. Dengan visi yang sama, keluarga kita akan sangat kokoh.', affectionDelta: 15, moodDelta: 13 },
        { label: 'Saya rasa kita terlalu terburu-buru.', reply: 'Tidak masalah, saya siap menunggu sampai kamu benar-benar yakin.', affectionDelta: -8, moodDelta: -4 },
      ],
    },
    {
      stage: 5,
      title: 'Tahap 5 · Kehidupan Keluarga',
      prompt: 'Bagaimana harimu? Jangan lupa, tanggung jawab terbesar kita adalah saling menjaga kebahagiaan.',
      choices: [
        { label: 'Hari ini lancar berkat doamu! Makasih ya.', reply: 'Syukurlah, saya selalu mendoakan langkahmu setiap hari.', affectionDelta: 8, moodDelta: 16, familyMoodDelta: 16 },
        { label: 'Aku sudah sisihkan rezeki untuk liburan keluarga!', reply: 'Luar biasa, ini akan jadi kenangan indah bagi keluarga kita.', affectionDelta: 9, moodDelta: 15, familyMoodDelta: 18, cashCost: 200_000 },
        { label: 'Aku lagi terlalu sibuk mikir kerjaan.', reply: 'Baiklah, tetap jaga kesehatan ya. Saya ada jika kamu perlu cerita.', affectionDelta: -2, moodDelta: -2, familyMoodDelta: -6 },
      ],
    },
  ],
};

export const STORY_MISSIONS: StoryMission[] = [
  { id: 'm1_path', chapter: 1, title: 'Langkah Pertama Lulusan SMA/SMK', description: 'Tentukan pilihan awal hidupmu: lanjut Kuliah atau langsung Mencari Kerja.', rewardCash: 500_000, isComplete: (s) => s.lifePath !== 'undecided' },
  { id: 'm2_first_shift', chapter: 1, title: 'Keringat Pertama', description: 'Selesaikan minimal 1 shift kerja atau kelas kuliah pertama.', rewardCash: 750_000, isComplete: (s) => s.shiftsCompleted >= 1 || s.studyProgress >= 25 || educationRank(s.education) >= 1 },
  { id: 'm3_savings', chapter: 2, title: 'Tabungan Mandiri', description: 'Kumpulkan uang tunai minimal Rp 5.000.000 dari kerja kerasmu.', rewardCash: 1_500_000, isComplete: (s) => s.cash >= 5_000_000 || s.totalEarned >= 5_000_000 },
  { id: 'm4_vehicle', chapter: 2, title: 'Punya Kendaraan Sendiri', description: 'Beli kendaraan pertamamu di Dealer & Elektronik.', rewardCash: 2_000_000, isComplete: (s) => s.ownedAssets.some((id) => ASSETS_CATALOG.find((a) => a.id === id)?.category === 'kendaraan') },
  { id: 'm5_house2', chapter: 3, title: 'Keluar dari Kontrakan', description: 'Upgrade Kontrakan 3 Petak minimal ke Rumah Sederhana (Level 2).', rewardCash: 5_000_000, isComplete: (s) => s.houseLevel >= 2 },
  { id: 'm6_business', chapter: 4, title: 'Pengusaha Muda', description: 'Buka minimal 1 usaha sendiri di Pusat Bisnis & Ruko.', rewardCash: 7_500_000, isComplete: (s) => s.ownedBusinesses.length >= 1 },
  { id: 'm7_marriage', chapter: 5, title: 'Membangun Keluarga', description: 'Kenali pasangan di Taman Kota hingga menikah dan berkeluarga.', rewardCash: 15_000_000, isComplete: (s) => s.family.isMarried },
  { id: 'm8_empire', chapter: 6, title: 'Calon CEO Sejati', description: 'Miliki minimal 2 usaha, rumah Level 3+, dan total kekayaan Rp 300.000.000.', rewardCash: 50_000_000, isComplete: (s, netWorth) => s.ownedBusinesses.length >= 2 && s.houseLevel >= 3 && netWorth >= 300_000_000 },
];

export function formatRupiah(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return 'Rp ' + safe.toLocaleString('id-ID');
}

export function formatRupiahShort(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  if (abs >= 1_000) return `${sign}Rp ${Math.round(abs / 1_000)} Rb`;
  return `${sign}Rp ${Math.round(abs)}`;
}

export function formatGameTime(timeOfDay: number): string {
  const clamped = ((timeOfDay % 1) + 1) % 1;
  const totalMinutes = Math.floor(clamped * 24 * 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function calculateNetWorth(save: PlayerSaveData): number {
  const house = HOUSE_TIERS.find((h) => h.level === save.houseLevel) ?? HOUSE_TIERS[0];
  const assetsVal = save.ownedAssets.reduce((sum, id) => {
    const item = ASSETS_CATALOG.find((a) => a.id === id);
    return sum + (item ? item.price : 0);
  }, 0);
  const bizVal = save.ownedBusinesses.reduce((sum, id) => {
    const b = BUSINESSES.find((x) => x.id === id);
    return sum + (b ? b.price : 0);
  }, 0);
  return Math.max(0, Math.round(save.cash + house.value + assetsVal + bizVal));
}

export function calculateDailyPassiveIncome(save: PlayerSaveData): number {
  return save.ownedBusinesses.reduce((sum, id) => {
    const b = BUSINESSES.find((x) => x.id === id);
    return sum + (b ? b.dailyIncome : 0);
  }, 0);
}

export function getJobById(id: string): JobDef {
  return JOBS.find((j) => j.id === id) ?? JOBS[0];
}

export function getAssetById(id: string): AssetItemDef | undefined {
  return ASSETS_CATALOG.find((a) => a.id === id);
}

export function getHouseTier(level: number): HouseTierDef {
  return HOUSE_TIERS.find((h) => h.level === level) ?? HOUSE_TIERS[0];
}

export function createNewPlayerSave(uid: string, playerName: string, appearance: CharacterAppearance): PlayerSaveData {
  return {
    uid,
    playerName: playerName.trim().slice(0, 24) || 'Pemain',
    appearance,
    cash: 1_500_000,
    day: 1,
    timeOfDay: 0.28, // ~06:43 Senin pagi, pas menjelang pengingat kerja 07:00!
    weather: 'sunny',
    lifePath: 'undecided',
    education: 'SMA/SMK',
    studyProgress: 0,
    currentJobId: 'barista',
    shiftPreset: 'pagi',
    attendanceStatus: 'pending',
    remindedDay: 0,
    shiftsCompleted: 0,
    houseLevel: 1,
    needs: { energy: 94, hunger: 86, thirst: 86, hygiene: 92, mood: 85 },
    ownedAssets: [],
    equippedVehicleId: null,
    ownedBusinesses: [],
    family: {
      partnerId: null,
      partnerName: null,
      affection: 0,
      isMarried: false,
      childrenCount: 0,
      familyMood: 80,
    },
    claimedMissions: [],
    totalEarned: 0,
    posX: -24,
    posZ: 14,
    inHouse: false,
  };
}
