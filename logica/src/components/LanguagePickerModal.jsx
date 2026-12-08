import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, Check, Volume2, Globe, Sparkles } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import CountryFlag from './CountryFlag';

export default function LanguagePickerModal({ isOpen, onClose, onSelectLanguage }) {
  const { lang, langMeta, languages, setLanguage, t } = useI18n();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const filteredLanguages = useMemo(() => {
    const q = search
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (!q) return languages;
    return languages.filter((item) => {
      const hay = `${item.code} ${item.iso} ${item.nativeName} ${item.spanishName || ''} ${item.regionHint || ''} ${item.keywords || ''}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [languages, search]);

  if (!isOpen) return null;

  function handleChoose(opt) {
    setLanguage(opt.code);
    if (onSelectLanguage) onSelectLanguage(opt);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('langModalTitle')}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-t-3xl sm:rounded-3xl pro-panel-elevated border-emerald-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[88dvh] animate-result-pop safe-drawer-pad sm:pt-0 sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="brand-top-accent" aria-hidden="true" />

        {/* Cabecera Ejecutiva */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-emerald-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-[#3FD86A] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-black text-white text-base sm:text-lg leading-tight">
                  {t('langModalTitle')}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-mono text-[11px] font-black">
                  {languages.length}
                </span>
              </div>
              <p className="text-xs text-emerald-200/75 truncate mt-0.5">
                {t('langModalSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeWindow')}
            className="touch-target p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-gray-200 flex items-center justify-center shrink-0 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Idioma Activo Destacado + Buscador Instantáneo */}
        <div className="px-4 sm:px-5 pt-3.5 pb-2.5 space-y-3 shrink-0">
          <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-emerald-500/10 to-transparent border border-emerald-400/40 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-1 rounded-lg bg-black/30 border border-emerald-400/40 shadow-md shrink-0">
                <CountryFlag code={langMeta.code} className="w-10 h-7" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-white text-sm sm:text-base leading-tight">
                    {langMeta.nativeName}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#3FD86A] text-black font-mono font-black text-[10px] uppercase inline-flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    {t('langActiveBadge')}
                  </span>
                </div>
                <div className="text-xs text-emerald-200/80 truncate mt-0.5">
                  {langMeta.regionHint}
                </div>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-xl pro-inset text-xs font-mono font-bold text-emerald-300 inline-flex items-center gap-1.5 shrink-0">
              <Volume2 className="w-3.5 h-3.5 text-[#3FD86A]" />
              <span>
                {t('langVoiceBadge')}: {langMeta.speechLocale}
              </span>
            </span>
          </div>

          {/* Buscador rápido por idioma o país */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#3FD86A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('langSearchPlaceholder')}
              aria-label={t('langSearchPlaceholder')}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl pro-inset text-base sm:text-sm text-white placeholder:text-emerald-200/45 focus:outline-none focus:border-[#3FD86A] transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={t('clearSearchAria')}
                className="touch-target absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Cuadrícula Dinámica de 15 Idiomas con Banderas HD */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 pb-5 pt-1">
          {filteredLanguages.length === 0 ? (
            <div className="py-10 text-center text-sm font-bold text-emerald-200/75">
              {t('langNoMatch')}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {filteredLanguages.map((opt) => {
                const active = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    data-lang-option={opt.code}
                    onClick={() => handleChoose(opt)}
                    aria-pressed={active}
                    className={`lang-flag-card group relative p-3 rounded-2xl border text-left flex flex-col gap-2 transition-all duration-150 active:scale-[0.97] ${
                      active
                        ? 'bg-[#3FD86A] border-emerald-200 text-black shadow-[0_8px_24px_rgba(63,216,106,0.34)]'
                        : 'pro-inset hover:border-[#3FD86A]/65 hover:-translate-y-0.5 text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <CountryFlag
                        code={opt.code}
                        className="w-8 h-[22px] transition-transform duration-150 group-hover:scale-105"
                      />
                      {active ? (
                        <span className="keep-dark w-5 h-5 rounded-full bg-black flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3] text-[#3FD86A]" />
                        </span>
                      ) : (
                        <span className="font-mono font-black text-[10px] px-1.5 py-0.5 rounded-md bg-white/10 text-emerald-300">
                          {opt.iso}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div
                        className={`font-black text-sm leading-tight truncate ${
                          active ? 'text-black' : 'text-white'
                        }`}
                      >
                        {opt.nativeName}
                      </div>
                      <div
                        className={`text-[11px] font-semibold truncate mt-0.5 ${
                          active ? 'text-black/75' : 'text-emerald-200/70'
                        }`}
                      >
                        {opt.regionHint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
