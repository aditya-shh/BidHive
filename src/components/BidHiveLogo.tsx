import React, { useState } from 'react';

interface BidHiveLogoProps {
  variant?: 'compact' | 'full';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'light' | 'dark';
  className?: string;
}

const LOGO_SRC = '/assets/aistudio/bidhive_e3f76b56.png';

export default function BidHiveLogo({ variant = 'compact', size = 'md', theme = 'light', className = '' }: BidHiveLogoProps) {
  const [imgError, setImgError] = useState(false);

  const compactHeightClasses = {
    sm: 'h-8',
    md: 'h-10',
    lg: 'h-12',
    xl: 'h-14',
  }[size] || 'h-10';

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        {!imgError ? (
          <div className="rounded-lg overflow-hidden bg-[#040805] border border-slate-800/90 shadow-xs px-1.5 py-0.5 flex items-center justify-center shrink-0">
            <img
              src={LOGO_SRC}
              alt="BidHive Nepal"
              className={`${compactHeightClasses} w-auto object-contain`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
            />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-600 via-emerald-500 to-lime-400 text-white flex items-center justify-center font-extrabold shadow-2xs shrink-0">
              BH
            </div>
            <div className="flex flex-col leading-none">
              <span className={`font-black text-lg tracking-tight ${theme === 'dark' ? 'text-white' : 'text-[#18181B]'}`}>
                Bid<span className="text-emerald-600">Hive</span>
              </span>
              <span className={`text-[9px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'}`}>
                Buy • Sell • Bid
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full logo for Auth / Portal / Header banners
  return (
    <div className={`flex flex-col items-center text-center select-none ${className}`}>
      {!imgError ? (
        <div className="rounded-2xl overflow-hidden bg-[#040805] border border-slate-800 shadow-md px-3 py-2 mb-2">
          <img
            src={LOGO_SRC}
            alt="BidHive Nepal"
            className="h-20 sm:h-24 w-auto object-contain mx-auto"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        </div>
      ) : (
        <>
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-lime-400 text-white flex items-center justify-center font-black text-xl shadow-sm mb-2">
            BH
          </div>
          <h1 className={`text-2xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-[#18181B]'}`}>
            Bid<span className="text-emerald-500">Hive</span>
          </h1>
        </>
      )}
      <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-[#6B7280]'}`}>
        Second-Hand Auctions in Nepal
      </p>
    </div>
  );
}
