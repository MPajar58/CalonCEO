import React, { useMemo, useState } from 'react';
import { BookOpen, Briefcase, CheckCircle2, Clock, Coffee, FileCheck, HelpCircle, PackageCheck, Play, XCircle } from 'lucide-react';
import { formatRupiah } from '../game/data';
import { JobDef, JobMiniGameType } from '../game/types';

interface WorkMiniGameProps {
  job: JobDef;
  shiftEndHour?: number;
  isWeekendSideJob?: boolean;
  onComplete: (scoreRatio: number, label: string) => void;
  onCancel: () => void;
}

const TUTORIALS: Record<
  JobMiniGameType,
  { title: string; summary: string; steps: string[]; tip: string }
> = {
  barista: {
    title: 'Cara Main: Racik Kopi Nusantara',
    summary: 'Layani 3 pesanan pelanggan dengan menekan bahan sesuai urutan resep.',
    steps: [
      'Lihat nama kopi dan urutan bahan yang tertulis (1, 2, 3...).',
      'Tekan tombol bahan yang sedang disorot kuning satu per satu secara berurutan.',
      'Jika salah urutan, pesanan dianggap gagal dan langsung lanjut ke pesanan berikutnya.',
    ],
    tip: 'Semua pesanan benar memberi bonus gaji +35%!',
  },
  kurir: {
    title: 'Cara Main: Sortir Paket Kilat',
    summary: 'Kelompokkan 5 paket ke zona pengantaran yang tepat dengan cepat.',
    steps: [
      'Baca alamat tujuan pada kartu paket di bagian atas.',
      'Pilih zona tujuan yang sesuai: Desa (Sukamaju/Masjid/Kontrakan), Kampus (Universitas/Fakultas), atau Kota (Menara/Ruko).',
      'Kerjakan dengan teliti agar seluruh paket terkirim tanpa salah alamat.',
    ],
    tip: 'Makin banyak paket tepat sasaran, makin besar bonus upahmu!',
  },
  admin: {
    title: 'Cara Main: Audit Invoice Harian',
    summary: 'Periksa kebenaran total nominal pada 4 dokumen tagihan kantor.',
    steps: [
      'Hitung rumus perkalian/penjumlahan yang tertera pada invoice.',
      'Bandingkan hasil hitunganmu dengan nominal besar yang tercetak di layar.',
      'Tekan "Benar" jika cocok, atau "Salah Hitung" jika angkanya keliru.',
    ],
    tip: 'Audit 100% akurat membuat bos terkesan dan bonus maksimal!',
  },
  executive: {
    title: 'Cara Main: Rapat Strategis Eksekutif',
    summary: 'Tentukan kebijakan terbaik untuk 3 masalah bisnis perusahaan.',
    steps: [
      'Baca kasus operasional atau strategi yang sedang terjadi di perusahaan.',
      'Pilih 1 dari 3 opsi keputusan yang paling seimbang, terukur, dan berdampak positif.',
      'Setiap pilihan punya bobot penilaian berbeda untuk menentukan bonus rapat.',
    ],
    tip: 'Prioritaskan riset, kualitas layanan, dan kesejahteraan tim!',
  },
};

const COFFEE_INGREDIENTS = ['Espresso', 'Susu', 'Gula Aren', 'Es Batu'] as const;
type CoffeeIng = (typeof COFFEE_INGREDIENTS)[number];

const COFFEE_RECIPES: { name: string; steps: CoffeeIng[] }[] = [
  { name: 'Kopi Susu Gula Aren', steps: ['Espresso', 'Gula Aren', 'Susu', 'Es Batu'] },
  { name: 'Es Kopi Susu', steps: ['Espresso', 'Susu', 'Es Batu'] },
  { name: 'Americano Dingin', steps: ['Espresso', 'Es Batu'] },
  { name: 'Kopi Gula Aren Hangat', steps: ['Espresso', 'Gula Aren'] },
];

const PACKAGES: { id: string; address: string; zone: 'Desa' | 'Kampus' | 'Kota' }[] = [
  { id: 'PK-101', address: 'Kontrakan 3 Petak, Jl. Sawah', zone: 'Desa' },
  { id: 'PK-204', address: 'Fakultas Ekonomi, Gedung Joglo', zone: 'Kampus' },
  { id: 'PK-309', address: 'Menara CEO Lt. 12', zone: 'Kota' },
  { id: 'PK-412', address: 'Masjid Al-Ikhlas, Sukamaju', zone: 'Desa' },
  { id: 'PK-518', address: 'Ruko KopiKita, Pusat Bisnis', zone: 'Kota' },
];

const INVOICES: { id: string; calc: string; shown: string; valid: boolean }[] = [
  { id: 'INV-01', calc: '4 × Rp 25.000', shown: 'Rp 100.000', valid: true },
  { id: 'INV-02', calc: '3 × Rp 45.000', shown: 'Rp 145.000', valid: false },
  { id: 'INV-03', calc: '5 × Rp 30.000 + Rp 15.000', shown: 'Rp 165.000', valid: true },
  { id: 'INV-04', calc: '2 × Rp 120.000 - Rp 20.000', shown: 'Rp 210.000', valid: false },
];

const EXEC_CASES: { q: string; options: { label: string; score: number }[] }[] = [
  {
    q: 'Omzet cabang kafe turun 12% saat musim hujan. Keputusanmu?',
    options: [
      { label: 'Buka promo pesan-antar & menu hangat', score: 1 },
      { label: 'Tutup toko setiap kali hujan', score: 0 },
      { label: 'Naikkan harga minuman 30%', score: 0.3 },
    ],
  },
  {
    q: 'Tim inti mulai kelelahan menjelang target kuartal.',
    options: [
      { label: 'Lembur wajib tanpa bonus', score: 0 },
      { label: 'Prioritaskan tugas penting + beri bonus apresiasi', score: 1 },
      { label: 'Tunda semua proyek sampai bulan depan', score: 0.4 },
    ],
  },
  {
    q: 'Ada peluang ekspansi ruko baru dengan modal besar.',
    options: [
      { label: 'Riset lokasi & uji coba cabang kecil dulu', score: 1 },
      { label: 'Habiskan seluruh kas perusahaan sekaligus', score: 0.2 },
      { label: 'Abaikan tanpa evaluasi', score: 0.4 },
    ],
  },
];

export const WorkMiniGame: React.FC<WorkMiniGameProps> = ({
  job,
  shiftEndHour,
  isWeekendSideJob = false,
  onComplete,
  onCancel,
}) => {
  const mode = isWeekendSideJob ? 'kurir' : job.miniGame;
  const tut = TUTORIALS[mode];
  const skipKey = `calon_ceo_tut_skip_${mode}`;
  const [showTutorial, setShowTutorial] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(skipKey) !== '1';
    } catch {
      return true;
    }
  });
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<CoffeeIng[]>([]);
  const [feedback, setFeedback] = useState<'ok' | 'bad' | null>(null);

  const handleStartFromTutorial = () => {
    if (dontShowAgain) {
      try {
        window.localStorage.setItem(skipKey, '1');
      } catch {
        // Ignore storage quota errors
      }
    }
    setShowTutorial(false);
  };

  const coffeeRounds = useMemo(() => COFFEE_RECIPES.slice(0, 3), []);

  const flash = (isOk: boolean, onNext: () => void) => {
    setFeedback(isOk ? 'ok' : 'bad');
    window.setTimeout(() => {
      setFeedback(null);
      onNext();
    }, 340);
  };

  const finish = (scoreEarned: number, total: number, title: string) => {
    onComplete(Math.max(0.25, Math.min(1, scoreEarned / total)), title);
  };

  // --- BARISTA ---
  const renderBarista = () => {
    const recipe = coffeeRounds[stepIdx];
    const handleIng = (ing: CoffeeIng) => {
      if (feedback) return;
      const expected = recipe.steps[picked.length];
      if (ing !== expected) {
        flash(false, () => {
          setPicked([]);
          if (stepIdx + 1 >= coffeeRounds.length) finish(correct, coffeeRounds.length, 'Racik Kopi Nusantara');
          else setStepIdx((i) => i + 1);
        });
        return;
      }
      const next = [...picked, ing];
      setPicked(next);
      if (next.length === recipe.steps.length) {
        const nextCorrect = correct + 1;
        setCorrect(nextCorrect);
        flash(true, () => {
          setPicked([]);
          if (stepIdx + 1 >= coffeeRounds.length) finish(nextCorrect, coffeeRounds.length, 'Racik Kopi Nusantara');
          else setStepIdx((i) => i + 1);
        });
      }
    };

    return (
      <div>
        <div className="mb-3 flex items-center justify-between text-xs text-[#b5cac4]">
          <span>Pesanan {stepIdx + 1} / {coffeeRounds.length}</span>
          <span className="font-mono-num text-[#f2b84b]">Benar: {correct}</span>
        </div>
        <div className="rounded-2xl border border-[#f2b84b]/35 bg-[#10352d] p-4 text-center">
          <Coffee className="mx-auto h-7 w-7 text-[#f2b84b]" />
          <div className="mt-1 font-display text-lg font-bold text-[#f7f4ec]">{recipe.name}</div>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {recipe.steps.map((s, idx) => (
              <span
                key={`${s}-${idx}`}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  idx < picked.length ? 'bg-emerald-500/30 text-emerald-200 line-through' : idx === picked.length ? 'bg-[#f2b84b] text-[#081d1a] font-bold' : 'bg-white/10 text-[#c5d6d1]'
                }`}
              >
                {idx + 1}. {s}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {COFFEE_INGREDIENTS.map((ing) => (
            <button
              key={ing}
              type="button"
              onClick={() => handleIng(ing)}
              className="rounded-xl border border-white/15 bg-[#0b2722] py-3.5 text-sm font-semibold text-[#f7f4ec] transition hover:border-[#f2b84b] active:scale-95 cursor-pointer"
            >
              {ing}
            </button>
          ))}
        </div>
      </div>
    );
  };

  // --- KURIR / SIDE JOB ---
  const renderKurir = () => {
    const pkg = PACKAGES[stepIdx];
    const handleRoute = (z: 'Desa' | 'Kampus' | 'Kota') => {
      if (feedback) return;
      const isOk = z === pkg.zone;
      const nextCorrect = isOk ? correct + 1 : correct;
      if (isOk) setCorrect(nextCorrect);
      flash(isOk, () => {
        if (stepIdx + 1 >= PACKAGES.length) finish(nextCorrect, PACKAGES.length, isWeekendSideJob ? 'Kerja Sampingan Kurir' : 'Sortir Paket Kilat');
        else setStepIdx((i) => i + 1);
      });
    };

    return (
      <div>
        <div className="mb-3 flex items-center justify-between text-xs text-[#b5cac4]">
          <span>Paket {stepIdx + 1} / {PACKAGES.length}</span>
          <span className="font-mono-num text-[#f2b84b]">Tepat: {correct}</span>
        </div>
        <div className="rounded-2xl border border-[#f2b84b]/35 bg-[#10352d] p-5 text-center">
          <PackageCheck className="mx-auto h-7 w-7 text-[#f2b84b]" />
          <div className="mt-1 font-mono-num text-xs text-[#f2b84b]">{pkg.id}</div>
          <div className="mt-1 font-display text-lg font-bold text-[#f7f4ec]">{pkg.address}</div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {(['Desa', 'Kampus', 'Kota'] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => handleRoute(z)}
              className="rounded-xl border border-white/15 bg-[#0b2722] py-3.5 text-sm font-semibold text-[#f7f4ec] transition hover:border-[#f2b84b] active:scale-95 cursor-pointer"
            >
              {z}
            </button>
          ))}
        </div>
      </div>
    );
  };

  // --- ADMIN / SUPERVISOR ---
  const renderAdmin = () => {
    const inv = INVOICES[stepIdx];
    const handleJudge = (sayValid: boolean) => {
      if (feedback) return;
      const isOk = sayValid === inv.valid;
      const nextCorrect = isOk ? correct + 1 : correct;
      if (isOk) setCorrect(nextCorrect);
      flash(isOk, () => {
        if (stepIdx + 1 >= INVOICES.length) finish(nextCorrect, INVOICES.length, 'Audit Invoice Harian');
        else setStepIdx((i) => i + 1);
      });
    };

    return (
      <div>
        <div className="mb-3 flex items-center justify-between text-xs text-[#b5cac4]">
          <span>Dokumen {stepIdx + 1} / {INVOICES.length}</span>
          <span className="font-mono-num text-[#f2b84b]">Akurat: {correct}</span>
        </div>
        <div className="rounded-2xl border border-[#f2b84b]/35 bg-[#10352d] p-5 text-center">
          <FileCheck className="mx-auto h-7 w-7 text-[#f2b84b]" />
          <div className="mt-1 font-mono-num text-xs text-[#9cb5ae]">{inv.id}</div>
          <div className="mt-2 text-sm text-[#d3e0dc]">{inv.calc}</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#f2b84b]">{inv.shown}</div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleJudge(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/50 py-3.5 text-sm font-bold text-emerald-200 hover:bg-emerald-900/60 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" /> Benar
          </button>
          <button
            type="button"
            onClick={() => handleJudge(false)}
            className="flex items-center justify-center gap-2 rounded-xl border border-red-400/40 bg-red-950/50 py-3.5 text-sm font-bold text-red-200 hover:bg-red-900/60 cursor-pointer"
          >
            <XCircle className="h-4 w-4" /> Salah Hitung
          </button>
        </div>
      </div>
    );
  };

  // --- EXECUTIVE ---
  const renderExecutive = () => {
    const c = EXEC_CASES[stepIdx];
    const handlePick = (score: number) => {
      if (feedback) return;
      const nextCorrect = correct + score;
      setCorrect(nextCorrect);
      flash(score >= 0.9, () => {
        if (stepIdx + 1 >= EXEC_CASES.length) finish(nextCorrect, EXEC_CASES.length, 'Rapat Strategis Eksekutif');
        else setStepIdx((i) => i + 1);
      });
    };

    return (
      <div>
        <div className="mb-3 flex items-center justify-between text-xs text-[#b5cac4]">
          <span>Skenario {stepIdx + 1} / {EXEC_CASES.length}</span>
          <span className="font-mono-num text-[#f2b84b]">Skor: {Math.round((correct / EXEC_CASES.length) * 100)}%</span>
        </div>
        <div className="rounded-2xl border border-[#f2b84b]/35 bg-[#10352d] p-4">
          <Briefcase className="h-6 w-6 text-[#f2b84b]" />
          <p className="mt-2 text-sm font-semibold leading-relaxed text-[#f7f4ec]">{c.q}</p>
        </div>
        <div className="mt-3 space-y-2">
          {c.options.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => handlePick(opt.score)}
              className="w-full rounded-xl border border-white/15 bg-[#0b2722] px-4 py-3 text-left text-xs font-medium text-[#f7f4ec] transition hover:border-[#f2b84b] cursor-pointer"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="hud-surface w-full max-w-md rounded-3xl p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#f7f4ec]">
              {isWeekendSideJob ? 'Kerja Sampingan Akhir Pekan' : `Sedang Bekerja · ${job.title}`}
            </h2>
            <p className="text-xs text-[#b5cac4]">
              Performa bagus memberi bonus hingga +35% gaji ({formatRupiah(isWeekendSideJob ? Math.round(job.payPerShift * 0.65) : job.payPerShift)})
            </p>
            {shiftEndHour !== undefined && (
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#143d35] px-2.5 py-0.5 text-[11px] font-semibold text-[#f2b84b]">
                <Clock className="h-3 w-3" />
                Selesai tepat pukul {String(shiftEndHour).padStart(2, '0')}:00
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {!showTutorial && (
              <button
                type="button"
                onClick={() => setShowTutorial(true)}
                title="Lihat Tutorial"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-[#0d2f29] text-[#f2b84b] hover:border-[#f2b84b] cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            )}
            {feedback && !showTutorial && (
              <span className={`rounded-lg px-2 py-1 text-xs font-bold ${feedback === 'ok' ? 'bg-emerald-500/25 text-emerald-300' : 'bg-red-500/25 text-red-300'}`}>
                {feedback === 'ok' ? 'Mantap!' : 'Kurang tepat'}
              </span>
            )}
          </div>
        </div>

        {showTutorial ? (
          <div className="rounded-2xl border border-[#f2b84b]/40 bg-[#0d2f29] p-4">
            <div className="flex items-center gap-2 text-[#f2b84b]">
              <BookOpen className="h-5 w-5" />
              <h3 className="font-display text-sm font-bold">{tut.title}</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#d3e0dc]">{tut.summary}</p>
            <ol className="mt-3 space-y-2 text-xs text-[#f7f4ec]">
              {tut.steps.map((s, i) => (
                <li key={s} className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#f2b84b] font-mono-num text-[10px] font-bold text-[#081d1a]">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed text-[#d3e0dc]">{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 rounded-xl bg-[#14443b]/70 px-3 py-2 text-[11px] font-medium text-emerald-200">
              Tips: {tut.tip}
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-[11px] text-[#b5cac4]">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#f2b84b]"
              />
              Jangan tampilkan panduan ini lagi untuk pekerjaan ini
            </label>
            <button
              type="button"
              onClick={handleStartFromTutorial}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2b84b] py-3 text-sm font-bold text-[#081d1a] transition hover:bg-[#f6ca73] cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>Mulai Bekerja</span>
            </button>
          </div>
        ) : (
          <>
            {mode === 'barista' && renderBarista()}
            {mode === 'kurir' && renderKurir()}
            {mode === 'admin' && renderAdmin()}
            {mode === 'executive' && renderExecutive()}
          </>
        )}

        <button
          type="button"
          onClick={onCancel}
          className="mt-4 w-full rounded-xl border border-white/15 py-2.5 text-xs font-medium text-[#b5cac4] hover:text-white cursor-pointer"
        >
          Batalkan Shift
        </button>
      </div>
    </div>
  );
};
