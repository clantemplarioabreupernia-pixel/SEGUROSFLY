import React from 'react';

export const SegurosFlyEmblem: React.FC<{
  className?: string;
  sizePx?: number;
  animated?: boolean;
}> = ({ className = '', sizePx = 44, animated = true }) => (
  <div
    className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
    style={{ width: sizePx, height: sizePx }}
  >
    <svg
      viewBox="0 0 120 120"
      fill="none"
      className={`w-full h-full overflow-visible ${animated ? 'sf-logo-salute' : ''}`}
      aria-label="Emblema Seguros Fly"
    >
      <path
        className={animated ? 'sf-wing-1' : undefined}
        d="M26 6 C46 22, 68 46, 76 68 C54 58, 34 40, 22 24 C20 16, 22 10, 26 6 Z"
        fill="#123550"
      />
      <path
        className={animated ? 'sf-wing-2' : undefined}
        d="M20 34 C40 48, 60 66, 68 82 C48 75, 30 62, 20 48 C18 42, 18 38, 20 34 Z"
        fill="#123550"
      />
      <path
        className={animated ? 'sf-wing-3' : undefined}
        d="M24 58 C40 69, 54 81, 60 93 C44 88, 30 78, 24 68 Z"
        fill="#123550"
      />
      <path d="M36 82 C47 89, 55 97, 56 107 C45 104, 37 97, 36 82 Z" fill="#123550" />
      <g className={animated ? 'sf-orbit-arrow' : undefined}>
        <path
          d="M22 66 C4 84, 18 98, 54 84 C88 70, 108 42, 92 30 C84 24, 72 25, 62 28"
          stroke="#F8B133"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M66 21 L54 29 L67 34 Z" fill="#F8B133" />
      </g>
    </svg>
  </div>
);

export const SegurosFlyLogo: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl' | string;
  showText?: boolean;
  className?: string;
}> = ({ size = 'md', showText = true, className = '' }) => {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 48 : size === 'xl' ? 58 : 40;
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <div
      className={`inline-flex items-center gap-3 select-none bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm ${className}`}
    >
      <SegurosFlyEmblem sizePx={iconSize} />
      {showText && (
        <span className={`font-extrabold tracking-tight text-[#123550] ${textSize}`}>
          Seguros <span className="text-[#F8B133]">Fly</span>
        </span>
      )}
      <span className="inline-flex items-center gap-1.5 px-3 py-1 text-[13px] font-extrabold bg-[#123550] text-[#F8B133] rounded-xl uppercase tracking-wider">
        TV EN VIVO
      </span>
    </div>
  );
};