import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  Droplets,
  Menu,
  Minimize2,
  RotateCw,
  ShowerHead,
  Smile,
  Sun,
  Utensils,
  Volume2,
  VolumeX,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  calculateNetWorth,
  formatGameTime,
  formatRupiahShort,
  getEffectiveWorkSchedule,
  getJobById,
  getWeekdayName,
  STORY_MISSIONS,
} from '../game/data';
import { ISO_SCENES } from '../game/scenesIso';
import { ActiveModal, InteractionSpot, PlayerSaveData, SceneId } from '../game/types';
import { PhoneDrawer } from './PhoneDrawer';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHUDProps {
  save: PlayerSaveData;
  activeScene: SceneId;
  nearbySpot: InteractionSpot | null;
  remoteCount: number;
  muted: boolean;
  toast: string | null;
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  onToggleMute: () => void;
  onOpenModal: (m: ActiveModal) => void;
  onInteract: (spot: InteractionSpot) => void;
  onQuickGoOffice: () => void;
  onSwitchScene: (scene: SceneId) => void;
}

const NeedPill: React.FC<{ icon: React.ReactNode; value: number; barColor: string; label: string }> = ({
  icon,
  value,
  barColor,
  label,
}) => (
  <div
    title={`${label}: ${Math.round(value)}%`}
    className="flex items-center gap-1 rounded-xl border border-white/12 bg-[#14110c]/72 px-2 py-1 shadow-md"
  >
    <span className="shrink-0 text-white/90">{icon}</span>
    <div className="hidden h-1.5 w-8 overflow-hidden rounded-full bg-white/15 sm:block">
      <div
        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
    <span className="font-mono-num text-[10px] font-bold text-white">{Math.round(value)}%</span>
  </div>
);

export const GameHUD: React.FC<GameHUDProps> = ({
  save,
  activeScene,
  remoteCount,
  muted,
  toast,
  joystickRef,
  onToggleMute,
  onOpenModal,
  onQuickGoOffice,
  onSwitchScene,
}) => {
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [missionCollapsed, setMissionCollapsed] = useState(false);

  const netWorth = calculateNetWorth(save);
  const job = getJobById(save.currentJobId);
  const weekday = getWeekdayName(save.day);
  const sched = getEffectiveWorkSchedule(job, save.shiftPreset || 'pagi', save.day);
  const curHourFloat = (((save.timeOfDay % 1) + 1) % 1) * 24;
  const minsUntilShift = Math.round((sched.startHour - curHourFloat) * 60);
  const minsUntilCutoff = Math.round((sched.startHour + 0.25 - curHourFloat) * 60);

  const doneMissions = STORY_MISSIONS.filter((m) => save.claimedMissions.includes(m.id)).length;
  const claimableCount = STORY_MISSIONS.filter((m) => !save.claimedMissions.includes(m.id) && m.isComplete(save, netWorth)).length;
  const nextMission =
    STORY_MISSIONS.find((m) => !save.claimedMissions.includes(m.id) && m.isComplete(save, netWorth)) ||
    STORY_MISSIONS.find((m) => !save.claimedMissions.includes(m.id)) ||
    STORY_MISSIONS[STORY_MISSIONS.length - 1];

  const sceneMeta = ISO_SCENES[activeScene];
  const clockDot = formatGameTime(save.timeOfDay).replace(':', '.');
  const totalBadge =
    claimableCount + (sched.isWorkDay && save.attendanceStatus === 'pending' && minsUntilShift <= 60 ? 1 : 0);

  const shiftStatusText = !sched.isWorkDay
    ? 'Libur Akhir Pekan'
    : save.attendanceStatus === 'present'
      ? 'Sudah Absen'
      : save.attendanceStatus === 'absent'
        ? 'Terlambat / Bolos'
        : minsUntilShift > 0
          ? `Mulai ${String(sched.startHour).padStart(2, '0')}.00`
          : `Batas ${Math.max(0, minsUntilCutoff)} mnt`;

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
        {/* Soft top atmospheric gradient scrim */}
        <div className="pointer-events-none fixed inset-x-0 top-0 h-24 bg-gradient-to-b from-black/62 via-black/26 to-transparent" />

        {/* TOP BAR: Clock & Location (Left) · Prominent Saldo Rupiah (Center) · Character Needs & Menu (Right) */}
        <div className="relative flex flex-wrap items-start justify-between gap-2 px-3 pt-2.5 sm:flex-nowrap sm:px-5 sm:pt-3">
          {/* Top-Left: Big Bold Clock + Date + Location */}
          <div className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] shrink-0">
            <div className="font-mono-num text-[26px] font-black leading-none tracking-tight text-white sm:text-[32px]">
              {clockDot}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[10px] font-extrabold tracking-wide text-[#f4ede0] uppercase">
              <span>{weekday}, HARI {save.day}</span>
              {save.weather === 'rain' ? (
                <CloudRain className="h-3.5 w-3.5 text-sky-300" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#ffd65a]" />
              )}
            </div>
            <div className="text-[10px] font-bold tracking-wider text-white/80 uppercase">
              {sceneMeta.label}
            </div>
          </div>

          {/* Top-Center: Prominent Player Saldo Rupiah Pill */}
          <div className="flex items-center gap-2 rounded-2xl border border-[#ffd65a]/45 bg-[#14110c]/78 px-3.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.42)] shrink-0">
            <Wallet className="h-4 w-4 text-[#ffd65a]" />
            <div className="leading-tight">
              <div className="text-[9px] font-bold tracking-widest text-[#ffe27c]/85 uppercase">Saldo</div>
              <div className="font-mono-num text-sm font-black text-[#ffd65a] sm:text-base">
                {formatRupiahShort(save.cash)}
              </div>
            </div>
          </div>

          {/* Top-Right: Character Needs Indicators (Replaced "Niaga · Peta"!) + Audio + Hamburger */}
          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <div className="hidden items-center gap-1 lg:flex">
              <NeedPill
                icon={<Zap className="h-3.5 w-3.5 text-emerald-400" />}
                value={save.needs.energy}
                barColor={save.needs.energy < 25 ? 'bg-red-400' : 'bg-emerald-400'}
                label="Energi"
              />
              <NeedPill
                icon={<Utensils className="h-3.5 w-3.5 text-orange-400" />}
                value={save.needs.hunger}
                barColor={save.needs.hunger < 25 ? 'bg-red-400' : 'bg-orange-400'}
                label="Lapar"
              />
              <NeedPill
                icon={<Droplets className="h-3.5 w-3.5 text-sky-400" />}
                value={save.needs.thirst}
                barColor={save.needs.thirst < 25 ? 'bg-red-400' : 'bg-sky-400'}
                label="Minum"
              />
              <NeedPill
                icon={<ShowerHead className="h-3.5 w-3.5 text-teal-300" />}
                value={save.needs.hygiene}
                barColor="bg-teal-300"
                label="Mandi"
              />
              <NeedPill
                icon={<Smile className="h-3.5 w-3.5 text-amber-300" />}
                value={save.needs.mood}
                barColor="bg-amber-300"
                label="Mood"
              />
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
              className="hidden h-9 w-9 items-center justify-center rounded-xl text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] transition hover:bg-white/15 sm:flex cursor-pointer"
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5 text-[#ffd65a]" />}
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('game_menu')}
              aria-label="Menu Permainan"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] transition hover:bg-white/15 cursor-pointer"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Compact Needs Row on narrow tablets/phones */}
        <div className="mt-1 flex items-center justify-center gap-1 px-3 lg:hidden">
          <NeedPill icon={<Zap className="h-3 w-3 text-emerald-400" />} value={save.needs.energy} barColor="bg-emerald-400" label="Energi" />
          <NeedPill icon={<Utensils className="h-3 w-3 text-orange-400" />} value={save.needs.hunger} barColor="bg-orange-400" label="Lapar" />
          <NeedPill icon={<Droplets className="h-3 w-3 text-sky-400" />} value={save.needs.thirst} barColor="bg-sky-400" label="Minum" />
          <NeedPill icon={<ShowerHead className="h-3 w-3 text-teal-300" />} value={save.needs.hygiene} barColor="bg-teal-300" label="Mandi" />
          <NeedPill icon={<Smile className="h-3 w-3 text-amber-300" />} value={save.needs.mood} barColor="bg-amber-300" label="Mood" />
        </div>

        {/* Top-Center Floating Notification Banner */}
        {toast && (
          <div className="pointer-events-none fixed left-1/2 top-[76px] z-30 max-w-[90vw] -translate-x-1/2 rounded-xl border border-white/12 bg-[#14110c]/86 px-5 py-2 text-center text-xs font-semibold text-[#ffe38f] shadow-xl animate-fade-in">
            {toast}
          </div>
        )}

        {/* MIDDLE SIDE PANELS: Mission (Left) & Shift Card (Right) */}
        <div className="relative flex flex-1 items-start justify-between px-2.5 pt-2.5 sm:px-4 sm:pt-4">
          <div className="pointer-events-auto hidden w-[198px] overflow-hidden rounded-2xl border border-white/12 bg-[#14110c]/74 text-white shadow-xl sm:block">
            <button
              type="button"
              onClick={() => setMissionCollapsed((c) => !c)}
              className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-white/5 cursor-pointer"
            >
              <span className="font-mono-num text-xs font-bold text-[#ffd65a]">
                {doneMissions}/{STORY_MISSIONS.length}
              </span>
              <span className="flex items-center gap-1 text-white/75">
                {missionCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                <Minimize2 className="h-3.5 w-3.5 text-[#ffd65a]/80" />
              </span>
            </button>

            {!missionCollapsed && (
              <div className="border-t border-white/10 px-3 pb-2.5 pt-2">
                <div className="text-[11px] font-extrabold text-[#ffe27c]">{nextMission.title}</div>
                <p className="mt-1 text-[10px] leading-snug text-white/80">{nextMission.description}</p>
                <button
                  type="button"
                  onClick={() => onOpenModal('missions')}
                  className="mt-2 w-full rounded-xl bg-white/12 py-1.5 text-[10px] font-bold text-[#ffe27c] transition hover:bg-[#ffd65a] hover:text-[#1f1606] cursor-pointer"
                >
                  {claimableCount > 0 ? `Klaim (${claimableCount})` : 'Lihat Misi'}
                </button>
              </div>
            )}
          </div>

          <div className="pointer-events-auto ml-auto hidden w-[212px] sm:block">
            <div className="rounded-2xl border border-white/12 bg-[#14110c]/74 p-2.5 text-white shadow-xl">
              <div className="truncate text-xs font-extrabold text-white">
                {sched.isWorkDay ? `Shift ${job.title}` : 'Kerja Sampingan'}
              </div>
              <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-white/75">
                <Clock className="h-3 w-3 shrink-0 text-[#ffd65a]" />
                <span className="truncate">
                  {sched.label} · {shiftStatusText}
                </span>
              </div>
              <button
                type="button"
                onClick={onQuickGoOffice}
                disabled={sched.isWorkDay && save.attendanceStatus === 'absent'}
                className={`mt-2 w-full rounded-full py-1.5 text-xs font-black transition cursor-pointer ${
                  sched.isWorkDay && save.attendanceStatus === 'absent'
                    ? 'bg-white/15 text-white/45 cursor-not-allowed'
                    : 'bg-gradient-to-b from-[#ffe47c] to-[#f2b84b] text-[#1f1606] shadow hover:brightness-105 active:scale-95'
                }`}
              >
                {sched.isWorkDay && save.attendanceStatus === 'absent' ? 'Bolos Hari Ini' : 'Ikuti'}
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM AREA: Mobile Joystick + Upgraded Glossy Floating HP Smartphone Icon */}
        <div className="relative flex items-end justify-between px-3 pb-3 sm:px-5 sm:pb-4">
          <div className="pointer-events-auto md:hidden">
            <VirtualJoystick joystickRef={joystickRef} />
          </div>

          {/* Subtle Portrait-mode tip on small phones so players rotate to landscape */}
          <div className="pointer-events-none hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#14110c]/82 px-3 py-1 text-[10px] font-semibold text-[#ffe27c] portrait:flex landscape:hidden md:hidden">
            <RotateCw className="h-3 w-3" /> Putar ke landscape untuk tampilan penuh
          </div>

          <button
            type="button"
            onClick={() => setPhoneOpen(true)}
            aria-label="Buka HP Menu"
            className="pointer-events-auto ml-auto group relative flex flex-col items-center transition duration-200 hover:-translate-y-1.5 hover:rotate-2 hover:scale-105 active:scale-95 cursor-pointer"
          >
            {/* Glossy Illustrated Titanium Smartphone Icon */}
            <div className="relative flex h-[86px] w-[52px] flex-col justify-between overflow-hidden rounded-[14px] border-[3px] border-[#26211e] bg-gradient-to-br from-[#1d3557] via-[#b56576] to-[#f4a261] p-1.5 shadow-[0_0_0_1px_rgba(255,255,255,0.28),0_12px_28px_rgba(0,0,0,0.62)]">
              {/* Top dynamic island & mini sheen */}
              <div className="pointer-events-none absolute -right-2 top-5 h-10 w-10 rounded-full bg-amber-300/45 blur-md" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-white/30 to-transparent" />
              <div className="relative z-10 mx-auto h-1.5 w-5 rounded-full bg-black/75" />
              {/* Mini clock inside HP screen */}
              <div className="relative z-10 text-center font-mono-num text-[7px] font-black text-white/95 drop-shadow">
                {clockDot}
              </div>
              {/* Glossy tiny app tiles */}
              <div className="relative z-10 grid grid-cols-3 gap-[3px]">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-400 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-amber-300 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-sky-400 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-rose-400 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-violet-400 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-lime-400 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-orange-400 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-cyan-300 shadow-sm" />
                <span className="h-2.5 w-2.5 rounded-[3px] bg-fuchsia-400 shadow-sm" />
              </div>
              <div className="relative z-10 mx-auto h-0.5 w-6 rounded-full bg-white/85" />
            </div>

            {totalBadge > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-[#14110c] bg-[#ef4444] px-1 text-[10px] font-black text-white shadow-lg animate-pulse">
                {totalBadge}
              </span>
            )}
            <span className="mt-1 rounded-md bg-[#14110c]/75 px-1.5 py-0.5 text-[9px] font-black tracking-widest text-[#ffe27c]">
              HP
            </span>
          </button>
        </div>
      </div>

      <PhoneDrawer
        open={phoneOpen}
        save={save}
        activeScene={activeScene}
        remoteCount={remoteCount}
        claimableCount={claimableCount}
        onClose={() => setPhoneOpen(false)}
        onOpenModal={onOpenModal}
        onSwitchScene={onSwitchScene}
      />
    </>
  );
};
