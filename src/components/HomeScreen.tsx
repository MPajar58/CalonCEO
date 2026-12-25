import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

const BACKDROP_SRC = '/src/assets/images/iso_desa_sukamaju_1798183561168.jpg';

interface HomeScreenProps {
  onLoginGoogle: () => Promise<void>;
  onResumeGame?: () => void;
  onLogout?: () => void;
  playerName?: string;
  isSignedIn?: boolean;
  isLoading: boolean;
  errorMsg: string | null;
  muted: boolean;
  onToggleMute: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onLoginGoogle,
  onResumeGame,
  onLogout,
  playerName,
  isSignedIn = false,
  isLoading,
  errorMsg,
  muted,
  onToggleMute,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#081d1a] text-[#f5f3ee]">
      {/* Atmospheric diorama backdrop */}
      {!imgError && (
        <img
          src={BACKDROP_SRC}
          alt="Pemandangan isometrik Desa Sukamaju Calon CEO"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-95"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120f0a]/88 via-[#120f0a]/35 to-[#120f0a]/55" />

      {/* Minimal top bar */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 sm:px-10">
        <BrandLogo size="sm" showSubtitle={false} />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#09211d]/85 text-[#f5f3ee] transition hover:border-[#f2b84b]/60 cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#f2b84b]" />}
          </button>
          <PWAInstallButton variant="subtle" className="hidden sm:inline-flex py-2 text-xs" />
        </div>
      </header>

      {/* Center hero */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-8 text-center">
        <div className="hud-surface w-full max-w-lg rounded-3xl p-8 sm:p-10 animate-fade-in">
          <div className="flex justify-center">
            <BrandLogo size="lg" showSubtitle />
          </div>

          <p className="mt-6 text-sm leading-relaxed text-[#d3e0dc] sm:text-base" style={{ textWrap: 'balance' }}>
            Mulai dari lulusan SMA/SMK di kontrakan 3 petak, kuliah atau bekerja, bangun usaha, berkeluarga, dan raih puncak kekayaan Rupiah.
          </p>

          <div className="mt-7 flex flex-col gap-3">
            {isSignedIn && onResumeGame ? (
              <>
                <button
                  type="button"
                  onClick={onResumeGame}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f2b84b] px-6 py-3.5 text-sm font-bold text-[#081d1a] shadow-lg transition hover:bg-[#f6ca73] cursor-pointer"
                >
                  <span>Lanjutkan Permainan{playerName ? ` (${playerName})` : ''}</span>
                </button>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full rounded-2xl border border-white/15 bg-[#0c2b25]/90 px-6 py-2.5 text-xs font-semibold text-[#d3e0dc] transition hover:border-[#f2b84b]/60 hover:text-white cursor-pointer"
                  >
                    Ganti / Keluar Akun Google
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void onLoginGoogle()}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#f2b84b] px-6 py-3.5 text-sm font-bold text-[#081d1a] shadow-lg transition hover:bg-[#f6ca73] disabled:opacity-60 cursor-pointer"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#081d1a"
                    d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.28-.96 2.36-2.04 3.09v2.57h3.3c1.93-1.78 3.04-4.4 3.04-7.5 0-.6-.05-1.18-.15-1.74z"
                  />
                  <path
                    fill="#081d1a"
                    d="M12.17 21c2.76 0 5.07-.91 6.76-2.47l-3.3-2.57c-.91.61-2.08.98-3.46.98-2.66 0-4.92-1.8-5.73-4.21H3.03v2.65C4.71 18.72 8.17 21 12.17 21z"
                    opacity=".8"
                  />
                  <path
                    fill="#081d1a"
                    d="M6.44 12.73a5.98 5.98 0 0 1 0-3.46V6.62H3.03a9.86 9.86 0 0 0 0 8.76l3.41-2.65z"
                    opacity=".6"
                  />
                  <path
                    fill="#081d1a"
                    d="M12.17 5.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.23 1.98 14.92 1 12.17 1 8.17 1 4.71 3.28 3.03 6.62l3.41 2.65c.81-2.41 3.07-4.21 5.73-4.21z"
                    opacity=".7"
                  />
                </svg>
                <span>{isLoading ? 'Menghubungkan Akun...' : 'Masuk dengan Akun Google'}</span>
              </button>
            )}

            <PWAInstallButton variant="subtle" className="w-full sm:hidden" />
          </div>

          {errorMsg && (
            <p className="mt-4 rounded-xl border border-red-400/40 bg-red-950/60 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#9cb5ae]">
            <span>Simpan Cloud Aman</span>
            <span aria-hidden="true">·</span>
            <span>Multiplayer &amp; Ranking</span>
            <span aria-hidden="true">·</span>
            <span>Dukungan Controller</span>
          </div>
        </div>
      </main>
    </div>
  );
};
