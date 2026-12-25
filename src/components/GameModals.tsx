import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Car,
  Check,
  Clock,
  Crown,
  GraduationCap,
  Heart,
  Home,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Play,
  RefreshCw,
  Save,
  Settings,
  ShoppingBag,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ASSETS_CATALOG,
  BUSINESSES,
  calculateDailyPassiveIncome,
  calculateNetWorth,
  educationRank,
  formatGameTime,
  formatRupiah,
  formatRupiahShort,
  getAssetById,
  getEffectiveWorkSchedule,
  getHouseTier,
  getJobById,
  getWeekdayName,
  HOUSE_TIERS,
  JOBS,
  PARTNER_DIALOGUES,
  PARTNERS,
  STORY_MISSIONS,
  TELEPORT_LOCATIONS,
  type DialogueChoice,
  type TeleportLocation,
} from '../game/data';
import {
  ActiveModal,
  AssetCategory,
  CharacterAppearance,
  LeaderboardEntry,
  PlayerSaveData,
  PresencePlayer,
  ShiftPreset,
} from '../game/types';
import { CharacterCreator } from './CharacterCreator';
import { PWAInstallButton } from './PWAInstallButton';

interface GameModalsProps {
  modal: ActiveModal;
  save: PlayerSaveData;
  activePartnerId: string | null;
  foodVenue: 'warteg' | 'cafe';
  remotePlayers: PresencePlayer[];
  leaderboard: LeaderboardEntry[];
  leaderboardLoading: boolean;
  muted: boolean;
  controllerName: string | null;
  onClose: () => void;
  onChoosePath: (path: 'kuliah' | 'kerja') => void;
  onStudyClass: (cost: number, progressGain: number) => void;
  onStartWorkMiniGame: (isWeekendSideJob: boolean) => void;
  onChangeShiftPreset: (preset: ShiftPreset) => void;
  onApplyJob: (jobId: string) => void;
  onUpgradeHouse: () => void;
  onBuyAsset: (assetId: string) => void;
  onEquipVehicle: (assetId: string | null) => void;
  onBuyBusiness: (bizId: string) => void;
  onSaveWardrobe: (appearance: CharacterAppearance) => void;
  onBuyFood: (name: string, cost: number, hunger: number, thirst: number, energy: number, mood: number) => void;
  onPartnerAction: (partnerId: string, action: 'select' | 'talk' | 'gift' | 'marry' | 'child' | 'family_dinner') => void;
  onPartnerDialogueChoice: (partnerId: string, choice: DialogueChoice) => boolean;
  onClaimMission: (missionId: string) => void;
  onTeleport: (loc: TeleportLocation) => void;
  onRefreshLeaderboard: () => void;
  onSendGreeting: (msg: string) => void;
  onToggleMute: () => void;
  onToggleWeather: () => void;
  onSaveNow: () => void;
  onSaveAndExitToMenu: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

const ModalShell: React.FC<{ title: string; subtitle?: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-6">
    <div className={`hud-surface flex max-h-[86vh] w-full flex-col overflow-hidden rounded-3xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
      <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#f7f4ec]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-[#b5cac4]">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#0d2f29] text-[#d3e0dc] transition hover:border-[#f2b84b] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="panel-scroll overflow-y-auto p-5 sm:p-6">{children}</div>
    </div>
  </div>
);

export const GameModals: React.FC<GameModalsProps> = ({
  modal,
  save,
  activePartnerId,
  foodVenue,
  remotePlayers,
  leaderboard,
  leaderboardLoading,
  muted,
  controllerName,
  onClose,
  onChoosePath,
  onStudyClass,
  onStartWorkMiniGame,
  onChangeShiftPreset,
  onApplyJob,
  onUpgradeHouse,
  onBuyAsset,
  onEquipVehicle,
  onBuyBusiness,
  onSaveWardrobe,
  onBuyFood,
  onPartnerAction,
  onPartnerDialogueChoice,
  onClaimMission,
  onTeleport,
  onRefreshLeaderboard,
  onSendGreeting,
  onToggleMute,
  onToggleWeather,
  onSaveNow,
  onSaveAndExitToMenu,
  onOpenSettings,
  onLogout,
}) => {
  const [shopCat, setShopCat] = useState<AssetCategory>('elektronik');
  const [customGreet, setCustomGreet] = useState('');
  const [chatResult, setChatResult] = useState<{
    partnerId: string;
    playerText: string;
    partnerReply: string;
    affectionDelta: number;
    moodDelta: number;
    familyMoodDelta?: number;
    cashCost?: number;
  } | null>(null);

  if (!modal) return null;

  const netWorth = calculateNetWorth(save);
  const passiveIncome = calculateDailyPassiveIncome(save);
  const currentJob = getJobById(save.currentJobId);
  const currentHouse = getHouseTier(save.houseLevel);
  const nextHouse = HOUSE_TIERS.find((h) => h.level === save.houseLevel + 1);

  if (modal === 'game_menu') {
    return (
      <ModalShell
        title="Menu Permainan"
        subtitle={`${save.playerName} · ${getWeekdayName(save.day)}, Hari ${save.day} · ${formatGameTime(save.timeOfDay)}`}
        onClose={onClose}
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onSaveNow}
            className="flex w-full items-center gap-3 rounded-2xl border border-[#f2b84b]/40 bg-[#123d34] px-4 py-3.5 text-left text-sm font-semibold text-[#f7f4ec] transition hover:border-[#f2b84b] hover:bg-[#174d41] cursor-pointer"
          >
            <Save className="h-5 w-5 text-[#f2b84b]" />
            <div>
              <div>Simpan Permainan</div>
              <div className="text-[11px] font-normal text-[#b5cac4]">Simpan progres terbaru ke akun Google kamu</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-[#0b2722] px-4 py-3.5 text-left text-sm font-semibold text-[#f7f4ec] transition hover:border-[#f2b84b] hover:bg-[#113730] cursor-pointer"
          >
            <Play className="h-5 w-5 text-emerald-300" />
            <div>
              <div>Lanjutkan Permainan</div>
              <div className="text-[11px] font-normal text-[#b5cac4]">Kembali beraktivitas di dunia Calon CEO</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onSaveAndExitToMenu}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-[#0b2722] px-4 py-3.5 text-left text-sm font-semibold text-[#f7f4ec] transition hover:border-[#f2b84b] hover:bg-[#113730] cursor-pointer"
          >
            <Home className="h-5 w-5 text-sky-300" />
            <div>
              <div>Simpan dan ke Menu Utama</div>
              <div className="text-[11px] font-normal text-[#b5cac4]">Simpan progres lalu kembali ke beranda awal</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-[#0b2722] px-4 py-3.5 text-left text-sm font-semibold text-[#f7f4ec] transition hover:border-[#f2b84b] hover:bg-[#113730] cursor-pointer"
          >
            <Settings className="h-5 w-5 text-[#c5d6d1]" />
            <div>
              <div>Pengaturan</div>
              <div className="text-[11px] font-normal text-[#b5cac4]">Audio, cuaca, kontrol stik, instal aplikasi &amp; akun</div>
            </div>
          </button>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'wardrobe') {
    return (
      <CharacterCreator
        mode="wardrobe"
        initialName={save.playerName}
        initialAppearance={save.appearance}
        onConfirm={(_n, app) => {
          onSaveWardrobe(app);
          onClose();
        }}
        onCancel={onClose}
      />
    );
  }

  if (modal === 'choice_path') {
    return (
      <ModalShell
        title="Awal Perjalanan: Lulusan SMA/SMK"
        subtitle="Pilih arah awal hidupmu menuju kesuksesan!"
        onClose={onClose}
      >
        <p className="text-sm leading-relaxed text-[#d3e0dc]">
          Kamu baru saja lulus SMA/SMK dan tinggal di <strong>Kontrakan 3 Petak</strong> Desa Sukamaju dengan modal awal{' '}
          <span className="font-mono-num text-[#f2b84b]">{formatRupiah(save.cash)}</span>. Apa langkah pertamamu?
        </p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onChoosePath('kuliah')}
            className="flex flex-col items-start rounded-2xl border border-[#f2b84b]/35 bg-[#0f342d] p-4 text-left transition hover:border-[#f2b84b] cursor-pointer"
          >
            <GraduationCap className="h-7 w-7 text-[#f2b84b]" />
            <div className="mt-2 font-display text-lg font-bold text-[#f7f4ec]">Lanjut Kuliah</div>
            <p className="mt-1 text-xs leading-relaxed text-[#b9cdc7]">
              Raih gelar D3, S1 hingga S2 di Universitas Nusantara untuk membuka karir Manager, Direktur, dan CEO bergaji tinggi.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onChoosePath('kerja')}
            className="flex flex-col items-start rounded-2xl border border-white/15 bg-[#0f342d] p-4 text-left transition hover:border-[#f2b84b] cursor-pointer"
          >
            <Briefcase className="h-7 w-7 text-emerald-300" />
            <div className="mt-2 font-display text-lg font-bold text-[#f7f4ec]">Langsung Bekerja</div>
            <p className="mt-1 text-xs leading-relaxed text-[#b9cdc7]">
              Mulai menghasilkan Rupiah sejak hari pertama dari pekerjaan Barista, Kurir, hingga membuka usaha sendiri lebih cepat.
            </p>
          </button>
        </div>
        <p className="mt-4 text-center text-xs text-[#91aca4]">Tenang saja, nanti kamu tetap bisa kuliah sambil bekerja kapan pun!</p>
      </ModalShell>
    );
  }

  if (modal === 'campus') {
    const isMaxEdu = save.education === 'S2';
    const nextEdu = save.education === 'SMA/SMK' ? 'D3' : save.education === 'D3' ? 'S1' : save.education === 'S1' ? 'S2' : 'Lulus Tertinggi';
    return (
      <ModalShell
        title="Universitas Nusantara"
        subtitle={`Pendidikan saat ini: ${save.education} · Progres menuju ${nextEdu}`}
        onClose={onClose}
      >
        <div className="rounded-2xl border border-white/10 bg-[#0b2722] p-4">
          <div className="flex items-center justify-between text-xs text-[#c5d6d1]">
            <span>Progres SKS ({nextEdu})</span>
            <span className="font-mono-num font-semibold text-[#f2b84b]">{save.studyProgress}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#f2b84b] transition-all" style={{ width: `${save.studyProgress}%` }} />
          </div>
        </div>

        {isMaxEdu ? (
          <div className="mt-4 rounded-2xl border border-[#f2b84b]/40 bg-[#183b32] p-4 text-center text-sm text-[#f7f4ec]">
            Selamat! Kamu sudah mencapai gelar tertinggi <strong>S2 Magister Manajemen</strong>. Siap memimpin perusahaan sebagai CEO!
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onStudyClass(200_000, 25)}
              className="rounded-2xl border border-white/15 bg-[#10332c] p-4 text-left transition hover:border-[#f2b84b] cursor-pointer"
            >
              <div className="font-semibold text-[#f7f4ec]">Kelas Reguler</div>
              <div className="mt-1 text-xs text-[#b5cac4]">+25% progres SKS · -18 Energi</div>
              <div className="mt-2 font-mono-num text-sm font-bold text-[#f2b84b]">{formatRupiah(200_000)}</div>
            </button>
            <button
              type="button"
              onClick={() => onStudyClass(550_000, 50)}
              className="rounded-2xl border border-[#f2b84b]/40 bg-[#123d34] p-4 text-left transition hover:border-[#f2b84b] cursor-pointer"
            >
              <div className="font-semibold text-[#f7f4ec]">Kelas Intensif &amp; Praktikum</div>
              <div className="mt-1 text-xs text-[#b5cac4]">+50% progres SKS · -28 Energi</div>
              <div className="mt-2 font-mono-num text-sm font-bold text-[#f2b84b]">{formatRupiah(550_000)}</div>
            </button>
          </div>
        )}
      </ModalShell>
    );
  }

  if (modal === 'office') {
    const weekday = getWeekdayName(save.day);
    const activePreset = save.shiftPreset || 'pagi';
    const sched = getEffectiveWorkSchedule(currentJob, activePreset, save.day);
    const statusLabel = !sched.isWorkDay
      ? 'Libur Akhir Pekan'
      : save.attendanceStatus === 'present'
        ? 'Sudah Bekerja Hari Ini'
        : save.attendanceStatus === 'absent'
          ? 'Bolos (Lewat Toleransi 15 mnt)'
          : 'Belum Absen Hari Ini';
    const statusColor = !sched.isWorkDay
      ? 'text-emerald-300 bg-emerald-950/60 border-emerald-400/30'
      : save.attendanceStatus === 'present'
        ? 'text-emerald-300 bg-emerald-950/60 border-emerald-400/30'
        : save.attendanceStatus === 'absent'
          ? 'text-red-300 bg-red-950/60 border-red-400/40'
          : 'text-[#f2b84b] bg-[#36280d]/70 border-[#f2b84b]/40';

    const curHour = (((save.timeOfDay % 1) + 1) % 1) * 24;
    const isTooLate = sched.isWorkDay && save.attendanceStatus === 'pending' && curHour > sched.startHour + 0.25;
    const canClockInRegular = sched.isWorkDay && save.attendanceStatus === 'pending' && !isTooLate;

    return (
      <ModalShell
        title="Menara Perkantoran & Karir"
        subtitle={`${weekday}, Hari ${save.day} · ${formatGameTime(save.timeOfDay)} · Total shift: ${save.shiftsCompleted}`}
        onClose={onClose}
        wide
      >
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#f2b84b]/40 bg-[#123d34] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="text-xs text-[#b5cac4]">{currentJob.company}</div>
              <div className="font-display text-lg font-bold text-[#f7f4ec]">{currentJob.title}</div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#d3e0dc]">
                <span>
                  Gaji: <span className="font-mono-num font-bold text-[#f2b84b]">{formatRupiah(currentJob.payPerShift)}</span> / shift
                </span>
                <span className="inline-flex items-center gap-1 text-[#c5d6d1]">
                  <Clock className="h-3.5 w-3.5 text-[#f2b84b]" />
                  {currentJob.schedule.isOffice ? 'Sen–Jum' : 'Jadwal Aktif'} · {sched.label}
                </span>
              </div>
              <div className={`mt-2 inline-block rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${statusColor}`}>
                {statusLabel}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:items-end">
              {sched.isWorkDay ? (
                <button
                  type="button"
                  disabled={!canClockInRegular}
                  onClick={() => onStartWorkMiniGame(false)}
                  className={`rounded-xl px-5 py-3 text-sm font-bold transition whitespace-nowrap ${
                    canClockInRegular
                      ? 'bg-[#f2b84b] text-[#081d1a] hover:bg-[#f6ca73] cursor-pointer'
                      : 'bg-white/10 text-[#86a199] cursor-not-allowed'
                  }`}
                >
                  {save.attendanceStatus === 'present'
                    ? 'Shift Selesai'
                    : save.attendanceStatus === 'absent' || isTooLate
                      ? 'Terkunci (Bolos)'
                      : 'Absen & Mini-Game Kerja'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={save.attendanceStatus === 'present'}
                  onClick={() => onStartWorkMiniGame(true)}
                  className={`rounded-xl px-5 py-3 text-sm font-bold transition whitespace-nowrap ${
                    save.attendanceStatus !== 'present'
                      ? 'bg-emerald-400 text-[#081d1a] hover:bg-emerald-300 cursor-pointer'
                      : 'bg-white/10 text-[#86a199] cursor-not-allowed'
                  }`}
                >
                  {save.attendanceStatus === 'present' ? 'Sampingan Selesai' : 'Kerja Sampingan Akhir Pekan'}
                </button>
              )}
              <span className="text-[10px] text-[#b5cac4]">
                {sched.isWorkDay
                  ? 'Pengingat 1 jam sebelum mulai · Toleransi telat 15 menit'
                  : 'Sabtu & Minggu libur kantor, ambil sampingan (+Bonus)'}
              </span>
            </div>
          </div>

          {currentJob.schedule.allowShiftChoice && (
            <div className="border-t border-white/10 pt-3">
              <div className="mb-2 text-[11px] font-semibold text-[#c5d6d1]">Pilihan Jam Kerja / Shift</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {([
                  { id: 'pagi', label: 'Pagi', sub: currentJob.schedule.isOffice ? 'Sen–Jum · 08:00–17:00' : 'Sen–Sab · 08:00–16:00' },
                  { id: 'siang', label: 'Siang', sub: '13:00–21:00' },
                  { id: 'weekend', label: 'Akhir Pekan', sub: 'Sel–Kam, Sab–Min · 09:00–17:00' },
                ] as { id: ShiftPreset; label: string; sub: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeShiftPreset(opt.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                      activePreset === opt.id
                        ? 'border-[#f2b84b] bg-[#f2b84b]/15 text-[#f2b84b]'
                        : 'border-white/10 bg-[#092420] text-[#c5d6d1] hover:border-white/30'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className="text-[10px] opacity-80">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <h3 className="mb-2.5 text-xs font-semibold text-[#b5cac4]">Jenjang Karir Tersedia</h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {JOBS.map((job) => {
            const isActive = job.id === save.currentJobId;
            const unlocked =
              educationRank(save.education) >= educationRank(job.educationReq) &&
              save.shiftsCompleted >= job.minShiftsCompleted;
            return (
              <div
                key={job.id}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                  isActive
                    ? 'border-[#f2b84b] bg-[#143d35]'
                    : 'border-white/10 bg-[#0b2722]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-[#f7f4ec]">{job.title}</div>
                    <span className="font-mono-num text-xs font-bold text-[#f2b84b] whitespace-nowrap">
                      {formatRupiahShort(job.payPerShift)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9cb5ae]">{job.company} · {job.schedule.label}</div>
                  <div className="mt-1.5 text-[11px] text-[#c5d6d1]">
                    Syarat: {job.educationReq} · {job.minShiftsCompleted} shift
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isActive || !unlocked}
                  onClick={() => onApplyJob(job.id)}
                  className={`mt-3 w-full rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#f2b84b]/20 text-[#f2b84b] cursor-default'
                      : unlocked
                        ? 'bg-[#1a5247] text-[#f7f4ec] hover:bg-[#22695b]'
                        : 'bg-white/5 text-[#7a948c] cursor-not-allowed'
                  }`}
                >
                  {isActive ? 'Sedang Dijabat' : unlocked ? 'Pindah / Naik Jabatan' : 'Belum Memenuhi Syarat'}
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'house_upgrade') {
    return (
      <ModalShell
        title="Renovasi & Upgrade Rumah"
        subtitle={`Saat ini: ${currentHouse.name} (Level ${currentHouse.level}/5)`}
        onClose={onClose}
      >
        <div className="space-y-3">
          {HOUSE_TIERS.map((tier) => {
            const owned = save.houseLevel >= tier.level;
            const isNext = nextHouse?.level === tier.level;
            return (
              <div
                key={tier.level}
                className={`rounded-2xl border p-4 ${
                  tier.level === save.houseLevel
                    ? 'border-[#f2b84b] bg-[#143d35]'
                    : 'border-white/10 bg-[#0b2722]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-[#f7f4ec]">
                      Level {tier.level} · {tier.name}
                    </div>
                    <div className="text-xs text-[#b5cac4]">{tier.subtitle}</div>
                  </div>
                  {owned && <span className="text-xs font-semibold text-emerald-300">Dimiliki</span>}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#c5d6d1]">
                  {tier.features.map((f) => (
                    <span key={f}>· {f}</span>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#9cb5ae]">Nilai Aset: <strong className="font-mono-num text-[#f7f4ec]">{formatRupiah(tier.value)}</strong></span>
                  {isNext && (
                    <button
                      type="button"
                      onClick={onUpgradeHouse}
                      className="rounded-xl bg-[#f2b84b] px-4 py-2 font-mono-num text-xs font-bold text-[#081d1a] hover:bg-[#f6ca73] cursor-pointer"
                    >
                      Upgrade ({formatRupiahShort(tier.upgradeCost)})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'shop') {
    const items = ASSETS_CATALOG.filter((a) => a.category === shopCat);
    return (
      <ModalShell
        title="Dealer & Toko Elektronik"
        subtitle={`Saldo tunai: ${formatRupiah(save.cash)}`}
        onClose={onClose}
        wide
      >
        <div className="mb-4 flex gap-2 rounded-xl bg-[#071c19] p-1">
          {([
            { id: 'elektronik', label: 'Elektronik' },
            { id: 'kendaraan', label: 'Kendaraan' },
            { id: 'barang', label: 'Barang & Emas' },
          ] as { id: AssetCategory; label: string }[]).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setShopCat(t.id)}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                shopCat === t.id ? 'bg-[#f2b84b] text-[#081d1a]' : 'text-[#c5d6d1] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((item) => {
            const owned = save.ownedAssets.includes(item.id);
            const equipped = save.equippedVehicleId === item.id;
            return (
              <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0b2722] p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-[#f7f4ec]">{item.name}</div>
                    <span className="font-mono-num text-xs font-bold text-[#f2b84b] whitespace-nowrap">
                      {formatRupiah(item.price)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#b5cac4]">{item.description}</p>
                  <div className="mt-2 text-[11px] text-emerald-300">
                    +{item.moodBonus} Mood{item.speedBonus ? ` · Kecepatan ${Math.round(item.speedBonus * 100)}%` : ''}
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  {owned ? (
                    item.category === 'kendaraan' ? (
                      <button
                        type="button"
                        onClick={() => onEquipVehicle(equipped ? null : item.id)}
                        className={`w-full rounded-xl py-2 text-xs font-semibold cursor-pointer ${
                          equipped ? 'bg-[#f2b84b] text-[#081d1a]' : 'bg-[#1a5247] text-[#f7f4ec]'
                        }`}
                      >
                        {equipped ? 'Sedang Dipakai' : 'Gunakan Kendaraan'}
                      </button>
                    ) : (
                      <div className="flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-950/60 py-2 text-xs font-semibold text-emerald-300">
                        <Check className="h-3.5 w-3.5" /> Tersimpan di Rumah
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBuyAsset(item.id)}
                      className="w-full rounded-xl bg-[#f2b84b] py-2 text-xs font-bold text-[#081d1a] transition hover:bg-[#f6ca73] cursor-pointer"
                    >
                      Beli Aset
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'business') {
    return (
      <ModalShell
        title="Pusat Bisnis & Usaha"
        subtitle={`Pendapatan pasif harian: ${formatRupiah(passiveIncome)} / hari`}
        onClose={onClose}
        wide
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {BUSINESSES.map((biz) => {
            const owned = save.ownedBusinesses.includes(biz.id);
            return (
              <div key={biz.id} className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0b2722] p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-medium text-[#f2b84b]">{biz.category}</div>
                      <div className="font-display font-bold text-[#f7f4ec]">{biz.name}</div>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-[#b5cac4]">{biz.description}</p>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="text-[#9cb5ae]">Modal</span>
                    <span className="font-mono-num font-bold text-[#f7f4ec]">{formatRupiah(biz.price)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-[#9cb5ae]">Omzet / hari</span>
                    <span className="font-mono-num font-bold text-emerald-300">+{formatRupiah(biz.dailyIncome)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={owned}
                  onClick={() => onBuyBusiness(biz.id)}
                  className={`mt-3 w-full rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                    owned
                      ? 'bg-emerald-950/60 text-emerald-300 cursor-default'
                      : 'bg-[#f2b84b] text-[#081d1a] hover:bg-[#f6ca73]'
                  }`}
                >
                  {owned ? 'Usaha Sudah Beroperasi' : 'Buka Usaha Sekarang'}
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'food_store') {
    const isWarteg = foodVenue === 'warteg';
    const menu = isWarteg
      ? [
          { name: 'Nasi Telur & Orek', cost: 18_000, hunger: 32, thirst: 0, energy: 10, mood: 6 },
          { name: 'Nasi Rendang Lengkap', cost: 32_000, hunger: 55, thirst: 5, energy: 18, mood: 14 },
          { name: 'Es Teh Manis', cost: 6_000, hunger: 0, thirst: 45, energy: 6, mood: 6 },
          { name: 'Air Mineral & Gorengan', cost: 12_000, hunger: 16, thirst: 35, energy: 8, mood: 8 },
        ]
      : [
          { name: 'Kopi Susu Gula Aren', cost: 28_000, hunger: 5, thirst: 38, energy: 26, mood: 18 },
          { name: 'Roti Bakar Coklat Keju', cost: 35_000, hunger: 38, thirst: 0, energy: 14, mood: 15 },
          { name: 'Matcha Latte & Croissant', cost: 52_000, hunger: 28, thirst: 35, energy: 22, mood: 25 },
        ];
    return (
      <ModalShell
        title={isWarteg ? 'Warteg Barokah' : 'Kafe Kopi Nusantara'}
        subtitle={`Saldo: ${formatRupiah(save.cash)}`}
        onClose={onClose}
      >
        <div className="space-y-2.5">
          {menu.map((m) => (
            <button
              key={m.name}
              type="button"
              onClick={() => onBuyFood(m.name, m.cost, m.hunger, m.thirst, m.energy, m.mood)}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#0b2722] p-4 text-left transition hover:border-[#f2b84b] cursor-pointer"
            >
              <div>
                <div className="font-semibold text-[#f7f4ec]">{m.name}</div>
                <div className="mt-0.5 text-[11px] text-[#b5cac4]">
                  {m.hunger > 0 && `+${m.hunger} Lapar `}
                  {m.thirst > 0 && `+${m.thirst} Haus `}
                  {m.energy > 0 && `+${m.energy} Energi `}
                  {m.mood > 0 && `+${m.mood} Mood`}
                </div>
              </div>
              <span className="font-mono-num text-sm font-bold text-[#f2b84b]">{formatRupiah(m.cost)}</span>
            </button>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'partner') {
    const partner = PARTNERS.find((p) => p.id === (activePartnerId || save.family.partnerId)) || PARTNERS[0];
    const isMyPartner = save.family.partnerId === partner.id;
    const affection = isMyPartner ? save.family.affection : 0;
    const isMarriedHere = save.family.isMarried && isMyPartner;

    const stages = PARTNER_DIALOGUES[partner.id] || PARTNER_DIALOGUES.rina;
    const stageIdx = isMarriedHere
      ? 4
      : affection >= 75
        ? 3
        : affection >= 50
          ? 2
          : affection >= 25
            ? 1
            : 0;
    const currentStage = stages[stageIdx] || stages[0];
    const activeReply = chatResult && chatResult.partnerId === partner.id ? chatResult : null;

    const handlePickChoice = (choice: DialogueChoice) => {
      const ok = onPartnerDialogueChoice(partner.id, choice);
      if (ok) {
        setChatResult({
          partnerId: partner.id,
          playerText: choice.label,
          partnerReply: choice.reply,
          affectionDelta: choice.affectionDelta,
          moodDelta: choice.moodDelta,
          familyMoodDelta: choice.familyMoodDelta,
          cashCost: choice.cashCost,
        });
      }
    };

    return (
      <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-end p-2.5 sm:p-5">
        <div className="hud-surface pointer-events-auto mx-auto flex max-h-[68vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-rose-300/35 shadow-2xl">
          {/* Header with partner info & switcher */}
          <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Heart className="h-4 w-4 shrink-0 text-rose-400" />
                <span className="font-display text-base font-bold text-[#f7f4ec] sm:text-lg">{partner.name}</span>
                <span className="rounded-lg border border-rose-300/35 bg-rose-950/60 px-2 py-0.5 text-[10px] font-semibold text-rose-200">
                  {currentStage.title}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-3 text-[11px] text-[#c5d6d1]">
                <span className="truncate">{partner.role}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-rose-400 transition-all" style={{ width: `${affection}%` }} />
                  </div>
                  <span className="font-mono-num font-bold text-rose-300">{affection}%</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setChatResult(null);
                onClose();
              }}
              aria-label="Tutup"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#0d2f29] text-[#d3e0dc] transition hover:border-[#f2b84b] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="panel-scroll overflow-y-auto px-4 py-3.5 sm:px-5">
            {/* Partner Switcher (if not yet married) */}
            {!save.family.isMarried && (
              <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
                {PARTNERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setChatResult(null);
                      onPartnerAction(p.id, 'select');
                    }}
                    className={`rounded-xl border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                      partner.id === p.id
                        ? 'border-[#f2b84b] bg-[#f2b84b]/20 text-[#f2b84b]'
                        : 'border-white/15 bg-[#0b2722] text-[#c5d6d1] hover:border-white/30'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}

            {/* Married Family Summary */}
            {isMarriedHere && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-[#0e322b] px-3 py-2 text-[11px] text-[#d3e0dc]">
                <span>
                  Anak: <strong>{save.family.childrenCount}/4</strong> · Kebahagiaan Keluarga:{' '}
                  <strong className="text-emerald-300">{save.family.familyMood}%</strong>
                </span>
                <span className="font-mono-num text-[#f2b84b]">
                  Biaya harian: {formatRupiahShort(180_000 + save.family.childrenCount * 150_000)}
                </span>
              </div>
            )}

            {/* Staged Dialogue Bubble & Choices */}
            {!activeReply ? (
              <div className="space-y-2.5">
                <div className="rounded-2xl rounded-tl-md border border-rose-300/30 bg-[#2a1921]/95 px-4 py-3 text-sm leading-relaxed text-[#f7f4ec]">
                  <div className="mb-0.5 text-[10px] font-semibold text-rose-300">{partner.name}</div>
                  “{currentStage.prompt}”
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-[#b5cac4]">Pilih jawabanmu:</div>
                  {currentStage.choices.map((choice, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePickChoice(choice)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0d2e28] px-3.5 py-2.5 text-left text-xs font-medium text-[#f7f4ec] transition hover:border-[#f2b84b] hover:bg-[#134239] cursor-pointer"
                    >
                      <span>{choice.label}</span>
                      {choice.cashCost ? (
                        <span className="shrink-0 rounded-lg bg-[#f2b84b]/20 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#f2b84b]">
                          {formatRupiahShort(choice.cashCost)}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md border border-[#f2b84b]/35 bg-[#153e35] px-3.5 py-2 text-xs text-[#f7f4ec]">
                  <div className="mb-0.5 text-[10px] font-semibold text-[#f2b84b]">Kamu</div>
                  “{activeReply.playerText}”
                </div>

                <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-rose-300/35 bg-[#2a1921] px-4 py-2.5 text-sm leading-relaxed text-[#f7f4ec]">
                  <div className="mb-0.5 text-[10px] font-semibold text-rose-300">{partner.name}</div>
                  “{activeReply.partnerReply}”
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  <span
                    className={`rounded-lg px-2 py-0.5 ${
                      activeReply.affectionDelta >= 0 ? 'bg-rose-950/70 text-rose-300' : 'bg-red-950/70 text-red-300'
                    }`}
                  >
                    {activeReply.affectionDelta >= 0 ? `+${activeReply.affectionDelta}%` : `${activeReply.affectionDelta}%`} Keakraban
                  </span>
                  <span
                    className={`rounded-lg px-2 py-0.5 ${
                      activeReply.moodDelta >= 0 ? 'bg-emerald-950/70 text-emerald-300' : 'bg-red-950/70 text-red-300'
                    }`}
                  >
                    {activeReply.moodDelta >= 0 ? `+${activeReply.moodDelta}` : activeReply.moodDelta} Mood
                  </span>
                  {activeReply.familyMoodDelta ? (
                    <span className="rounded-lg bg-sky-950/70 px-2 py-0.5 text-sky-300">
                      {activeReply.familyMoodDelta >= 0 ? `+${activeReply.familyMoodDelta}` : activeReply.familyMoodDelta} Harmoni
                    </span>
                  ) : null}
                  {activeReply.cashCost ? (
                    <span className="rounded-lg bg-amber-950/70 px-2 py-0.5 font-mono-num text-[#f2b84b]">
                      -{formatRupiahShort(activeReply.cashCost)}
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setChatResult(null)}
                  className="w-full rounded-xl bg-[#f2b84b] py-2.5 text-xs font-bold text-[#081d1a] transition hover:bg-[#f6ca73] cursor-pointer"
                >
                  Lanjut Obrolan
                </button>
              </div>
            )}

            {/* Relationship Action Buttons */}
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onPartnerAction(partner.id, 'gift')}
                className="rounded-xl border border-rose-300/35 bg-[#3d1c27] py-2.5 text-xs font-semibold text-rose-100 hover:border-rose-300 cursor-pointer"
              >
                Beri {partner.favoriteGift} ({formatRupiahShort(partner.giftCost)})
              </button>
              {!save.family.isMarried ? (
                <button
                  type="button"
                  disabled={affection < 80}
                  onClick={() => onPartnerAction(partner.id, 'marry')}
                  className={`rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                    affection >= 80
                      ? 'bg-[#f2b84b] text-[#081d1a] hover:bg-[#f6ca73]'
                      : 'bg-white/10 text-[#869f98] cursor-not-allowed'
                  }`}
                >
                  {affection >= 80 ? 'Lamar & Menikah (Rp 10 Jt)' : 'Menikah (Butuh ≥ 80%)'}
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onPartnerAction(partner.id, 'family_dinner')}
                    className="flex-1 rounded-xl bg-[#f2b84b] py-2.5 text-[11px] font-bold text-[#081d1a] cursor-pointer"
                  >
                    Makan Bersama
                  </button>
                  <button
                    type="button"
                    disabled={save.family.childrenCount >= 4}
                    onClick={() => onPartnerAction(partner.id, 'child')}
                    className="flex-1 rounded-xl border border-[#f2b84b]/40 bg-[#143d35] py-2.5 text-[11px] font-semibold text-[#f7f4ec] disabled:opacity-40 cursor-pointer"
                  >
                    +Anak ({save.family.childrenCount}/4)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal === 'inventory') {
    const owned = save.ownedAssets.map((id) => getAssetById(id)).filter(Boolean);
    return (
      <ModalShell
        title="Tas & Aset Tersimpan"
        subtitle={`Total Kekayaan: ${formatRupiah(netWorth)}`}
        onClose={onClose}
      >
        <div className="mb-4 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-2xl border border-white/10 bg-[#0b2722] p-3">
            <div className="text-[#9cb5ae]">Uang Tunai</div>
            <div className="mt-1 font-mono-num text-sm font-bold text-[#f2b84b]">{formatRupiah(save.cash)}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0b2722] p-3">
            <div className="text-[#9cb5ae]">Nilai Rumah ({currentHouse.name})</div>
            <div className="mt-1 font-mono-num text-sm font-bold text-[#f7f4ec]">{formatRupiah(currentHouse.value)}</div>
          </div>
        </div>

        {owned.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0b2722] p-6 text-center text-sm text-[#9cb5ae]">
            Belum ada aset yang dibeli. Kunjungi <strong>Dealer &amp; Elektronik</strong> di kota!
          </div>
        ) : (
          <div className="space-y-2.5">
            {owned.map((item) => {
              if (!item) return null;
              const isVeh = item.category === 'kendaraan';
              const equipped = save.equippedVehicleId === item.id;
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b2722] p-3.5">
                  <div className="flex items-center gap-3">
                    {isVeh ? <Car className="h-5 w-5 text-[#f2b84b]" /> : item.category === 'elektronik' ? <Package className="h-5 w-5 text-sky-300" /> : <ShoppingBag className="h-5 w-5 text-emerald-300" />}
                    <div>
                      <div className="text-sm font-semibold text-[#f7f4ec]">{item.name}</div>
                      <div className="font-mono-num text-[11px] text-[#9cb5ae]">{formatRupiah(item.price)}</div>
                    </div>
                  </div>
                  {isVeh && (
                    <button
                      type="button"
                      onClick={() => onEquipVehicle(equipped ? null : item.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        equipped ? 'bg-[#f2b84b] text-[#081d1a]' : 'bg-[#1a5247] text-[#f7f4ec]'
                      }`}
                    >
                      {equipped ? 'Dipakai' : 'Pakai'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ModalShell>
    );
  }

  if (modal === 'missions') {
    return (
      <ModalShell
        title="Alur Cerita & Misi"
        subtitle="Selesaikan setiap bab untuk hadiah Rupiah!"
        onClose={onClose}
      >
        <div className="space-y-2.5">
          {STORY_MISSIONS.map((m) => {
            const claimed = save.claimedMissions.includes(m.id);
            const done = m.isComplete(save, netWorth);
            return (
              <div
                key={m.id}
                className={`rounded-2xl border p-4 ${
                  claimed ? 'border-emerald-400/25 bg-emerald-950/30' : done ? 'border-[#f2b84b] bg-[#143d35]' : 'border-white/10 bg-[#0b2722]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-[#f2b84b]">Bab {m.chapter}</div>
                    <div className="font-semibold text-[#f7f4ec]">{m.title}</div>
                    <p className="mt-0.5 text-xs text-[#b5cac4]">{m.description}</p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-emerald-300 whitespace-nowrap">
                    +{formatRupiahShort(m.rewardCash)}
                  </span>
                </div>
                {done && !claimed && (
                  <button
                    type="button"
                    onClick={() => onClaimMission(m.id)}
                    className="mt-3 w-full rounded-xl bg-[#f2b84b] py-2 text-xs font-bold text-[#081d1a] cursor-pointer"
                  >
                    Klaim Hadiah
                  </button>
                )}
                {claimed && <div className="mt-2 text-xs font-medium text-emerald-300">Selesai &amp; diklaim</div>}
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'map') {
    return (
      <ModalShell
        title="Peta Desa & Kota Indonesia"
        subtitle="Pilih lokasi untuk langsung menuju ke sana"
        onClose={onClose}
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {TELEPORT_LOCATIONS.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => {
                onTeleport(loc);
                onClose();
              }}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0b2722] p-3.5 text-left transition hover:border-[#f2b84b] cursor-pointer"
            >
              <MapPin className="h-5 w-5 shrink-0 text-[#f2b84b]" />
              <div>
                <div className="text-sm font-semibold text-[#f7f4ec]">{loc.label}</div>
                <div className="text-xs text-[#9cb5ae]">{loc.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'leaderboard') {
    return (
      <ModalShell
        title="Ranking Kekayaan Tertinggi"
        subtitle="Peringkat global pemain Calon CEO berdasarkan total aset Rupiah"
        onClose={onClose}
        wide
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="text-xs text-[#c5d6d1]">
            Kekayaanmu: <strong className="font-mono-num text-[#f2b84b]">{formatRupiah(netWorth)}</strong>
          </div>
          <button
            type="button"
            onClick={onRefreshLeaderboard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0f332c] px-3 py-1.5 text-xs font-medium text-[#f7f4ec] hover:border-[#f2b84b] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Perbarui
          </button>
        </div>

        {leaderboardLoading ? (
          <div className="py-10 text-center text-sm text-[#b5cac4]">Memuat papan peringkat...</div>
        ) : leaderboard.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#b5cac4]">Belum ada data ranking. Mainkan &amp; kumpulkan aset pertamamu!</div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((row, idx) => {
              const isMe = row.uid === save.uid;
              return (
                <div
                  key={row.uid}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                    isMe ? 'border-[#f2b84b] bg-[#143d35]' : 'border-white/10 bg-[#0b2722]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono-num text-xs font-bold ${
                        idx === 0
                          ? 'bg-[#f2b84b] text-[#081d1a]'
                          : idx === 1
                            ? 'bg-[#cfd8dc] text-[#081d1a]'
                            : idx === 2
                              ? 'bg-[#c98b55] text-[#081d1a]'
                              : 'bg-white/10 text-[#d3e0dc]'
                      }`}
                    >
                      {idx < 3 ? <Crown className="h-4 w-4" /> : idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#f7f4ec]">
                        {row.playerName} {isMe && <span className="text-xs text-[#f2b84b]">(Kamu)</span>}
                      </div>
                      <div className="truncate text-[11px] text-[#9cb5ae]">
                        {row.jobTitle} · Rumah Lv.{row.houseLevel} · {row.businessCount} Usaha{row.hasSpouse ? ' · Berkeluarga' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-sm font-bold text-[#f2b84b]">{formatRupiahShort(row.netWorth)}</div>
                    <div className="font-mono-num text-[10px] text-[#9cb5ae]">{formatRupiah(row.netWorth)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ModalShell>
    );
  }

  if (modal === 'multiplayer') {
    const quickGreetings = ['Halo!', 'Semangat kerja!', 'Keren rumahnya!', 'Ayo nongkrong di taman!', 'Calon CEO nih!'];
    return (
      <ModalShell
        title="Multiplayer & Salam Pemain"
        subtitle={`${remotePlayers.length} pemain lain terlihat di peta`}
        onClose={onClose}
      >
        <div className="mb-4">
          <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">Kirim Salam Cepat (muncul di atas karaktermu)</div>
          <div className="flex flex-wrap gap-2">
            {quickGreetings.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onSendGreeting(g)}
                className="rounded-xl border border-white/15 bg-[#0f332c] px-3 py-1.5 text-xs text-[#f7f4ec] hover:border-[#f2b84b] cursor-pointer"
              >
                {g}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              maxLength={50}
              value={customGreet}
              onChange={(e) => setCustomGreet(e.target.value)}
              placeholder="Tulis salam singkat..."
              className="flex-1 rounded-xl border border-white/15 bg-[#071a17] px-3 py-2 text-xs text-[#f7f4ec] focus:border-[#f2b84b] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (customGreet.trim()) {
                  onSendGreeting(customGreet.trim());
                  setCustomGreet('');
                }
              }}
              className="rounded-xl bg-[#f2b84b] px-4 py-2 text-xs font-bold text-[#081d1a] cursor-pointer"
            >
              Kirim
            </button>
          </div>
        </div>

        <h3 className="mb-2 text-xs font-semibold text-[#b5cac4]">Pemain Lain di Server</h3>
        {remotePlayers.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0b2722] p-5 text-center text-xs text-[#9cb5ae]">
            Belum ada pemain lain yang aktif saat ini. Undang temanmu masuk ke game untuk bermain bareng!
          </div>
        ) : (
          <div className="space-y-2">
            {remotePlayers.map((p) => (
              <div key={p.uid} className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b2722] p-3">
                <div className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-[#f2b84b]" />
                  <div>
                    <div className="text-sm font-semibold text-[#f7f4ec]">{p.playerName}</div>
                    <div className="text-[11px] text-[#9cb5ae]">{p.jobTitle} · Rumah Lv.{p.houseLevel}</div>
                  </div>
                </div>
                {p.greeting && (
                  <div className="flex items-center gap-1 rounded-lg bg-[#143d35] px-2 py-1 text-[11px] text-[#f2b84b]">
                    <MessageCircle className="h-3 w-3" /> {p.greeting}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </ModalShell>
    );
  }

  if (modal === 'settings') {
    return (
      <ModalShell title="Pengaturan & Kontrol" onClose={onClose}>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onToggleMute}
            className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#0b2722] p-4 text-sm text-[#f7f4ec] hover:border-[#f2b84b] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {muted ? <VolumeX className="h-4 w-4 text-red-300" /> : <Volume2 className="h-4 w-4 text-[#f2b84b]" />}
              Suara &amp; Backsound Musik
            </span>
            <span className="text-xs font-semibold text-[#f2b84b]">{muted ? 'Mati' : 'Aktif'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleWeather}
            className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#0b2722] p-4 text-sm text-[#f7f4ec] hover:border-[#f2b84b] cursor-pointer"
          >
            <span>Cuaca Saat Ini (Siklus Otomatis)</span>
            <span className="text-xs font-semibold text-[#f2b84b]">{save.weather === 'rain' ? 'Hujan' : 'Cerah'}</span>
          </button>

          <div className="rounded-2xl border border-white/10 bg-[#0b2722] p-4 text-xs leading-relaxed text-[#c5d6d1]">
            <div className="mb-1 font-semibold text-[#f7f4ec]">Kontrol Permainan</div>
            <p>Keyboard: <strong>WASD / Panah</strong> gerak · <strong>Q/E atau Seret</strong> putar kamera · <strong>Spasi / F</strong> interaksi · <strong>V</strong> naik/turun kendaraan · <strong>H</strong> sembunyikan HUD.</p>
            <p className="mt-1.5">
              Controller / Gamepad: <strong>{controllerName ? `Terhubung (${controllerName.slice(0, 32)})` : 'Siap (Analog Kiri gerak, Kanan kamera, A interaksi, X kendaraan, Y peta)'}</strong>
            </p>
          </div>

          <PWAInstallButton variant="primary" className="w-full" />

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-400/35 bg-red-950/40 py-3 text-sm font-semibold text-red-200 hover:bg-red-950/70 cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Keluar Akun Google
          </button>
        </div>
      </ModalShell>
    );
  }

  return null;
};

export const QuickDockIcons = {
  Home,
  Briefcase,
  Building2,
  Heart,
  Package,
  MapPin,
  Trophy,
  Users,
};
