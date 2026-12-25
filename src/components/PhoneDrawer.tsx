import React from 'react';
import {
  BatteryCharging,
  Briefcase,
  Building2,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  Package,
  ScrollText,
  Settings,
  Shirt,
  Signal,
  Store,
  Trophy,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { formatGameTime, formatRupiahShort, getWeekdayName } from '../game/data';
import { ISO_SCENES } from '../game/scenesIso';
import { ActiveModal, PlayerSaveData, SceneId } from '../game/types';

interface PhoneDrawerProps {
  open: boolean;
  save: PlayerSaveData;
  activeScene: SceneId;
  remoteCount: number;
  claimableCount: number;
  onClose: () => void;
  onOpenModal: (m: ActiveModal) => void;
  onSwitchScene: (scene: SceneId) => void;
}

export const PhoneDrawer: React.FC<PhoneDrawerProps> = ({
  open,
  save,
  activeScene,
  remoteCount,
  claimableCount,
  onClose,
  onOpenModal,
  onSwitchScene,
}) => {
  if (!open) return null;

  const apps: {
    id: string;
    label: string;
    bg: string;
    icon: React.ReactNode;
    badge?: number;
    onClick: () => void;
  }[] = [
    {
      id: 'missions',
      label: 'Misi',
      bg: 'from-amber-400 via-amber-500 to-orange-600',
      icon: <ScrollText className="h-5 w-5 text-white drop-shadow" />,
      badge: claimableCount,
      onClick: () => {
        onClose();
        onOpenModal('missions');
      },
    },
    {
      id: 'office',
      label: 'Karir',
      bg: 'from-emerald-400 via-emerald-500 to-teal-700',
      icon: <Briefcase className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('office');
      },
    },
    {
      id: 'business',
      label: 'Usaha',
      bg: 'from-sky-400 via-blue-500 to-indigo-700',
      icon: <Building2 className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('business');
      },
    },
    {
      id: 'campus',
      label: 'Kuliah',
      bg: 'from-violet-400 via-purple-500 to-indigo-700',
      icon: <GraduationCap className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('campus');
      },
    },
    {
      id: 'partner',
      label: 'Keluarga',
      bg: 'from-rose-400 via-pink-500 to-red-600',
      icon: <Heart className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('partner');
      },
    },
    {
      id: 'inventory',
      label: 'Aset',
      bg: 'from-yellow-400 via-amber-500 to-yellow-700',
      icon: <Package className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('inventory');
      },
    },
    {
      id: 'wardrobe',
      label: 'Gaya',
      bg: 'from-fuchsia-400 via-pink-500 to-purple-700',
      icon: <Shirt className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('wardrobe');
      },
    },
    {
      id: 'leaderboard',
      label: 'Ranking',
      bg: 'from-amber-200 via-yellow-400 to-amber-600',
      icon: <Trophy className="h-5 w-5 text-[#2b1a04] drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('leaderboard');
      },
    },
    {
      id: 'multiplayer',
      label: 'Online',
      bg: 'from-cyan-300 via-sky-500 to-blue-700',
      icon: <Users className="h-5 w-5 text-white drop-shadow" />,
      badge: remoteCount > 0 ? remoteCount : undefined,
      onClick: () => {
        onClose();
        onOpenModal('multiplayer');
      },
    },
    {
      id: 'upgrade',
      label: 'Renovasi',
      bg: 'from-lime-400 via-green-500 to-emerald-700',
      icon: <Home className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('house_upgrade');
      },
    },
    {
      id: 'map',
      label: 'Peta',
      bg: 'from-teal-300 via-teal-500 to-cyan-800',
      icon: <MapPin className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('map');
      },
    },
    {
      id: 'settings',
      label: 'Setelan',
      bg: 'from-slate-400 via-slate-600 to-zinc-800',
      icon: <Settings className="h-5 w-5 text-white drop-shadow" />,
      onClick: () => {
        onClose();
        onOpenModal('settings');
      },
    },
  ];

  const scenes: { id: SceneId; label: string; icon: React.ReactNode }[] = [
    { id: 'desa', label: 'Desa', icon: <Home className="h-3.5 w-3.5" /> },
    { id: 'jalan_niaga', label: 'Niaga', icon: <Store className="h-3.5 w-3.5" /> },
    { id: 'kota', label: 'Kota', icon: <Building2 className="h-3.5 w-3.5" /> },
    { id: 'kampus_taman', label: 'Kampus', icon: <GraduationCap className="h-3.5 w-3.5" /> },
    { id: 'house', label: 'Rumah', icon: <MapPin className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-end bg-black/40 p-3 sm:p-5 animate-fade-in"
      onClick={onClose}
    >
      {/* Glossy Modern Smartphone Frame with Sunset Tropical Wallpaper */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-[306px] overflow-hidden rounded-[2.6rem] border-[5px] border-[#262320] bg-gradient-to-b from-[#1e3a5f] via-[#7c3f58] to-[#f4a261] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.2),0_28px_70px_rgba(0,0,0,0.72)] animate-slide-up-phone"
      >
        {/* Decorative warm sun glow on wallpaper */}
        <div className="pointer-events-none absolute -right-8 top-24 h-44 w-44 rounded-full bg-amber-300/35 blur-2xl" />
        <div className="pointer-events-none absolute -left-8 bottom-24 h-40 w-40 rounded-full bg-indigo-900/40 blur-2xl" />

        {/* Status Bar & Dynamic Island */}
        <div className="relative z-10 flex items-center justify-between px-5 pb-1.5 pt-3 text-[11px] font-bold text-white drop-shadow">
          <span className="font-mono-num">{formatGameTime(save.timeOfDay).replace(':', '.')}</span>
          <div className="h-[18px] w-20 rounded-full bg-[#0d0c0b] shadow-inner" />
          <div className="flex items-center gap-1.5">
            <Signal className="h-3 w-3" />
            <Wifi className="h-3 w-3" />
            <BatteryCharging className="h-3.5 w-3.5 text-emerald-300" />
          </div>
        </div>

        {/* Close Chip & Profile Widget */}
        <div className="relative z-10 mx-3.5 mb-3 mt-1.5 rounded-2xl border border-white/20 bg-black/32 p-3.5 shadow-lg">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup HP"
            className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/15 hover:bg-white/30 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="text-[10px] font-bold tracking-wider text-[#ffe27c] uppercase">
            {getWeekdayName(save.day)} · Hari {save.day}
          </div>
          <div className="mt-0.5 font-display text-lg font-extrabold text-white">{save.playerName}</div>
          <div className="mt-1 flex items-center justify-between text-[11px]">
            <span className="rounded-lg bg-[#ffd65a] px-2 py-0.5 font-mono-num font-black text-[#1f1606]">
              {formatRupiahShort(save.cash)}
            </span>
            <span className="font-semibold text-white/90">{ISO_SCENES[activeScene].label}</span>
          </div>
        </div>

        {/* Glossy App Icon Grid */}
        <div className="relative z-10 grid grid-cols-4 gap-x-2 gap-y-3 px-4 pb-3.5">
          {apps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={app.onClick}
              className="group relative flex flex-col items-center gap-1 cursor-pointer"
            >
              <div
                className={`relative flex h-12 w-12 items-center justify-center rounded-[15px] border border-white/25 bg-gradient-to-br ${app.bg} shadow-[0_6px_14px_rgba(0,0,0,0.32)] transition duration-150 group-hover:-translate-y-0.5 group-hover:scale-105 group-active:scale-95`}
              >
                {/* Glass top reflection sheen */}
                <span className="pointer-events-none absolute inset-x-1 top-0.5 h-3.5 rounded-t-[11px] bg-gradient-to-b from-white/40 to-transparent" />
                {app.icon}
                {app.badge ? (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full border-2 border-[#1b1514] bg-red-500 px-1 text-[9px] font-black text-white shadow">
                    {app.badge}
                  </span>
                ) : null}
              </div>
              <span className="text-[10px] font-bold text-white drop-shadow">{app.label}</span>
            </button>
          ))}
        </div>

        {/* Frosted Dock for Instant Angkot Travel */}
        <div className="relative z-10 mx-2.5 mb-2.5 rounded-2xl border border-white/20 bg-black/38 px-2.5 py-2.5">
          <div className="mb-1.5 px-1 text-[9px] font-extrabold tracking-widest text-[#ffe27c] uppercase">
            Pindah Lokasi Cepat
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {scenes.map((sc) => {
              const active = activeScene === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    onSwitchScene(sc.id);
                    onClose();
                  }}
                  className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-[#ffd65a] text-[#1f1606] shadow'
                      : 'bg-white/14 text-white hover:bg-white/25'
                  }`}
                >
                  {sc.icon}
                  <span>{sc.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Home Indicator */}
        <div className="relative z-10 flex justify-center pb-2">
          <div className="h-1 w-24 rounded-full bg-white/75" />
        </div>
      </div>
    </div>
  );
};
