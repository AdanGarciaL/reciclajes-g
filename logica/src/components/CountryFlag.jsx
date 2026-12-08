import React from 'react';

// Banderas vectoriales SVG de alta definición (100% offline, nítidas en Windows, Android, iPhone y Mac)
export default function CountryFlag({ code = 'es', className = 'w-6 h-4' }) {
  const baseCls = `${className} rounded-[4px] overflow-hidden shadow-sm ring-1 ring-black/25 shrink-0 inline-block`;

  switch (code) {
    // México (Español)
    case 'es':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="12" height="24" x="0" fill="#006847" />
          <rect width="12" height="24" x="12" fill="#FFFFFF" />
          <rect width="12" height="24" x="24" fill="#CE1126" />
          <circle cx="18" cy="12" r="2.7" fill="#8B5A2B" />
          <path d="M15.4 13.6c1.1 1.3 4.1 1.3 5.2 0" stroke="#006847" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </svg>
      );

    // Estados Unidos (English)
    case 'en':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#FFFFFF" />
          <rect y="0" width="36" height="2" fill="#B22234" />
          <rect y="4" width="36" height="2" fill="#B22234" />
          <rect y="8" width="36" height="2" fill="#B22234" />
          <rect y="12" width="36" height="2" fill="#B22234" />
          <rect y="16" width="36" height="2" fill="#B22234" />
          <rect y="20" width="36" height="2" fill="#B22234" />
          <rect y="22.2" width="36" height="1.8" fill="#B22234" />
          <rect width="15.5" height="13" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="3" cy="2.8" r="0.85" /><circle cx="6.2" cy="2.8" r="0.85" /><circle cx="9.4" cy="2.8" r="0.85" /><circle cx="12.6" cy="2.8" r="0.85" />
            <circle cx="4.6" cy="5.4" r="0.85" /><circle cx="7.8" cy="5.4" r="0.85" /><circle cx="11" cy="5.4" r="0.85" />
            <circle cx="3" cy="8" r="0.85" /><circle cx="6.2" cy="8" r="0.85" /><circle cx="9.4" cy="8" r="0.85" /><circle cx="12.6" cy="8" r="0.85" />
            <circle cx="4.6" cy="10.5" r="0.85" /><circle cx="7.8" cy="10.5" r="0.85" /><circle cx="11" cy="10.5" r="0.85" />
          </g>
        </svg>
      );

    // Hungría (Magyar)
    case 'hu':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="8" y="0" fill="#CE2939" />
          <rect width="36" height="8" y="8" fill="#FFFFFF" />
          <rect width="36" height="8" y="16" fill="#477050" />
        </svg>
      );

    // China (中文)
    case 'zh':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#DE2910" />
          <polygon points="7,3.2 8.1,6.5 11.6,6.5 8.8,8.5 9.9,11.8 7,9.8 4.1,11.8 5.2,8.5 2.4,6.5 5.9,6.5" fill="#FFDE00" />
          <circle cx="13.5" cy="3.6" r="1" fill="#FFDE00" />
          <circle cx="15.3" cy="6.2" r="1" fill="#FFDE00" />
          <circle cx="15.1" cy="9.4" r="1" fill="#FFDE00" />
          <circle cx="13.1" cy="11.7" r="1" fill="#FFDE00" />
        </svg>
      );

    // Brasil (Português)
    case 'pt':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#009B3A" />
          <polygon points="18,3 32,12 18,21 4,12" fill="#FEDF00" />
          <circle cx="18" cy="12" r="5" fill="#002776" />
          <path d="M13.5 11.2c2.8-1 6.3-.6 9.1 1.4" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
        </svg>
      );

    // Francia (Français)
    case 'fr':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="12" height="24" x="0" fill="#0055A4" />
          <rect width="12" height="24" x="12" fill="#FFFFFF" />
          <rect width="12" height="24" x="24" fill="#EF4135" />
        </svg>
      );

    // Alemania (Deutsch)
    case 'de':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="8" y="0" fill="#111111" />
          <rect width="36" height="8" y="8" fill="#DD0000" />
          <rect width="36" height="8" y="16" fill="#FFCE00" />
        </svg>
      );

    // Italia (Italiano)
    case 'it':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="12" height="24" x="0" fill="#009246" />
          <rect width="12" height="24" x="12" fill="#FFFFFF" />
          <rect width="12" height="24" x="24" fill="#CE2B37" />
        </svg>
      );

    // Rusia (Русский)
    case 'ru':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="8" y="0" fill="#FFFFFF" />
          <rect width="36" height="8" y="8" fill="#0039A6" />
          <rect width="36" height="8" y="16" fill="#D52B1E" />
        </svg>
      );

    // Japón (日本語)
    case 'ja':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#FFFFFF" />
          <circle cx="18" cy="12" r="6.3" fill="#BC002D" />
        </svg>
      );

    // Corea del Sur (한국어)
    case 'ko':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#FFFFFF" />
          <circle cx="18" cy="12" r="5.4" fill="#CD2E3A" />
          <path d="M12.6 12a5.4 5.4 0 0 0 10.8 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 0-5.4 0z" fill="#0047A0" />
          <g stroke="#111111" strokeWidth="1.2" strokeLinecap="square">
            <line x1="6.5" y1="7.5" x2="10.2" y2="4.2" />
            <line x1="8" y1="9" x2="11.7" y2="5.7" />
            <line x1="25.8" y1="4.2" x2="29.5" y2="7.5" />
            <line x1="24.3" y1="5.7" x2="28" y2="9" />
            <line x1="6.5" y1="16.5" x2="10.2" y2="19.8" />
            <line x1="8" y1="15" x2="11.7" y2="18.3" />
            <line x1="25.8" y1="19.8" x2="29.5" y2="16.5" />
            <line x1="24.3" y1="18.3" x2="28" y2="15" />
          </g>
        </svg>
      );

    // Polonia (Polski)
    case 'pl':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="12" y="0" fill="#FFFFFF" />
          <rect width="36" height="12" y="12" fill="#DC143C" />
        </svg>
      );

    // Turquía (Türkçe)
    case 'tr':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#E30A17" />
          <circle cx="14.2" cy="12" r="5.6" fill="#FFFFFF" />
          <circle cx="15.8" cy="12" r="4.5" fill="#E30A17" />
          <polygon points="22.8,9.3 23.6,11.3 25.8,11.3 24,12.6 24.7,14.7 22.8,13.4 20.9,14.7 21.6,12.6 19.8,11.3 22,11.3" fill="#FFFFFF" />
        </svg>
      );

    // Vietnam (Tiếng Việt)
    case 'vi':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#DA251D" />
          <polygon points="18,4.6 19.8,9.8 25.3,9.8 20.8,13 22.5,18.2 18,15 13.5,18.2 15.2,13 10.7,9.8 16.2,9.8" fill="#FFFF00" />
        </svg>
      );

    // India (हिन्दी)
    case 'hi':
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="8" y="0" fill="#FF9933" />
          <rect width="36" height="8" y="8" fill="#FFFFFF" />
          <rect width="36" height="8" y="16" fill="#138808" />
          <circle cx="18" cy="12" r="2.7" fill="none" stroke="#000080" strokeWidth="1.1" />
          <circle cx="18" cy="12" r="0.8" fill="#000080" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 36 24" className={baseCls} aria-hidden="true">
          <rect width="36" height="24" fill="#0B3B22" />
          <circle cx="18" cy="12" r="6" fill="none" stroke="#3FD86A" strokeWidth="1.6" />
        </svg>
      );
  }
}
