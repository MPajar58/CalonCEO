import React, { useState } from 'react';
import { Moon, Sparkles, Sun, X, Zap } from 'lucide-react';
import { formatGameTime, getHouseTier } from '../game/data';
import { PlayerSaveData } from '../game/types';

interface SleepModalProps {
  open: boolean;
  save: PlayerSaveData;
  onConfirm: (hours: number) => void;
  onClose: () => void;
}

const SLEEP_OPTIONS = [1, 2, 4, 6, 8];

export const SleepModal: React.FC<SleepModalProps> = ({ open, save, onConfirm, onClose }) => {
  const [hours, setHours] = useState(4);
  if (!open) return null;

  const tier = getHouseTier(save.houseLevel);
  const wakeTime = (save.timeOfDay + hours / 24) % 1;
  const energyGain = Math.min(100 - save.needs.energy, Math.round(hours * 13.5 * tier.restBonus));
  const moodGain = Math.min(100 - save.needs.mood, Math.round(hours * 3.2 + tier.moodBonus * 0.15));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#ffd65a]/35 bg-[#16130e]/95 text-white shadow-[0_24px_60px_rgba(0,0,0,0.68)]"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/25 text-indigo-300">
              <Moon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold text-white">Istirahat / Tidur</h3>
              <p className="text-[11px] text-white/65">{tier.name} · Bonus istirahat ×{tier.restBonus.toFixed(1)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white/75 hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="text-xs font-bold tracking-wide text-[#ffd65a] uppercase">Pilih Durasi Tidur</div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {SLEEP_OPTIONS.map((h) => {
              const active = hours === h;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHours(h)}
                  className={`flex flex-col items-center justify-center rounded-2xl border py-3 transition cursor-pointer ${
                    active
                      ? 'border-[#ffd65a] bg-[#ffd65a] text-[#1f1606] shadow-lg scale-105'
                      : 'border-white/15 bg-white/5 text-white hover:bg-white/12'
                  }`}
                >
                  <span className="font-mono-num text-lg font-black leading-none">{h}</span>
                  <span className="mt-1 text-[10px] font-bold">Jam</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-2xl border border-white/10 bg-black/30 p-3.5 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-[10px] text-white/65">
                <Sun className="h-3 w-3 text-[#ffd65a]" /> Bangun
              </div>
              <div className="mt-1 font-mono-num text-sm font-black text-white">
                {formatGameTime(wakeTime).replace(':', '.')}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[10px] text-white/65">
                <Zap className="h-3 w-3 text-emerald-400" /> Energi
              </div>
              <div className="mt-1 font-mono-num text-sm font-black text-emerald-400">
                +{Math.max(0, energyGain)}%
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[10px] text-white/65">
                <Sparkles className="h-3 w-3 text-amber-300" /> Mood
              </div>
              <div className="mt-1 font-mono-num text-sm font-black text-amber-300">
                +{Math.max(0, moodGain)}%
              </div>
            </div>
          </div>

          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-bold text-white/80 hover:bg-white/12 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onConfirm(hours)}
              className="flex-1 rounded-2xl bg-gradient-to-b from-[#ffe47c] to-[#f2b84b] py-3 text-xs font-black text-[#1f1606] shadow-lg transition hover:brightness-105 active:scale-95 cursor-pointer"
            >
              Mulai Tidur ({hours} Jam)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
