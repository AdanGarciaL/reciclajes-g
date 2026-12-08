import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  DEFAULT_LANG,
  LANG_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  resolveLangCode,
  getLanguageMeta,
  translate,
} from './translations';

const LanguageContext = createContext({
  lang: DEFAULT_LANG,
  langMeta: SUPPORTED_LANGUAGES[0],
  languages: SUPPORTED_LANGUAGES,
  setLanguage: () => {},
  t: (key, params) => translate(DEFAULT_LANG, key, params),
});

function getInitialLanguage() {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang');
    if (urlLang) {
      const resolved = resolveLangCode(urlLang);
      localStorage.setItem(LANG_STORAGE_KEY, resolved);
      return resolved;
    }
  } catch {
    // ignore
  }
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved) return resolveLangCode(saved);
  } catch {
    // ignore
  }
  return DEFAULT_LANG;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(getInitialLanguage);

  const langMeta = useMemo(() => getLanguageMeta(lang), [lang]);

  useEffect(() => {
    try {
      document.documentElement.setAttribute('lang', lang);
      document.title = translate(lang, 'appTitle');
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setLanguage = useCallback((nextLang) => {
    const clean = resolveLangCode(nextLang);
    setLangState(clean);
  }, []);

  const t = useCallback(
    (key, params) => translate(lang, key, params),
    [lang]
  );

  const value = useMemo(
    () => ({
      lang,
      langMeta,
      languages: SUPPORTED_LANGUAGES,
      setLanguage,
      t,
    }),
    [lang, langMeta, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  return useContext(LanguageContext);
}
