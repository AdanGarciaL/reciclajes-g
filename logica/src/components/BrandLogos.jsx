import React from 'react';

// Emblemas y logotipos vectoriales de fabricantes de memoria IC (100% offline, nítidos en modo oscuro y claro)
export function resolveBrandKey(rawName = '') {
  const s = String(rawName || '').toLowerCase();
  if (s.includes('samsung')) return 'Samsung';
  if (s.includes('apple') || s.includes('iphone')) return 'iPhone';
  if (s.includes('hynix')) return 'SK Hynix';
  if (s.includes('micron')) return 'Micron';
  if (s.includes('sandisk') || s.includes('western') || s.includes('wd')) return 'SanDisk';
  if (s.includes('kioxia') || s.includes('toshiba')) return 'Kioxia';
  if (s.includes('kingston')) return 'Kingston';
  if (s.includes('foresee') || s.includes('longsys')) return 'FORESEE';
  if (s.includes('ymtc') || s.includes('yangtze')) return 'YMTC';
  return 'Otras';
}

export default function BrandLogoBadge({ brand, size = 'md', showWordmark = true }) {
  const key = resolveBrandKey(brand);
  const isSm = size === 'sm';
  const boxCls = isSm ? 'h-6 px-2 rounded-lg' : 'h-9 px-3 rounded-xl';

  if (key === 'Samsung') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center shrink-0 ${boxCls} bg-[#1428A0] border border-[#3b55e6]/60 shadow-sm`}
        aria-label="Samsung"
      >
        <svg viewBox="0 0 112 24" className={isSm ? 'h-3.5 w-auto' : 'h-4 w-auto'} fill="none">
          <ellipse cx="56" cy="12" rx="53" ry="10.5" fill="#1428A0" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <text
            x="56"
            y="16.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Inter, Arial, sans-serif"
            fontWeight="900"
            fontSize="13.5"
            letterSpacing="1.6"
          >
            SAMSUNG
          </text>
        </svg>
      </span>
    );
  }

  if (key === 'SK Hynix') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center gap-1.5 shrink-0 ${boxCls} bg-[#161922] border border-[#EA002C]/55 shadow-sm`}
        aria-label="SK hynix"
      >
        <svg viewBox="0 0 24 22" className={isSm ? 'h-3.5 w-3.5' : 'h-4 w-4'} fill="none">
          <path d="M12 11C9 5 2 4 2 9.5C2 13 6.5 14 12 11Z" fill="#EA002C" />
          <path d="M12 11C15 5 22 4 22 9.5C22 13 17.5 14 12 11Z" fill="#F47725" />
          <path d="M12 11C9.5 15.5 6 19 8.5 20.5C10.5 21.5 12 17.5 12 11Z" fill="#F47725" />
          <path d="M12 11C14.5 15.5 18 19 15.5 20.5C13.5 21.5 12 17.5 12 11Z" fill="#EA002C" />
        </svg>
        {showWordmark && (
          <span className={`font-sans font-black tracking-tight text-white leading-none ${isSm ? 'text-[11px]' : 'text-xs'}`}>
            <span className="text-[#FF3B57]">SK</span> hynix
          </span>
        )}
      </span>
    );
  }

  if (key === 'Micron') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center gap-1.5 shrink-0 ${boxCls} bg-[#0B2241] border border-[#00A4E4]/55 shadow-sm`}
        aria-label="Micron"
      >
        <svg viewBox="0 0 28 22" className={isSm ? 'h-3.5 w-4' : 'h-4 w-5'} fill="none">
          <ellipse
            cx="14"
            cy="11"
            rx="12"
            ry="5.5"
            transform="rotate(-22 14 11)"
            stroke="#00B8F4"
            strokeWidth="2.1"
          />
          <text
            x="14"
            y="15"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Inter, Arial, sans-serif"
            fontWeight="900"
            fontSize="11.5"
          >
            M
          </text>
        </svg>
        {showWordmark && (
          <span className={`font-sans font-extrabold tracking-tight text-white leading-none ${isSm ? 'text-[11px]' : 'text-xs'}`}>
            Micron
          </span>
        )}
      </span>
    );
  }

  if (key === 'SanDisk') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center shrink-0 ${boxCls} bg-[#CC1417] border border-[#ff5c5f]/55 shadow-sm`}
        aria-label="SanDisk / WD"
      >
        <span className={`font-sans font-black tracking-tight text-white leading-none ${isSm ? 'text-[11px]' : 'text-xs'}`}>
          SanDisk<span className="opacity-80 font-bold ml-1">WD</span>
        </span>
      </span>
    );
  }

  if (key === 'Kioxia') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center gap-1.5 shrink-0 ${boxCls} bg-[#1A1A22] border border-[#00A6E0]/55 shadow-sm`}
        aria-label="KIOXIA / Toshiba"
      >
        <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-[#00A6E0] via-[#E60012] to-[#F59E0B] shrink-0" />
        {showWordmark && (
          <span className={`font-sans font-black tracking-widest text-white leading-none ${isSm ? 'text-[10.5px]' : 'text-xs'}`}>
            KIOXIA
          </span>
        )}
      </span>
    );
  }

  if (key === 'iPhone') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center gap-1.5 shrink-0 ${boxCls} bg-[#18181B] border border-zinc-400/45 shadow-sm`}
        aria-label="Apple / iPhone"
      >
        <svg viewBox="0 0 24 24" className={isSm ? 'h-3.5 w-3.5' : 'h-4 w-4'} fill="#FFFFFF">
          <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
        </svg>
        {showWordmark && (
          <span className={`font-sans font-bold tracking-tight text-white leading-none ${isSm ? 'text-[11px]' : 'text-xs'}`}>
            Apple
          </span>
        )}
      </span>
    );
  }

  if (key === 'Kingston') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center shrink-0 ${boxCls} bg-[#B91C1C] border border-red-400/50 shadow-sm`}
        aria-label="Kingston"
      >
        <span className={`font-sans font-black tracking-tight text-white leading-none ${isSm ? 'text-[11px]' : 'text-xs'}`}>
          Kingston
        </span>
      </span>
    );
  }

  if (key === 'FORESEE') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center shrink-0 ${boxCls} bg-[#0F4C81] border border-sky-400/50 shadow-sm`}
        aria-label="FORESEE"
      >
        <span className={`font-mono font-black tracking-wider text-white leading-none ${isSm ? 'text-[10.5px]' : 'text-xs'}`}>
          FORESEE
        </span>
      </span>
    );
  }

  if (key === 'YMTC') {
    return (
      <span
        className={`brand-logo-chip inline-flex items-center justify-center shrink-0 ${boxCls} bg-[#1E3A8A] border border-blue-400/50 shadow-sm`}
        aria-label="YMTC"
      >
        <span className={`font-mono font-black tracking-widest text-white leading-none ${isSm ? 'text-[10.5px]' : 'text-xs'}`}>
          YMTC
        </span>
      </span>
    );
  }

  return (
    <span
      className={`brand-logo-chip inline-flex items-center justify-center gap-1 shrink-0 ${boxCls} bg-[#0F3522] border border-emerald-400/45 shadow-sm`}
      aria-label="Otras marcas IC"
    >
      <svg viewBox="0 0 20 20" className={isSm ? 'h-3.5 w-3.5' : 'h-4 w-4'} fill="none">
        <rect x="4" y="4" width="12" height="12" rx="2.5" stroke="#3FD86A" strokeWidth="1.8" />
        <rect x="7.5" y="7.5" width="5" height="5" rx="1" fill="#3FD86A" />
      </svg>
      {showWordmark && (
        <span className={`font-mono font-black text-emerald-200 leading-none ${isSm ? 'text-[10.5px]' : 'text-xs'}`}>
          IC+
        </span>
      )}
    </span>
  );
}
