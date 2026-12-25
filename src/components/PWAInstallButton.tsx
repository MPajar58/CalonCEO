import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../game/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'subtle', className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const btnStyle =
    variant === 'primary'
      ? 'bg-[#f2b84b] text-[#081d1a] hover:bg-[#f6ca73] font-semibold'
      : 'bg-[#123c35] text-[#f5f3ee] border border-[#f2b84b]/35 hover:bg-[#194e45] font-medium';

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition whitespace-nowrap shrink-0 cursor-pointer ${btnStyle} ${className}`}
      >
        {isIOS ? <Smartphone className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        <span>Install Aplikasi</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
          <div className="hud-surface w-full max-w-sm rounded-2xl p-6 text-left">
            <h3 className="font-display text-lg font-bold text-[#f2b84b]">Install Calon CEO di HP / PC</h3>
            {isIOS ? (
              <p className="mt-3 text-sm leading-relaxed text-[#d7e2df]">
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di bar Safari.<br />
                2. Pilih <strong>Tambahkan ke Layar Utama</strong>.<br />
                3. Game akan terpasang layaknya aplikasi penuh!
              </p>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#d7e2df]">
                1. Buka menu browser (⋮) di pojok kanan atas.<br />
                2. Pilih <strong>Install Aplikasi</strong> atau <strong>Tambahkan ke Layar Utama</strong>.<br />
                3. Calon CEO siap dimainkan langsung seperti APK tanpa lewat store!
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#f2b84b] py-2.5 text-sm font-semibold text-[#081d1a] cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-[#3a2808] px-3 py-2 text-xs font-medium text-amber-100 shadow-lg">
      <WifiOff className="h-3.5 w-3.5" />
      <span>Mode Offline — Data tersimpan lokal</span>
    </div>
  );
};
