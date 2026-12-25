import React, { useState } from 'react';

const ICON_SRC = '/src/assets/images/calon_ceo_icon_1798175830743.jpg';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'lg', showSubtitle = true }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const iconClass =
    size === 'sm' ? 'h-9 w-9 rounded-xl' : size === 'md' ? 'h-12 w-12 rounded-2xl' : 'h-20 w-20 rounded-3xl';
  const titleClass =
    size === 'sm'
      ? 'text-lg leading-none'
      : size === 'md'
        ? 'text-2xl leading-none'
        : 'text-4xl sm:text-5xl leading-none';

  return (
    <div className="flex items-center gap-3.5">
      <div className={`${iconClass} relative shrink-0 overflow-hidden border border-[#f2b84b]/40 bg-[#0f3d36] shadow-lg`}>
        {!imgFailed ? (
          <img
            src={ICON_SRC}
            alt="Logo Calon CEO"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <svg viewBox="0 0 128 128" className="h-full w-full" fill="none">
            <rect width="128" height="128" fill="#0f3d36" />
            <path d="M64 16L108 60L64 104L20 60L64 16Z" fill="#f7f4ec" stroke="#f2b84b" strokeWidth="5" />
            <path d="M64 50L78 66H70V84H58V66H50L64 50Z" fill="#f2b84b" />
          </svg>
        )}
      </div>
      <div className="flex flex-col text-left">
        <div className={`font-display font-extrabold tracking-tight text-[#f7f4ec] ${titleClass}`}>
          Calon <span className="text-[#f2b84b]">CEO</span>
        </div>
        {showSubtitle && (
          <span className="mt-1 text-xs font-medium tracking-wide text-[#c3d4cf]">
            Simulasi Kehidupan 3D Indonesia
          </span>
        )}
      </div>
    </div>
  );
};
