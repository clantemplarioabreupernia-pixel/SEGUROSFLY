import React, { useEffect, useState } from 'react';
import { SegurosFlyEmblem } from './SegurosFlyLogo';

interface LivingDiamondBugProps {
  className?: string;
  size?: 'micro' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  showText?: boolean;
}

export const LivingDiamondBug: React.FC<LivingDiamondBugProps> = ({
  className = '',
  size = 'micro',
  interactive = true,
  showText = true,
}) => {
  const [shimmerOffset, setShimmerOffset] = useState(0);

  useEffect(() => {
    let animId: number;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = (now - start) / 1000;
      setShimmerOffset((elapsed % 4) / 4);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, []);

  const config = {
    micro: { emblemPx: 38, textSize: 'text-base', subSize: 'text-[13px]', padding: 'px-3 py-2', gap: 'gap-2' },
    sm: { emblemPx: 44, textSize: 'text-base', subSize: 'text-[13px]', padding: 'px-3.5 py-2', gap: 'gap-2.5' },
    md: { emblemPx: 54, textSize: 'text-lg', subSize: 'text-sm', padding: 'px-4 py-2.5', gap: 'gap-3' },
    lg: { emblemPx: 68, textSize: 'text-xl', subSize: 'text-sm', padding: 'px-5 py-3', gap: 'gap-3' },
  }[size];

  return (
    <div
      className={`relative inline-flex items-center ${config.gap} ${config.padding} rounded-2xl bg-[#123550]/95 backdrop-blur-md border border-[#F8B133] shadow-lg select-none transition-all ${
        interactive ? 'hover:scale-105' : ''
      } ${className}`}
    >
      <div
        className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none opacity-25"
        style={{
          background: `linear-gradient(115deg, transparent ${shimmerOffset * 100 - 20}%, rgba(255,255,255,0.65) ${shimmerOffset * 100}%, transparent ${shimmerOffset * 100 + 20}%)`,
        }}
      />

      <div className="relative shrink-0 inline-flex items-center justify-center bg-white rounded-xl p-1">
        <SegurosFlyEmblem sizePx={config.emblemPx} />
      </div>

      {showText && (
        <div className="flex flex-col text-left leading-tight">
          <div className="inline-flex items-center gap-2">
            <span className={`font-black tracking-tight ${config.textSize} text-white`}>
              SEGUROSFLY <span className="text-[#F8B133]">TV</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0" />
          </div>
          <div className="inline-flex items-center gap-2 mt-0.5">
            <span className={`font-bold tracking-wide text-[#F8B133] ${config.subSize}`}>
              ASISTENCIA +190 PAÍSES
            </span>
            <span className="text-[13px] font-extrabold bg-[#F8B133] text-[#123550] px-1.5 py-0.5 rounded-lg">
              HD
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
