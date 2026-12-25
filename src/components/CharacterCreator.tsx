import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import {
  DEFAULT_APPEARANCE,
  HAIR_COLORS,
  PANTS_COLORS,
  SHIRT_COLORS,
  SHOE_COLORS,
  SKIN_TONES,
} from '../game/data';
import {
  AccessoryStyle,
  CharacterAppearance,
  Gender,
  HairStyle,
  OutfitStyle,
  PantsStyle,
  ShoeStyle,
} from '../game/types';
import { CharacterPreview2D } from './CharacterPreview2D';

interface CharacterCreatorProps {
  mode: 'create' | 'wardrobe';
  initialName?: string;
  initialAppearance?: CharacterAppearance;
  onConfirm: (name: string, appearance: CharacterAppearance) => void;
  onCancel?: () => void;
}

const HAIR_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'Pendek Rapi' },
  { id: 'parted', label: 'Belah Tengah' },
  { id: 'wolfcut', label: 'Wolfcut Modern' },
  { id: 'pompadour', label: 'Pompadour' },
  { id: 'curly', label: 'Keriting Fade' },
  { id: 'long', label: 'Panjang Layer' },
  { id: 'bob', label: 'Bob Kekinian' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'hijab', label: 'Hijab Modis' },
  { id: 'peci', label: 'Peci Nasional' },
];

const OUTFIT_OPTIONS: { id: OutfitStyle; label: string }[] = [
  { id: 'casual', label: 'Kaos Oversize' },
  { id: 'batik', label: 'Batik Nusantara' },
  { id: 'campus', label: 'Kemeja Kuliah' },
  { id: 'hoodie', label: 'Hoodie Streetwear' },
  { id: 'jacket', label: 'Jaket Kasual' },
  { id: 'flannel', label: 'Kemeja Flanel' },
  { id: 'blazer', label: 'Blazer Modern' },
  { id: 'suit', label: 'Setelan Eksekutif' },
];

const PANTS_OPTIONS: { id: PantsStyle; label: string }[] = [
  { id: 'slim', label: 'Slim Fit / Chino' },
  { id: 'cargo', label: 'Celana Cargo' },
  { id: 'shorts', label: 'Celana Pendek' },
  { id: 'skirt', label: 'Rok Modis' },
];

const SHOE_OPTIONS: { id: ShoeStyle; label: string }[] = [
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'loafers', label: 'Loafers / Pantofel' },
  { id: 'boots', label: 'Boots Kekinian' },
  { id: 'sandals', label: 'Sandal Santai' },
];

const ACCESSORY_OPTIONS: { id: AccessoryStyle; label: string }[] = [
  { id: 'none', label: 'Tanpa Aksesoris' },
  { id: 'glasses', label: 'Kacamata Bulat' },
  { id: 'sunglasses', label: 'Kacamata Hitam' },
  { id: 'cap', label: 'Topi Baseball' },
  { id: 'tote', label: 'Tote Bag' },
  { id: 'watch', label: 'Jam Tangan' },
];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  mode,
  initialName = '',
  initialAppearance = DEFAULT_APPEARANCE,
  onConfirm,
  onCancel,
}) => {
  const [name, setName] = useState(initialName);
  const [appearance, setAppearance] = useState<CharacterAppearance>({
    ...DEFAULT_APPEARANCE,
    ...initialAppearance,
  });
  const [error, setError] = useState('');

  const update = <K extends keyof CharacterAppearance>(key: K, val: CharacterAppearance[K]) => {
    setAppearance((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      const cleaned = name.trim();
      if (cleaned.length < 2) {
        setError('Nama pemain minimal 2 karakter.');
        return;
      }
      onConfirm(cleaned.slice(0, 24), appearance);
    } else {
      onConfirm(initialName, appearance);
    }
  };

  const SwatchRow = ({
    label,
    items,
    value,
    onSelect,
  }: {
    label: string;
    items: { id: string; label: string; hex: string }[];
    value: string;
    onSelect: (hex: string) => void;
  }) => (
    <div>
      <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">{label}</div>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const active = value.toLowerCase() === item.hex.toLowerCase();
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              onClick={() => onSelect(item.hex)}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 transition cursor-pointer ${
                active ? 'border-[#f2b84b] scale-105' : 'border-white/15 hover:border-white/40'
              }`}
              style={{ backgroundColor: item.hex }}
            >
              {active && <Check className="h-4 w-4 text-white drop-shadow" />}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061815]/95 p-3 sm:p-6 overflow-y-auto">
      <div className="hud-surface grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl md:grid-cols-12">
        {/* Left: Live 2D Comic Character Preview */}
        <div className="relative flex flex-col justify-between bg-[#0f2f29] md:col-span-5 min-h-[260px] md:min-h-[560px]">
          <div className="pointer-events-none relative z-10 p-5 pb-0">
            <h2 className="font-display text-2xl font-bold text-[#f7f4ec]">
              {mode === 'create' ? 'Buat Karaktermu' : 'Lemari & Gaya Pakaian'}
            </h2>
            <p className="mt-1 text-xs text-[#b5cac4]">Tampilan karakter komik 2D langsung berubah saat kamu memilih gaya.</p>
          </div>
          <div className="relative flex-1 min-h-[250px] p-4 pt-3">
            <CharacterPreview2D appearance={appearance} className="h-full w-full min-h-[240px]" />
          </div>
        </div>

        {/* Right: Controls */}
        <form onSubmit={handleSubmit} className="panel-scroll flex max-h-[62vh] flex-col gap-5 overflow-y-auto p-5 sm:p-7 md:col-span-7 md:max-h-[84vh]">
          {mode === 'create' && (
            <div>
              <label htmlFor="playerName" className="mb-1.5 block text-xs font-semibold text-[#c5d6d1]">
                Nama Pemain
              </label>
              <input
                id="playerName"
                type="text"
                maxLength={24}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="Contoh: Adi Pratama"
                className="w-full rounded-xl border border-white/15 bg-[#071a17] px-4 py-2.5 text-sm text-[#f7f4ec] placeholder:text-[#6f8982] focus:border-[#f2b84b] focus:outline-none"
              />
              {error && <p className="mt-1.5 text-xs text-red-300">{error}</p>}
            </div>
          )}

          <div>
            <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">Jenis Kelamin</div>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'male', label: 'Laki-laki' },
                { id: 'female', label: 'Perempuan' },
              ] as { id: Gender; label: string }[]).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    update('gender', g.id);
                    if (g.id === 'male' && appearance.hairStyle === 'hijab') update('hairStyle', 'wolfcut');
                    if (g.id === 'female' && appearance.hairStyle === 'peci') update('hairStyle', 'hijab');
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                    appearance.gender === g.id
                      ? 'border-[#f2b84b] bg-[#f2b84b]/15 text-[#f2b84b]'
                      : 'border-white/10 bg-[#081f1b] text-[#c5d6d1] hover:border-white/30'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <SwatchRow
            label="Warna Kulit"
            items={SKIN_TONES}
            value={appearance.skinColor}
            onSelect={(hex) => update('skinColor', hex)}
          />

          <div>
            <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">Gaya Rambut / Penutup Kepala (10 Model)</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {HAIR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('hairStyle', opt.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                    appearance.hairStyle === opt.id
                      ? 'border-[#f2b84b] bg-[#f2b84b]/15 text-[#f2b84b]'
                      : 'border-white/10 bg-[#081f1b] text-[#c5d6d1] hover:border-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {appearance.hairStyle !== 'hijab' && (
            <SwatchRow
              label="Warna Rambut"
              items={HAIR_COLORS}
              value={appearance.hairColor}
              onSelect={(hex) => update('hairColor', hex)}
            />
          )}

          <div>
            <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">Model Pakaian &amp; Style (8 Pilihan)</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {OUTFIT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('outfitStyle', opt.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                    appearance.outfitStyle === opt.id
                      ? 'border-[#f2b84b] bg-[#f2b84b]/15 text-[#f2b84b]'
                      : 'border-white/10 bg-[#081f1b] text-[#c5d6d1] hover:border-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <SwatchRow
            label="Warna Baju / Atasan"
            items={SHIRT_COLORS}
            value={appearance.shirtColor}
            onSelect={(hex) => update('shirtColor', hex)}
          />

          <div>
            <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">Model Celana / Bawahan</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PANTS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('pantsStyle', opt.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                    (appearance.pantsStyle || 'slim') === opt.id
                      ? 'border-[#f2b84b] bg-[#f2b84b]/15 text-[#f2b84b]'
                      : 'border-white/10 bg-[#081f1b] text-[#c5d6d1] hover:border-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">Model Sepatu</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SHOE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('shoeStyle', opt.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                    (appearance.shoeStyle || 'sneakers') === opt.id
                      ? 'border-[#f2b84b] bg-[#f2b84b]/15 text-[#f2b84b]'
                      : 'border-white/10 bg-[#081f1b] text-[#c5d6d1] hover:border-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SwatchRow
              label="Warna Celana / Bawahan"
              items={PANTS_COLORS}
              value={appearance.pantsColor}
              onSelect={(hex) => update('pantsColor', hex)}
            />
            <SwatchRow
              label="Warna Sepatu"
              items={SHOE_COLORS}
              value={appearance.shoeColor}
              onSelect={(hex) => update('shoeColor', hex)}
            />
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-[#c5d6d1]">Aksesoris Modern</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ACCESSORY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('accessory', opt.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                    (appearance.accessory || 'none') === opt.id
                      ? 'border-[#f2b84b] bg-[#f2b84b]/15 text-[#f2b84b]'
                      : 'border-white/10 bg-[#081f1b] text-[#c5d6d1] hover:border-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 flex gap-3 pt-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-xl border border-white/15 bg-transparent px-4 py-3 text-sm font-medium text-[#d3e0dc] transition hover:bg-white/5 cursor-pointer"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-[#f2b84b] px-5 py-3 text-sm font-bold text-[#081d1a] transition hover:bg-[#f6ca73] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>{mode === 'create' ? 'Mulai Perjalanan Hidup' : 'Simpan Pakaian'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
