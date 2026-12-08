import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search,
  Volume2,
  VolumeX,
  Database,
  X,
  CheckCircle2,
  Layers,
  Eye,
  AlertTriangle,
  Download,
  Smartphone,
  Share,
  Pencil,
  ChevronRight,
  GitBranch,
  TrendingUp,
  Cpu,
  Cloud,
  RefreshCw,
  SlidersHorizontal,
  WifiOff,
  Clock,
  Info,
  Globe,
  Sun,
  Moon,
  ChevronDown,
} from 'lucide-react';
import {
  decodeChipOffline,
  searchChipsInstant,
  lookupOnlineFallbackAndLearn,
  getDatabaseStats,
  normalizeCode,
  detectCpuInsteadOfMemory,
  analyzeChipVariants,
  recordChipUsage,
  getMostSearchedChips,
  getAdaptiveQuickPrefixes,
  syncCloudDatabaseBidirectional,
  subscribeToCloudRealtime,
  getCloudSyncStatus,
  safeGetStorage,
  safeSetStorage,
} from './services/icEngine';
import { speakChipResult, playDetectionBeep, stopSpeaking } from './services/voiceService';
import {
  reportGlobalChipHit,
  reportGlobalMissingCode,
  pullGlobalTrends,
  subscribeToGlobalTrendsRealtime,
  getGlobalMissingDemandedCodes,
  isValidMissingChipCandidate,
} from './services/globalTrends';
import AdminDatabaseModal from './components/AdminDatabaseModal';
import BrandTablesView, { highlightCodeDifference } from './components/BrandTablesView';
import VisualTutorialView from './components/VisualTutorialView';
import AppSettingsDrawer from './components/AppSettingsDrawer';
import BrandLogoBadge from './components/BrandLogos';
import CountryFlag from './components/CountryFlag';
import LanguagePickerModal from './components/LanguagePickerModal';
import { useI18n } from './i18n/LanguageContext';

const TEXT_SCALE_OPTIONS = [
  { id: 'compact', shortLabel: 'A-', fullKey: 'scaleCompactFull' },
  { id: 'normal', shortLabel: 'A', fullKey: 'scaleNormalFull' },
  { id: 'large', shortLabel: 'A+', fullKey: 'scaleLargeFull' },
  { id: 'xlarge', shortLabel: 'A++', fullKey: 'scaleXlargeFull' },
];

function triggerHaptic(pattern) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore on unsupported devices (iOS / Desktop)
  }
}

export function getCapacityTheme(storageStr, t = null) {
  const tr = (key, fallback) => (t ? t(key) : fallback);
  const s = String(storageStr || '').toUpperCase().trim();
  const num = parseInt(s.replace(/\D/g, ''), 10) || 0;
  if (s.includes('TB') || num >= 512) {
    return {
      badge: 'bg-rose-500 text-white border-rose-300 shadow-[0_0_24px_rgba(244,63,94,0.42)]',
      band: 'bg-rose-500 text-white keep-dark',
      card: 'border-rose-500/85 bg-gradient-to-br from-[#280914] via-[#0d1812] to-[#050b07]',
      accentText: 'text-rose-300',
      dot: 'bg-rose-400',
      tierLabel: tr('tierHigh512', 'ALTA CAPACIDAD (512GB–2TB)'),
    };
  }
  if (num === 256) {
    return {
      badge: 'bg-purple-500 text-white border-purple-300 shadow-[0_0_24px_rgba(168,85,247,0.42)]',
      band: 'bg-purple-500 text-white keep-dark',
      card: 'border-purple-500/85 bg-gradient-to-br from-[#1f0b33] via-[#0d1812] to-[#050b07]',
      accentText: 'text-purple-300',
      dot: 'bg-purple-400',
      tierLabel: tr('tierHigh256', 'CAPACIDAD SUPERIOR (256 GB)'),
    };
  }
  if (num === 128) {
    return {
      badge: 'bg-amber-400 text-black border-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.4)]',
      band: 'bg-amber-400 text-black',
      card: 'border-amber-400/90 bg-gradient-to-br from-[#281b05] via-[#0d1812] to-[#050b07]',
      accentText: 'text-amber-300',
      dot: 'bg-amber-400',
      tierLabel: tr('tierHigh128', 'CAPACIDAD ALTA (128 GB)'),
    };
  }
  if (num === 64) {
    return {
      badge: 'bg-emerald-400 text-black border-emerald-200 shadow-[0_0_26px_rgba(52,211,153,0.45)]',
      band: 'bg-emerald-400 text-black',
      card: 'border-emerald-400/90 bg-gradient-to-br from-[#07301d] via-[#0b1a11] to-[#050a07]',
      accentText: 'text-emerald-300',
      dot: 'bg-emerald-400',
      tierLabel: tr('tierStd64', 'CAPACIDAD ESTÁNDAR (64 GB)'),
    };
  }
  if (num === 32) {
    return {
      badge: 'bg-cyan-400 text-black border-cyan-200 shadow-[0_0_22px_rgba(34,211,238,0.4)]',
      band: 'bg-cyan-400 text-black',
      card: 'border-cyan-400/85 bg-gradient-to-br from-[#062830] via-[#0b1812] to-[#050a07]',
      accentText: 'text-cyan-300',
      dot: 'bg-cyan-400',
      tierLabel: tr('tierMid32', 'CAPACIDAD MEDIA (32 GB)'),
    };
  }
  return {
    badge: 'bg-sky-400 text-black border-sky-200 shadow-[0_0_22px_rgba(56,189,248,0.4)]',
    band: 'bg-sky-400 text-black',
    card: 'border-sky-400/85 bg-gradient-to-br from-[#072233] via-[#0b1812] to-[#050a07]',
    accentText: 'text-sky-300',
    dot: 'bg-sky-400',
    tierLabel: tr('tierBasic16', 'CAPACIDAD BÁSICA (4–16 GB)'),
  };
}

function getChipTypeInfo(chip, t = null) {
  const tr = (key, fallback) => (t ? t(key) : fallback);
  const raw = String(chip?.type || 'IC').toUpperCase();
  if (raw.includes('UMCP')) return { badge: 'uMCP', desc: tr('typeUmcpDesc', 'UFS + RAM Integrada') };
  if (raw.includes('EMCP')) return { badge: 'eMCP', desc: tr('typeEmcpDesc', 'eMMC + RAM Integrada') };
  if (raw.includes('EMMC')) return { badge: 'eMMC', desc: tr('typeEmmcDesc', 'Solo Almacenamiento') };
  if (raw.includes('UFS')) return { badge: 'UFS', desc: tr('typeUfsDesc', 'Flash UFS Alta Velocidad') };
  if (raw.includes('NVME') || raw.includes('NAND') || raw.includes('APPLE')) {
    return { badge: 'NAND', desc: tr('typeNandDesc', 'Memoria Flash iPhone') };
  }
  return { badge: chip?.type || 'IC', desc: tr('typeIcDesc', 'Memoria Flash IC') };
}

export function getBoardTierInfo(chip) {
  if (!chip) return null;
  const typeStr = String(chip.type || '').toUpperCase();
  const techStr = String(chip.tech || '').toUpperCase();
  const mfg = String(chip.manufacturer || chip.brand || '').toUpperCase();

  if (
    mfg.includes('APPLE') ||
    mfg.includes('IPHONE') ||
    typeStr.includes('NVME') ||
    techStr.includes('PCIE') ||
    techStr.includes('APPLE')
  ) {
    return {
      tierKey: 'IPHONE',
      tierName: 'Apple NVMe NAND',
      categoryLabel: 'Lógica iPhone · Memoria NAND',
      boxClass: 'border-amber-400/70 bg-amber-950/45 text-amber-200',
    };
  }

  if (
    typeStr.includes('UMCP') ||
    typeStr.includes('UFS') ||
    techStr.includes('UFS') ||
    techStr.includes('UMCP')
  ) {
    const isUmcp = typeStr.includes('UMCP') || techStr.includes('UMCP');
    const genMatch =
      techStr.match(/UFS\s*(4\.0|3\.1|2\.2|2\.1|2\.0)/i) ||
      typeStr.match(/UFS\s*(4\.0|3\.1|2\.2|2\.1)/i);
    const gen = genMatch ? genMatch[0].toUpperCase() : isUmcp ? 'uMCP' : 'UFS';
    return {
      tierKey: 'UFS',
      tierName: isUmcp ? `uMCP (${gen})` : `UFS Flash (${gen})`,
      categoryLabel: `Memoria Moderna ${isUmcp ? 'uMCP (UFS + RAM)' : 'UFS'}`,
      boxClass: 'border-emerald-400/70 bg-emerald-950/45 text-emerald-200',
    };
  }

  const isEmcp = typeStr.includes('EMCP') || techStr.includes('EMCP');
  const gen = techStr.includes('5.1') ? 'eMMC 5.1' : techStr.includes('5.0') ? 'eMMC 5.0' : 'eMMC';
  return {
    tierKey: 'EMMC',
    tierName: isEmcp ? `eMCP (${gen} + RAM)` : `eMMC (${gen})`,
    categoryLabel: isEmcp ? 'Memoria Estándar eMCP (eMMC + RAM)' : 'Memoria Estándar eMMC',
    boxClass: 'border-sky-400/65 bg-sky-950/40 text-sky-200',
  };
}

function safeDecodeChip(code) {
  try {
    return decodeChipOffline(code);
  } catch (err) {
    console.warn('[Detector IC] Error decodificando código:', err);
    return null;
  }
}

function safeSearchInstant(code, limit = 8) {
  try {
    const res = searchChipsInstant(code, limit);
    return Array.isArray(res) ? res : [];
  } catch (err) {
    console.warn('[Detector IC] Error en búsqueda instantánea:', err);
    return [];
  }
}

export default function App() {
  const { lang, langMeta, t } = useI18n();
  const [activeTab, setActiveTab] = useState('search'); // 'search' | 'tables' | 'tutorial'
  const [catalogInitialScope, setCatalogInitialScope] = useState('ALL');
  const [mobileListTab, setMobileListTab] = useState('popular'); // 'popular' | 'recent'
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [trendsVersion, setTrendsVersion] = useState(0);
  const [isRefreshingTrends, setIsRefreshingTrends] = useState(false);

  const [query, setQuery] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('q') || '').toUpperCase().trim().slice(0, 48);
    } catch {
      return '';
    }
  });
  const [activeResult, setActiveResult] = useState(null);
  const [cpuWarning, setCpuWarning] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [searchErrorMsg, setSearchErrorMsg] = useState('');

  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );

  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    const saved = safeGetStorage('eco_voice_enabled_v1', true);
    return saved !== false;
  });

  const [textScale, setTextScale] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_text_scale_v1');
      if (saved === 'compact' || saved === 'normal' || saved === 'large' || saved === 'xlarge') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'normal';
  });

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_theme_mode_v1');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [toast, setToast] = useState({ msg: '', type: 'success', flagCode: '' });
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg, type = 'success', duration = 2200, flagCode = '') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (!msg) {
      setToast({ msg: '', type: 'success', flagCode: '' });
      return;
    }
    setToast({ msg: String(msg), type, flagCode });
    toastTimerRef.current = setTimeout(() => {
      setToast({ msg: '', type: 'success', flagCode: '' });
      toastTimerRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-text-scale', textScale);
      localStorage.setItem('eco_text_scale_v1', textScale);
    } catch {
      // ignore
    }
  }, [textScale]);

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', themeMode);
      localStorage.setItem('eco_theme_mode_v1', themeMode);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', themeMode === 'light' ? '#edf4ef' : '#030906');
      }
    } catch {
      // ignore
    }
  }, [themeMode]);

  function handleSelectThemeMode(nextTheme) {
    setThemeMode(nextTheme);
    showToast(nextTheme === 'light' ? t('themeLightToast') : t('themeDarkToast'), 'info', 1400);
  }

  function handleSelectLanguage(langOpt) {
    if (!langOpt) return;
    import('./i18n/translations').then(({ translate }) => {
      showToast(
        translate(langOpt.code, 'langChangedToast', { name: langOpt.nativeName }),
        'info',
        2100,
        langOpt.code
      );
    });
  }

  useEffect(() => {
    safeSetStorage('eco_voice_enabled_v1', voiceEnabled);
    if (!voiceEnabled) {
      stopSpeaking();
    }
  }, [voiceEnabled]);

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
    }
    function handleOffline() {
      setIsOnline(false);
      showToast(t('offlineToast'), 'warning', 2600);
    }
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showToast]);

  // Detectar teclado móvil real para esconder la barra inferior mientras escribes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    let baselineHeight = Math.max(window.innerHeight, vv.height);

    function handleViewportResize() {
      if (vv.height > baselineHeight) {
        baselineHeight = vv.height;
      }
      setIsKeyboardOpen(baselineHeight - vv.height > 160);
    }

    function handleOrientationChange() {
      setTimeout(() => {
        baselineHeight = Math.max(window.innerHeight, vv.height);
        setIsKeyboardOpen(false);
      }, 280);
    }

    vv.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    return () => {
      vv.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  function handleSelectTextScale(nextScale) {
    setTextScale(nextScale);
    const found = TEXT_SCALE_OPTIONS.find((o) => o.id === nextScale);
    if (found) {
      showToast(t(found.fullKey), 'info', 1400);
    }
  }

  function cycleTextScale() {
    const scales = TEXT_SCALE_OPTIONS.map((o) => o.id);
    const currentIdx = Math.max(0, scales.indexOf(textScale));
    const nextScale = scales[(currentIdx + 1) % scales.length];
    handleSelectTextScale(nextScale);
  }

  const [usageVersion, setUsageVersion] = useState(0);

  const [recentHistory, setRecentHistory] = useState(() => {
    try {
      const saved = safeGetStorage('eco_recent_history_v1', null);
      if (Array.isArray(saved) && saved.length > 0) {
        const cleanSaved = saved.filter((x) => x && typeof x === 'object' && x.code);
        const isLegacySeedDefault =
          cleanSaved[0]?.code === 'KLM4G1FE3B-B001' && cleanSaved[1]?.code === 'KLM8G1GETF-B041';
        if (cleanSaved.length > 0 && !isLegacySeedDefault) {
          return cleanSaved.slice(0, 6).map((x) => {
            const verified = safeDecodeChip(x.code);
            return {
              ...x,
              storage: verified?.storage || x.storage || x.capacity || '64GB',
              ram: verified?.ram || x.ram,
              manufacturer: verified?.manufacturer || x.manufacturer || x.brand || 'Samsung',
            };
          });
        }
      }
      return getMostSearchedChips(6);
    } catch {
      return [];
    }
  });

  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [editingChipTarget, setEditingChipTarget] = useState(null);
  const [prefillAddCode, setPrefillAddCode] = useState('');
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [dbStats, setDbStats] = useState(() => {
    try {
      return getDatabaseStats();
    } catch {
      return { totalOfflineCount: 25400, customCount: 0, pendingCount: 0, unsyncedCount: 0 };
    }
  });
  const [cloudSyncStatus, setCloudSyncStatus] = useState(() => {
    try {
      return getCloudSyncStatus();
    } catch {
      return { isConnected: false, unsyncedCount: 0, localCount: 0, cloudCount: 0 };
    }
  });
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);

  const refreshCatalogStateAfterSync = useCallback(
    (toastText = '', toastType = 'success') => {
      try {
        setDbStats(getDatabaseStats());
        setCloudSyncStatus(getCloudSyncStatus());
      } catch {
        // ignore
      }
      setCatalogVersion((v) => v + 1);
      setRecentHistory((prev) => {
        if (!Array.isArray(prev) || prev.length === 0) {
          try {
            return getMostSearchedChips(6);
          } catch {
            return [];
          }
        }
        const updated = prev
          .filter((x) => x && x.code)
          .map((x) => {
            const verified = safeDecodeChip(x.code);
            return verified
              ? {
                  ...x,
                  storage: verified.storage || x.storage || x.capacity || '64GB',
                  ram: verified.ram || x.ram,
                  manufacturer: verified.manufacturer || x.manufacturer || x.brand || 'Samsung',
                  type: verified.type || x.type,
                  isCustom: Boolean(verified.isCustom || verified.source === 'custom-db'),
                }
              : x;
          });
        safeSetStorage('eco_recent_history_v1', updated);
        return updated;
      });
      if (toastText) {
        showToast(toastText, toastType, 2600);
      }
    },
    [showToast]
  );

  async function handleInstantCloudSync() {
    if (isCloudSyncing) return;
    if (!isOnline) {
      showToast(t('offlineToast'), 'warning', 2200);
      return;
    }
    setIsCloudSyncing(true);
    try {
      const currentStatus = getCloudSyncStatus();
      if (currentStatus.unsyncedCount > 0 || currentStatus.localCount > 0) {
        const res = await syncCloudDatabaseBidirectional({
          promotePending: false,
          forcePushAllLocal: true,
          reasonNote: 'sincronización directa desde ajustes',
        });
        if (res?.pushed) {
          refreshCatalogStateAfterSync(t('syncDoneToast', { count: res.totalCount }));
          return;
        }
      }
      const res = await syncCloudDatabaseBidirectional({ promotePending: false });
      if (res?.pushed) {
        refreshCatalogStateAfterSync(t('syncActiveToast', { count: res.totalCount }));
      } else if (res?.pulled) {
        refreshCatalogStateAfterSync(t('dbUpdatedToast', { count: res.cloudCount }));
      } else {
        refreshCatalogStateAfterSync(
          t('dbUpToDateToast', { count: res?.cloudCount || getDatabaseStats().customCount }),
          'info'
        );
      }
    } catch {
      showToast(t('offlineSavedToast'), 'warning', 2400);
    } finally {
      setIsCloudSyncing(false);
    }
  }

  async function handleRepairCache() {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.allSettled(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.allSettled(regs.map((r) => r.update()));
      }
      showToast(t('repairCacheToast'), 'info', 1200);
      setTimeout(() => window.location.reload(), 600);
    } catch {
      window.location.reload();
    }
  }

  async function handleRefreshGlobalTrends(showFeedback = true) {
    if (isRefreshingTrends) return;
    if (!isOnline) {
      if (showFeedback) showToast(t('trendsOfflineToast'), 'warning', 2000);
      return;
    }
    setIsRefreshingTrends(true);
    try {
      const res = await pullGlobalTrends();
      setTrendsVersion((v) => v + 1);
      if (showFeedback) {
        showToast(
          res?.ok ? t('trendsGlobalUpdatedToast') : t('trendsLocalUpdatedToast'),
          'info',
          2000
        );
      }
    } finally {
      setIsRefreshingTrends(false);
    }
  }

  // Sincronización en tiempo real de tendencias globales entre todos los dispositivos
  useEffect(() => {
    let cancelled = false;
    let lastPullMs = 0;

    async function syncTrends(force = false) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const now = Date.now();
      if (!force && now - lastPullMs < 40000) return;
      lastPullMs = now;
      try {
        const res = await pullGlobalTrends();
        if (!cancelled && res?.changed) {
          setTrendsVersion((v) => v + 1);
        }
      } catch {
        // ignore offline
      }
    }

    syncTrends(true);

    const unsubTrends = subscribeToGlobalTrendsRealtime(() => {
      if (!cancelled) {
        setTrendsVersion((v) => v + 1);
      }
    });

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncTrends(false);
      }
    }, 45000);

    function handleVisibleTrends() {
      if (document.visibilityState === 'visible') syncTrends(true);
    }
    function handleOnlineTrends() {
      syncTrends(true);
    }

    document.addEventListener('visibilitychange', handleVisibleTrends);
    window.addEventListener('online', handleOnlineTrends);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
      try {
        unsubTrends();
      } catch {
        // ignore
      }
      document.removeEventListener('visibilitychange', handleVisibleTrends);
      window.removeEventListener('online', handleOnlineTrends);
    };
  }, []);

  // Sincronización automática en segundo plano
  useEffect(() => {
    let cancelled = false;
    let lastCheckMs = 0;

    async function syncFromGlobalCloud(force = false) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const now = Date.now();
      if (!force && now - lastCheckMs < 25000) return;
      lastCheckMs = now;
      try {
        const res = await syncCloudDatabaseBidirectional({ promotePending: false });
        if (cancelled || !res?.ok) return;
        setDbStats(getDatabaseStats());
        setCloudSyncStatus(getCloudSyncStatus());
        if (res.pushed) {
          refreshCatalogStateAfterSync(t('syncActiveToast', { count: res.totalCount }), 'success');
        } else if (res.pulled || res.promotedCount > 0) {
          refreshCatalogStateAfterSync(
            res.pulled ? t('cloudUpdatedToast', { count: res.cloudCount }) : '',
            'info'
          );
        }
      } catch {
        // Continúa offline
      }
    }

    syncFromGlobalCloud(true);

    let unsubscribeRealtime = () => {};
    try {
      unsubscribeRealtime = subscribeToCloudRealtime((liveRes) => {
        if (cancelled) return;
        refreshCatalogStateAfterSync(
          t('liveUpdateReceivedToast', { count: liveRes?.cloudCount || '' }),
          'info'
        );
      });
    } catch {
      // ignore
    }

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromGlobalCloud(false);
      }
    }, 30000);

    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        syncFromGlobalCloud(true);
      }
    }
    function handleOnlineSync() {
      syncFromGlobalCloud(true);
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnlineSync);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
      try {
        unsubscribeRealtime();
      } catch {
        // ignore
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnlineSync);
    };
  }, [refreshCatalogStateAfterSync]);

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true
      );
    } catch {
      return false;
    }
  });
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [installPlatformTab, setInstallPlatformTab] = useState(() => {
    if (typeof navigator === 'undefined') return 'android';
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'pc';
  });

  function openAddModal() {
    setEditingChipTarget(null);
    setPrefillAddCode('');
    setIsAdminOpen(true);
  }

  function openAddModalWithCode(codeStr) {
    setEditingChipTarget(null);
    setPrefillAddCode(normalizeCode(codeStr || ''));
    setIsAdminOpen(true);
  }

  function openEditChipModal(chip) {
    if (!chip) return;
    setPrefillAddCode('');
    setEditingChipTarget(chip);
    setIsAdminOpen(true);
  }

  const inputRef = useRef(null);
  const lastSpokenCodeRef = useRef('');
  const lastRecordedScanRef = useRef('');

  const mostSearchedChips = useMemo(() => {
    try {
      const list = getMostSearchedChips(6);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [usageVersion, catalogVersion, trendsVersion]);

  const adaptivePrefixes = useMemo(() => {
    try {
      const list = getAdaptiveQuickPrefixes(12);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [usageVersion, catalogVersion, trendsVersion]);

  const missingDemandedCodes = useMemo(() => {
    try {
      return getGlobalMissingDemandedCodes(safeDecodeChip, 12);
    } catch {
      return [];
    }
  }, [trendsVersion, catalogVersion]);

  const dynamicSearchPlaceholder = useMemo(() => {
    const topCodes = mostSearchedChips.slice(0, 2).map((c) => c.code);
    if (topCodes.length > 0) {
      return t('searchPlaceholderExample', { codes: topCodes.join(', ') });
    }
    return t('searchPlaceholderDefault');
  }, [mostSearchedChips, t]);

  useEffect(() => {
    function onBeforeInstallPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }
    function onAppInstalled() {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setIsInstallModalOpen(false);
      showToast(t('appInstalledToast'), 'success', 2400);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('instalar') === '1' && !isStandalone) {
        setIsInstallModalOpen(true);
      }
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [isStandalone, showToast]);

  async function handleInstallClick() {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          setDeferredPrompt(null);
        }
        return;
      } catch {
        // fallback
      }
    }
    setIsInstallModalOpen(true);
  }

  const pushToRecent = useCallback((chip) => {
    if (!chip || !chip.code) return;
    const normalizedChip = {
      ...chip,
      storage: chip.storage || chip.capacity || '64GB',
      manufacturer: chip.manufacturer || chip.brand || 'Samsung',
    };
    setRecentHistory((prev) => {
      const list = Array.isArray(prev) ? prev.filter((x) => x && x.code) : [];
      const filtered = list.filter(
        (x) => normalizeCode(x.code) !== normalizeCode(normalizedChip.code)
      );
      const next = [normalizedChip, ...filtered].slice(0, 6);
      safeSetStorage('eco_recent_history_v1', next);
      return next;
    });
  }, []);

  // Motor principal de búsqueda + manejo robusto de errores
  useEffect(() => {
    setSearchErrorMsg('');
    const clean = normalizeCode(query);
    if (!clean || clean.length < 1) {
      setActiveResult(null);
      setCpuWarning(null);
      setSuggestions([]);
      setIsSearchingOnline(false);
      lastSpokenCodeRef.current = '';
      lastRecordedScanRef.current = '';
      return;
    }

    const instantList = safeSearchInstant(clean, 8);
    setSuggestions(instantList);

    if (clean.length < 2) {
      setActiveResult(null);
      setCpuWarning(null);
      setIsSearchingOnline(false);
      return;
    }

    let cpuDetected = null;
    try {
      cpuDetected = detectCpuInsteadOfMemory(clean);
    } catch {
      cpuDetected = null;
    }
    setCpuWarning(cpuDetected);
    if (cpuDetected) {
      triggerHaptic([40, 40, 40]);
    }

    const direct = safeDecodeChip(clean);
    if (direct) {
      if (direct.isPureDram || (!direct.storage && direct.ram)) {
        setActiveResult(null);
        triggerHaptic([40, 40, 40]);
        setCpuWarning({
          isCpuWarning: true,
          isRamOnlyWarning: true,
          wrongChipCategory: 'RAM_ONLY',
          code: direct.code || clean,
          cpuBrand: direct.manufacturer || 'DRAM',
          cpuType: `Chip de pura RAM (${direct.ram || 'LPDDR'})`,
          ramDetected: direct.ram,
        });
        setIsSearchingOnline(false);
        return;
      }

      if (direct.storage) {
        setActiveResult(direct);
        setIsSearchingOnline(false);

        const isStrongMatch =
          normalizeCode(direct.code) === clean ||
          normalizeCode(direct.partNumber) === clean ||
          Boolean(direct.correctedTo) ||
          (clean.length >= 5 && !direct.matchedFromPartial);

        if (isStrongMatch && lastSpokenCodeRef.current !== `${clean}:${direct.storage}`) {
          lastSpokenCodeRef.current = `${clean}:${direct.storage}`;
          triggerHaptic(25);
          playDetectionBeep(direct.storage, voiceEnabled);
          speakChipResult(direct, voiceEnabled, lang);
          pushToRecent(direct);
        }
        return;
      }
    }

    setActiveResult(null);
    if (clean.length >= 4 && !cpuDetected && isOnline) {
      let cancelled = false;
      setIsSearchingOnline(true);
      const timer = setTimeout(async () => {
        try {
          const learned = await lookupOnlineFallbackAndLearn(clean);
          if (!cancelled && learned && learned.storage) {
            setActiveResult(learned);
            try {
              setDbStats(getDatabaseStats());
            } catch {
              // ignore
            }
            playDetectionBeep(learned.storage, voiceEnabled);
            speakChipResult(learned, voiceEnabled, lang);
            pushToRecent(learned);
          }
        } catch (err) {
          if (!cancelled) {
            console.warn('[Detector IC] Consulta en línea fallida:', err);
            setSearchErrorMsg(t('onlineSearchFailed'));
          }
        } finally {
          if (!cancelled) {
            setIsSearchingOnline(false);
          }
        }
      }, 300);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    } else {
      setIsSearchingOnline(false);
    }
  }, [query, catalogVersion, usageVersion, isOnline, voiceEnabled, lang, t, pushToRecent]);

  useEffect(() => {
    if (!activeResult || !activeResult.code || !activeResult.storage) return;
    const cleanTarget = normalizeCode(activeResult.code);
    if (!cleanTarget || lastRecordedScanRef.current === cleanTarget) return;

    const timer = setTimeout(() => {
      if (lastRecordedScanRef.current !== cleanTarget) {
        lastRecordedScanRef.current = cleanTarget;
        try {
          recordChipUsage(activeResult, 'scan');
        } catch {
          // ignore
        }
        setUsageVersion((v) => v + 1);
        reportGlobalChipHit(activeResult)
          .then((sent) => {
            if (sent) setTrendsVersion((v) => v + 1);
          })
          .catch(() => {});
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [activeResult]);

  // Registrar automáticamente en la red global los códigos válidos buscados que AÚN no existen
  useEffect(() => {
    const clean = normalizeCode(query);
    if (
      !clean ||
      activeResult ||
      cpuWarning ||
      isSearchingOnline ||
      suggestions.length > 0 ||
      !isValidMissingChipCandidate(clean)
    ) {
      return;
    }

    const timer = setTimeout(() => {
      reportGlobalMissingCode(clean)
        .then((sent) => {
          if (sent) setTrendsVersion((v) => v + 1);
        })
        .catch(() => {});
    }, 1150);

    return () => clearTimeout(timer);
  }, [query, activeResult, cpuWarning, isSearchingOnline, suggestions.length]);

  const variantReport = useMemo(() => {
    const clean = normalizeCode(query);
    if (!clean || clean.length < 3 || cpuWarning) return null;
    try {
      return analyzeChipVariants(clean, activeResult);
    } catch {
      return null;
    }
  }, [query, activeResult, cpuWarning, catalogVersion]);

  function handleSelectPrefix(prefixVal) {
    if (!prefixVal) return;
    setActiveTab('search');
    setQuery(String(prefixVal).slice(0, 48));
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        const len = prefixVal.length;
        try {
          inputRef.current.setSelectionRange(len, len);
        } catch {
          // ignore
        }
      }
    }, 30);
  }

  function handleSelectChip(chip) {
    if (!chip) return;
    const targetCode = String(chip.code || chip.partNumber || chip.value || '').slice(0, 48);
    if (!targetCode) return;
    setActiveTab('search');
    setQuery(targetCode);
    inputRef.current?.blur();
    const full = safeDecodeChip(targetCode) || {
      ...chip,
      code: targetCode,
      storage: chip.storage || chip.capacity,
      manufacturer: chip.manufacturer || chip.brand,
    };
    if (full && full.storage) {
      setActiveResult(full);
      const cleanCode = normalizeCode(full.code || targetCode);
      lastSpokenCodeRef.current = `${cleanCode}:${full.storage}`;
      lastRecordedScanRef.current = cleanCode;
      try {
        recordChipUsage(full, 'select');
      } catch {
        // ignore
      }
      setUsageVersion((v) => v + 1);
      reportGlobalChipHit(full)
        .then((sent) => {
          if (sent) setTrendsVersion((v) => v + 1);
        })
        .catch(() => {});
      triggerHaptic(25);
      playDetectionBeep(full.storage, voiceEnabled);
      speakChipResult(full, voiceEnabled, lang);
      pushToRecent(full);
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Escape') {
      setQuery('');
      inputRef.current?.blur();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeResult) {
        speakChipResult(activeResult, true, lang);
        inputRef.current?.blur();
      } else if (suggestions.length > 0) {
        handleSelectChip(suggestions[0]);
      }
    }
  }

  const theme = activeResult ? getCapacityTheme(activeResult.storage, t) : null;
  const activeDiff = useMemo(() => {
    if (!activeResult) return null;
    try {
      return highlightCodeDifference(activeResult, lang);
    } catch {
      return { pre: '', highlight: activeResult.code || '', post: '', why: '', ruleDetail: '' };
    }
  }, [activeResult, lang]);
  const activeTypeInfo = activeResult ? getChipTypeInfo(activeResult, t) : null;
  const activeBoardTier = activeResult ? getBoardTierInfo(activeResult) : null;

  const hasDualMemoryInChip = Boolean(
    activeResult &&
      activeResult.storage &&
      activeResult.ram &&
      !String(activeResult.ram).toLowerCase().includes('sin ram')
  );

  const visibleSuggestions = activeResult
    ? suggestions
        .filter((s) => normalizeCode(s.code) !== normalizeCode(activeResult.code))
        .slice(0, 6)
    : suggestions.slice(0, 8);

  const navItems = [
    { id: 'search', label: t('navSearch'), icon: Search },
    { id: 'tables', label: t('navCatalog'), icon: Layers },
    { id: 'tutorial', label: t('navGuide'), icon: Eye },
  ];

  const settingsAlertCount =
    (dbStats?.pendingCount || 0) +
    (cloudSyncStatus?.unsyncedCount || 0) +
    missingDemandedCodes.length;
  const currentScaleShort =
    TEXT_SCALE_OPTIONS.find((o) => o.id === textScale)?.shortLabel || 'A';

  return (
    <div className="min-h-dvh w-full flex flex-col text-white safe-main-bottom">
      {/* ===================================================================== */}
      {/* BARRA SUPERIOR LIMPIA — CERO DUPLICIDAD Y CERO DESBORDES              */}
      {/* ===================================================================== */}
      <header className="app-topbar-shell sticky top-0 z-30 safe-header-bar pb-2 border-b border-emerald-500/20 shadow-[0_8px_28px_rgba(0,0,0,0.85)]">
        <div className="relative max-w-6xl mx-auto rounded-2xl pro-panel px-2.5 sm:px-3.5 py-2">
          <div className="brand-top-accent" aria-hidden="true" />

          <div className="flex items-center justify-between gap-2 min-w-0">
            {/* Identidad */}
            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className="flex items-center gap-2.5 min-w-0 text-left focus:outline-none"
            >
              <div className="relative w-9 h-9 rounded-xl bg-[#072615] border border-emerald-400/45 p-0.5 flex items-center justify-center shadow-[0_0_16px_rgba(63,216,106,0.28)] shrink-0">
                <img
                  src="./logo-ecologica.png"
                  alt="Logo Eco Lógica García"
                  className="w-full h-full object-contain rounded-lg"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#040b07] ${
                    isOnline ? 'bg-[#3FD86A] eco-live-dot' : 'bg-amber-400'
                  }`}
                />
              </div>

              <div className="min-w-0">
                <div className="font-black tracking-tight text-white text-[13px] sm:text-[15px] leading-tight truncate">
                  ECO <span className="text-[#3FD86A]">LÓGICA</span>{' '}
                  <span className="hidden sm:inline text-emerald-100/90">GARCÍA</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-200/80 leading-tight truncate">
                  {!isOnline ? (
                    <span className="text-amber-300 font-bold inline-flex items-center gap-1">
                      <WifiOff className="w-3 h-3 shrink-0" />
                      {t('offline')}
                    </span>
                  ) : (
                    <span className="text-emerald-300 font-semibold truncate">
                      Detector IC · {(dbStats?.totalOfflineCount || 0).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </button>

            {/* Navegación Desktop (3 pestañas limpias) */}
            <nav
              className="hidden md:flex items-center gap-1 p-1 rounded-xl pro-inset shrink-0"
              role="tablist"
              aria-label={t('navSectionsAria')}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (item.id === 'tables') setCatalogInitialScope('ALL');
                      setActiveTab(item.id);
                    }}
                    className={`px-4 py-1.5 rounded-lg text-[13px] font-extrabold flex items-center gap-1.5 transition ${
                      active
                        ? 'bg-[#3FD86A] text-black shadow-[0_0_14px_rgba(63,216,106,0.35)]'
                        : 'text-emerald-100/80 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Acciones Rápidas (Ajustes, nunca repite pestañas de navegación) */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                id="headerLangBtn"
                onClick={() => setIsLanguageModalOpen(true)}
                aria-label={t('langModalTitle')}
                title={`${t('langModalTitle')} (${langMeta.nativeName})`}
                className="touch-target px-2 rounded-xl pro-inset hover:border-[#3FD86A]/65 font-mono text-[11px] sm:text-[12px] font-black text-white inline-flex items-center justify-center gap-1.5 transition active:scale-95 shrink-0"
              >
                <CountryFlag code={langMeta.code} className="w-5 h-3.5" />
                <span className="hidden xs:inline sm:inline text-emerald-300">{langMeta.iso}</span>
                <ChevronDown className="w-3 h-3 text-emerald-300/80 hidden sm:inline shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleSelectThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
                aria-label={themeMode === 'dark' ? t('switchToLight') : t('switchToDark')}
                title={themeMode === 'dark' ? t('themeLight') : t('themeDark')}
                className="hidden sm:inline-flex touch-target p-2 rounded-xl pro-inset hover:border-emerald-400/50 text-emerald-300 items-center justify-center transition"
              >
                {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={cycleTextScale}
                title={t('scaleTooltip')}
                className="hidden sm:inline-flex touch-target px-2.5 rounded-xl pro-inset hover:border-emerald-400/50 font-mono text-[13px] font-black text-emerald-300 items-center justify-center transition"
              >
                {currentScaleShort}
              </button>

              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                aria-label={voiceEnabled ? t('voiceMuteAria') : t('voiceEnableAria')}
                title={voiceEnabled ? t('voiceActiveDesc') : t('voiceMutedDesc')}
                className={`hidden sm:inline-flex touch-target p-2 rounded-xl pro-inset items-center justify-center transition ${
                  voiceEnabled ? 'text-emerald-300 border-emerald-400/40' : 'text-gray-500'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={openAddModal}
                title={t('addOrEditTooltip')}
                className="touch-target px-2.5 sm:px-3 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-[12px] sm:text-[13px] flex items-center gap-1 shadow-[0_0_14px_rgba(63,216,106,0.3)] transition shrink-0"
              >
                <Database className="w-3.5 h-3.5 shrink-0" />
                <span>{t('addChipShort')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                aria-label={t('settingsAria')}
                title={t('settingsAndCloud')}
                className="relative touch-target px-2.5 rounded-xl pro-inset hover:border-emerald-400/55 text-emerald-100 hover:text-white flex items-center justify-center gap-1.5 transition shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline text-[13px] font-bold">{t('settings')}</span>
                {settingsAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-black text-[10px] font-black flex items-center justify-center border border-[#030906]">
                    {settingsAlertCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* NOTIFICACIÓN TOAST SEGURA */}
      {toast.msg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[4.5rem] inset-x-3 z-40 flex justify-center pointer-events-none"
        >
          <div
            className={`max-w-md w-fit px-4 py-2.5 rounded-2xl font-bold text-xs sm:text-sm shadow-2xl border flex items-center gap-2 text-left leading-snug ${
              toast.type === 'warning'
                ? 'bg-amber-400 text-black border-amber-200'
                : toast.type === 'error'
                  ? 'bg-rose-500 text-white border-rose-300'
                  : toast.type === 'info'
                    ? 'bg-[#0c2618] text-white border-emerald-400/60 keep-dark'
                    : 'bg-[#3FD86A] text-black border-emerald-200'
            }`}
          >
            {toast.flagCode ? (
              <CountryFlag code={toast.flagCode} className="w-6 h-4 shrink-0" />
            ) : toast.type === 'warning' || toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : toast.type === 'info' ? (
              <Info className="w-4 h-4 shrink-0 text-[#3FD86A]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span className="break-words">{toast.msg}</span>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* CONTENIDO PRINCIPAL                                                   */}
      {/* ===================================================================== */}
      <main key={lang} className="animate-lang-swap max-w-6xl w-full mx-auto px-3 sm:px-4 pt-3 sm:pt-4 flex-1 min-w-0">
        {/* ================================================================= */}
        {/* 1. ESCÁNER IC                                                     */}
        {/* ================================================================= */}
        {activeTab === 'search' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            {/* COLUMNA PRINCIPAL */}
            <div className="lg:col-span-7 space-y-3.5 min-w-0">
              <section
                aria-label={t('scannerAria')}
                className="rounded-3xl pro-panel-elevated p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <h1 className="text-base sm:text-lg font-black text-white leading-tight">
                      {t('scannerTitle')}
                    </h1>
                    <p className="text-xs text-emerald-200/75 mt-0.5">
                      {t('scannerSubtitle')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleInstantCloudSync}
                    disabled={isCloudSyncing}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold border flex items-center gap-1.5 transition shrink-0 ${
                      !isOnline
                        ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        : (cloudSyncStatus?.unsyncedCount || 0) > 0
                          ? 'bg-amber-400 text-black border-amber-200'
                          : 'pro-inset text-emerald-300 hover:border-emerald-400/50'
                    }`}
                  >
                    {isCloudSyncing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : !isOnline ? (
                      <WifiOff className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5 text-[#3FD86A] shrink-0" />
                    )}
                    <span>
                      {isCloudSyncing
                        ? t('syncingShort')
                        : !isOnline
                          ? t('offline')
                          : (cloudSyncStatus?.unsyncedCount || 0) > 0
                            ? t('uploadShort', { count: cloudSyncStatus.unsyncedCount })
                            : t('cloudUpToDate')}
                    </span>
                  </button>
                </div>

                {/* Campo de búsqueda (>= 16px para evitar auto-zoom iOS) */}
                <div className="relative flex items-center">
                  <Search className="w-5 h-5 absolute left-3.5 text-[#3FD86A] pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="text"
                    maxLength={48}
                    value={query}
                    onChange={(e) => setQuery(e.target.value.toUpperCase())}
                    onKeyDown={handleSearchKeyDown}
                    placeholder={dynamicSearchPlaceholder}
                    aria-label={t('searchInputAria')}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="w-full pl-11 pr-12 py-3.5 rounded-2xl pro-inset focus:outline-none focus:border-[#3FD86A] focus:ring-2 focus:ring-[#3FD86A]/25 font-mono font-black text-lg sm:text-xl text-white placeholder:text-emerald-100/40 placeholder:font-sans placeholder:font-medium placeholder:text-sm tracking-wide transition"
                  />

                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        inputRef.current?.focus();
                      }}
                      aria-label={t('clearCodeAria')}
                      className="touch-target absolute right-1.5 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 flex items-center justify-center transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Prefijos rápidos */}
                {!activeResult && !cpuWarning && (
                  <div className="space-y-2 pt-0.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                      <span className="font-bold text-emerald-200/80">{t('frequentPrefixes')}</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('tutorial')}
                        className="text-[#3FD86A] hover:underline font-bold inline-flex items-center gap-0.5"
                      >
                        <span>{t('whereToReadChip')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                      {adaptivePrefixes.slice(0, 12).map((p) => (
                        <button
                          key={p.prefix}
                          type="button"
                          onClick={() => handleSelectPrefix(p.prefix)}
                          className="px-2 py-2.5 rounded-xl pro-inset hover:border-[#3FD86A]/60 flex flex-col items-center justify-center text-center transition active:scale-95 min-w-0"
                        >
                          <span className="font-mono font-black text-sm text-white leading-tight">
                            {p.prefix}
                          </span>
                          <span className="text-[11px] text-emerald-200/70 truncate max-w-full mt-0.5">
                            {p.brand}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ALERTA CPU / SOLO RAM */}
                {cpuWarning && (
                  <div
                    role="alert"
                    className="cpu-alert-card animate-result-pop p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-rose-950/95 to-[#16070b] border-2 border-rose-500/80 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2.5 flex-wrap">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-5 h-5 text-rose-400" />
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded bg-rose-500 text-white font-mono font-black text-xs uppercase">
                            {cpuWarning.isRamOnlyWarning ? t('pureRamBadge') : t('cpuBadge')}
                          </span>
                          <div className="text-sm sm:text-base font-black text-white mt-1 break-words">
                            {cpuWarning.isRamOnlyWarning
                              ? t('pureRamHeading', { detail: cpuWarning.ramDetected || cpuWarning.cpuBrand })
                              : `${cpuWarning.cpuType} (${cpuWarning.cpuBrand})`}
                          </div>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-rose-500 text-white font-mono font-black text-sm shrink-0">
                        0 GB
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-rose-100/95 leading-relaxed bg-black/40 p-3 rounded-xl border border-rose-400/25">
                      {t('cpuWarningBody')}{' '}
                      <strong className="font-mono text-emerald-300 break-words">
                        KLM · KLU · KM · H9 · HN8T · JZ · JW · SDIN · THG · KICM
                      </strong>
                    </p>
                  </div>
                )}

                {/* TARJETA DE RESULTADO ULTRA VISUAL (FRANJA GB + CHIP BGA REALISTA) */}
                {activeResult && theme && activeTypeInfo && (
                  <div
                    key={activeResult.code}
                    role="status"
                    aria-live="polite"
                    className={`result-card-shell animate-result-pop rounded-3xl border-2 overflow-hidden ${theme.card}`}
                  >
                    {/* FRANJA SUPERIOR SÓLIDA DE COLOR POR GB (LEGIBLE A DISTANCIA) */}
                    <div className={`px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 flex-wrap ${theme.band}`}>
                      <span className="font-mono font-black text-xs sm:text-sm tracking-wide uppercase flex items-center gap-2">
                        <Cpu className="w-4 h-4 shrink-0" />
                        <span>{theme.tierLabel}</span>
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(activeResult.isCustom || activeResult.source === 'custom-db') && (
                          <span className="px-2 py-0.5 rounded-md bg-black/80 text-white keep-dark font-mono font-black text-[11px]">
                            {t('cloudBadge')}
                          </span>
                        )}
                        {activeBoardTier && (
                          <span className="px-2.5 py-0.5 rounded-md bg-black/80 text-white keep-dark font-mono text-xs font-black">
                            {activeBoardTier.tierName}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 space-y-4">
                      {/* 1. Capacidad Gigante + Logo Real + Identidad del Chip */}
                      <div className="scale-stack-lg flex items-center gap-4">
                        <div
                          className={`px-5 py-3.5 rounded-2xl border-2 font-mono font-black text-4xl sm:text-5xl tracking-tight leading-none text-center shrink-0 shadow-lg ${theme.badge}`}
                        >
                          {activeResult.storage}
                        </div>

                        <div className="min-w-0 space-y-1.5 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <BrandLogoBadge brand={activeResult.manufacturer} size="sm" />
                            <span className="px-2 py-0.5 rounded-md bg-black/70 border border-emerald-400/50 font-mono font-black text-xs text-[#3FD86A]">
                              {activeTypeInfo.badge}
                            </span>
                            <span className="text-xs font-semibold text-emerald-200/90">
                              {activeTypeInfo.desc}
                            </span>
                          </div>
                          <div className="font-black text-lg sm:text-xl text-white leading-snug break-words">
                            {activeResult.manufacturer}
                          </div>
                          <p className="text-xs sm:text-sm text-gray-300 leading-snug break-words">
                            {hasDualMemoryInChip
                              ? t('includesRamNote', { ram: activeResult.ram, storage: activeResult.storage })
                              : t('pureStorageNote')}
                          </p>
                        </div>
                      </div>

                      {/* 2. Acciones Limpias (Solo Escuchar y Editar GB) */}
                      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => speakChipResult(activeResult, true, lang)}
                          className="touch-target py-2.5 px-3 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition"
                        >
                          <Volume2 className="w-4 h-4 shrink-0" />
                          <span>{t('listenBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditChipModal(activeResult)}
                          className="touch-target py-2.5 px-3 rounded-xl bg-black/65 hover:bg-white/10 border border-white/20 text-emerald-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition"
                        >
                          <Pencil className="w-4 h-4 text-[#3FD86A] shrink-0" />
                          <span>{t('editGbBtn')}</span>
                        </button>
                      </div>

                      {/* 3. CHIP BGA FÍSICO REALISTA (SIEMPRE SILICIO NEGRO CON PIN 1 Y GRABADO LÁSER) */}
                      <div className="p-2 rounded-2xl bga-solder-dots border border-white/10">
                        <div className="p-4 rounded-xl chip-silicon-surface keep-dark space-y-3">
                          <div className="flex items-center justify-between gap-2 flex-wrap pl-4">
                            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-neutral-400">
                              BGA IC · {activeResult.manufacturer}
                            </span>
                            {activeDiff?.why && (
                              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 font-mono text-xs font-black">
                                {activeDiff.why}
                              </span>
                            )}
                          </div>

                          <div className="py-2 px-3 rounded-xl bg-black/45 border border-white/10 font-mono flex items-center justify-center gap-1 flex-wrap break-all">
                            {activeDiff && activeDiff.highlight ? (
                              <>
                                {activeDiff.pre && (
                                  <span className="text-neutral-300 font-bold text-base sm:text-lg tracking-wider">
                                    {activeDiff.pre}
                                  </span>
                                )}
                                <span
                                  className={`px-2.5 py-0.5 rounded-lg font-black text-base sm:text-lg border-2 tracking-wider shadow-md ${theme.badge}`}
                                >
                                  {activeDiff.highlight}
                                </span>
                                {activeDiff.post && (
                                  <span className="text-neutral-300 font-bold text-base sm:text-lg tracking-wider break-all">
                                    {activeDiff.post}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="font-mono font-black text-base sm:text-lg text-white tracking-wider break-all">
                                {activeResult.code}
                              </span>
                            )}
                          </div>

                          {activeDiff?.ruleDetail && (
                            <p className="text-xs text-neutral-300 leading-relaxed">
                              {activeDiff.ruleDetail}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 4. Fichas Técnicas Claras */}
                      <div className="scale-cols-adapt grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="p-2.5 rounded-xl bg-emerald-950/55 border border-emerald-400/40">
                          <span className="text-[11px] font-mono font-bold text-[#3FD86A] uppercase block">
                            {t('capacityLabel')}
                          </span>
                          <span className="font-mono font-black text-base text-white block mt-0.5">
                            {activeResult.storage}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-black/55 border border-white/15">
                          <span className="text-[11px] font-mono font-bold text-emerald-300 uppercase block">
                            {t('icTypeLabel')}
                          </span>
                          <span className="font-mono font-bold text-xs sm:text-sm text-sky-300 block mt-0.5 break-words">
                            {activeTypeInfo.badge}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-black/55 border border-white/10">
                          <span className="text-[11px] font-mono font-bold text-gray-400 uppercase block">
                            {t('ramIgnoredLabel')}
                          </span>
                          <span className="font-mono font-bold text-xs sm:text-sm text-gray-200 block mt-0.5 break-words leading-snug">
                            {hasDualMemoryInChip ? activeResult.ram : t('noRamValue')}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-black/55 border border-white/10">
                          <span className="text-[11px] font-mono font-bold text-gray-400 uppercase block">
                            {t('manufacturerLabel')}
                          </span>
                          <span className="font-bold text-xs sm:text-sm text-white block mt-0.5 break-words leading-snug">
                            {activeResult.manufacturer}
                          </span>
                        </div>
                      </div>

                      {/* 5. Variantes de Terminación */}
                      {variantReport &&
                        (variantReport.sameCapacityVariants.length > 1 ||
                          variantReport.differentCapacityVariants.length > 0) && (
                          <div className="pt-2 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {variantReport.sameCapacityVariants.length > 1 && (
                              <div className="p-3 rounded-xl bg-black/45 border border-emerald-400/35 space-y-2">
                                <span className="text-xs font-mono font-extrabold text-emerald-300 flex items-center gap-1.5">
                                  <GitBranch className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t('sameCapacityTitle', { storage: activeResult.storage })}</span>
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {variantReport.sameCapacityVariants.map((v) => (
                                    <button
                                      key={v.code}
                                      type="button"
                                      onClick={() => handleSelectChip(v)}
                                      className={`px-2 py-1 rounded-lg font-mono text-xs border transition flex items-center gap-1 break-all ${
                                        v.isCurrent
                                          ? 'bg-emerald-500/25 border-emerald-400 text-white'
                                          : 'bg-black/60 hover:bg-black/80 border-white/15 text-gray-300'
                                      }`}
                                    >
                                      <span className="text-gray-400">{v.basePart}</span>
                                      <span className="px-1 rounded bg-emerald-400/20 font-black text-emerald-300">
                                        {v.diffTermination}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {variantReport.differentCapacityVariants.length > 0 && (
                              <div className="p-3 rounded-xl bg-black/45 border border-amber-400/35 space-y-2">
                                <span className="text-xs font-mono font-extrabold text-amber-300 flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t('diffCapacityTitle')}</span>
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {variantReport.differentCapacityVariants.map((v) => {
                                    const vTheme = getCapacityTheme(v.storage);
                                    return (
                                      <button
                                        key={v.code}
                                        type="button"
                                        onClick={() => handleSelectChip(v)}
                                        className="px-2 py-1 rounded-lg bg-black/65 hover:bg-black/90 border border-white/15 font-mono text-xs flex items-center gap-1.5 flex-wrap transition"
                                      >
                                        <span className="break-all">
                                          <span className="text-gray-400">{v.basePart}</span>
                                          <span className="px-1 mx-0.5 rounded bg-white/10 font-black text-white underline decoration-amber-400">
                                            {v.diffTermination}
                                          </span>
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-xs font-black border ${vTheme.badge}`}
                                        >
                                          {v.storage}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                )}

                {/* Sin coincidencias */}
                {query.trim().length >= 2 &&
                  !activeResult &&
                  suggestions.length === 0 &&
                  !cpuWarning && (
                    <div className="p-4 rounded-2xl pro-inset border border-amber-400/40 space-y-3">
                      <div className="space-y-1">
                        <div className="text-sm font-mono font-bold text-white flex items-center gap-2">
                          {isSearchingOnline && (
                            <RefreshCw className="w-4 h-4 text-[#3FD86A] animate-spin shrink-0" />
                          )}
                          <span className="break-all">
                            {isSearchingOnline
                              ? t('searchingOnlineCode', { code: query })
                              : t('codeNotRegistered', { code: query })}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-200/80 leading-relaxed">
                          {searchErrorMsg ||
                            (!isOnline ? t('notFoundOfflineHint') : t('notFoundOnlineHint'))}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={openAddModal}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-xs sm:text-sm transition"
                      >
                        {t('addCodeToBaseBtn', { code: query })}
                      </button>
                    </div>
                  )}

                {/* Sugerencias en vivo */}
                {visibleSuggestions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300/85 block">
                      {t('nearbyMatches')}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {visibleSuggestions.map((item, idx) => {
                        const itemTheme = getCapacityTheme(item.storage, t);
                        const diff = highlightCodeDifference(item, lang);
                        const tInfo = getChipTypeInfo(item, t);
                        return (
                          <button
                            key={`${item.code}-${item.partNumber || idx}-${idx}`}
                            type="button"
                            onClick={() => handleSelectChip(item)}
                            className="p-3 rounded-xl pro-inset hover:border-[#3FD86A]/60 flex items-center justify-between gap-2 text-left transition"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-mono font-bold text-sm flex items-center flex-wrap break-all">
                                <span className="text-gray-300">{diff.pre}</span>
                                <span className={`px-1 mx-0.5 rounded font-black ${itemTheme.badge}`}>
                                  {diff.highlight}
                                </span>
                                <span className="text-gray-300">{diff.post}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-emerald-200/75 mt-1 flex-wrap">
                                <span>{item.manufacturer}</span>
                                <span className="px-1.5 py-0.5 rounded bg-black/50 border border-emerald-400/30 text-emerald-300 font-mono text-[11px] font-bold leading-none">
                                  {tInfo.badge}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`px-2.5 py-1 rounded-lg font-mono font-black text-xs sm:text-sm border shrink-0 ${itemTheme.badge}`}
                            >
                              {item.storage}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* ACCESO RÁPIDO EN MÓVIL (Más consultados / Recientes) */}
              {!query && (
                <section className="lg:hidden rounded-3xl pro-panel p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center p-1 rounded-xl pro-inset gap-1 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setMobileListTab('popular')}
                        className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                          mobileListTab === 'popular'
                            ? 'bg-[#3FD86A] text-black'
                            : 'text-emerald-200/80 hover:text-white'
                        }`}
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>{t('mostSearchedTab')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileListTab('recent')}
                        className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                          mobileListTab === 'recent'
                            ? 'bg-[#3FD86A] text-black'
                            : 'text-emerald-200/80 hover:text-white'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{t('recentTab')}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab('tables')}
                      className="text-xs font-bold text-[#3FD86A] hover:underline inline-flex items-center gap-0.5 ml-auto"
                    >
                      <span>{t('exploreCatalog')}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(mobileListTab === 'recent' ? recentHistory : mostSearchedChips)
                      .slice(0, 6)
                      .map((item) => {
                        const cap = item.storage || item.capacity || '64GB';
                        const itemTheme = getCapacityTheme(cap, t);
                        const diff = highlightCodeDifference(item, lang);
                        const tInfo = getChipTypeInfo(item, t);
                        return (
                          <button
                            key={`${mobileListTab}-${item.code}`}
                            type="button"
                            onClick={() => handleSelectChip(item)}
                            className="p-3 rounded-2xl pro-inset hover:border-[#3FD86A]/55 flex items-center justify-between gap-2 text-left transition"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-mono font-bold text-sm flex items-center flex-wrap break-all">
                                <span className="text-gray-300">{diff.pre}</span>
                                <span className={`px-1 rounded font-black ${itemTheme.badge}`}>
                                  {diff.highlight}
                                </span>
                                <span className="text-gray-300">{diff.post}</span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap text-xs text-emerald-200/80">
                                <span>{item.manufacturer || item.brand}</span>
                                <span className="px-1.5 py-0.5 rounded bg-white/10 text-emerald-300 font-mono font-bold text-[11px] leading-none">
                                  {tInfo.badge}
                                </span>
                                {item.totalUses > 0 && mobileListTab === 'popular' && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[11px] leading-none inline-flex items-center gap-0.5">
                                    <Globe className="w-2.5 h-2.5" />
                                    {item.totalUses}×
                                  </span>
                                )}
                              </div>
                            </div>

                            <span
                              className={`px-2.5 py-1.5 rounded-xl font-mono font-black text-xs border shrink-0 ${itemTheme.badge}`}
                            >
                              {cap}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </section>
              )}
            </div>

            {/* COLUMNA LATERAL EN ESCRITORIO (lg+): RECIENTES + MÁS CONSULTADOS */}
            <aside className="hidden lg:block lg:col-span-5 space-y-3.5 min-w-0">
              {/* Últimos consultados */}
              <div className="rounded-3xl pro-panel p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#3FD86A]" />
                    <span>{t('recentHeading')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="text-xs font-bold text-[#3FD86A] hover:underline flex items-center gap-1"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{t('suggestOrEdit')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {recentHistory.slice(0, 6).map((item) => {
                    const cap = item.storage || item.capacity || '64GB';
                    const itemTheme = getCapacityTheme(cap, t);
                    const diff = highlightCodeDifference(item, lang);
                    return (
                      <button
                        key={`rec-${item.code}`}
                        type="button"
                        onClick={() => handleSelectChip(item)}
                        className="p-2.5 rounded-xl pro-inset hover:border-[#3FD86A]/50 flex items-center justify-between gap-2 text-left transition"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-xs flex items-center flex-wrap break-all">
                            <span className="text-gray-300">{diff.pre}</span>
                            <span className={`px-1 rounded font-black ${itemTheme.badge}`}>
                              {diff.highlight}
                            </span>
                            <span className="text-gray-300">{diff.post}</span>
                          </div>
                          <span className="text-xs text-emerald-200/70 block truncate mt-0.5">
                            {item.manufacturer || item.brand}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-lg font-mono font-black text-xs border shrink-0 ${itemTheme.badge}`}
                        >
                          {cap}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chips Más Consultados (Global) */}
              <div className="rounded-3xl pro-panel p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#3FD86A] flex items-center gap-1.5">
                    <Globe className="w-4 h-4 shrink-0" />
                    <span>{t('mostSearchedGlobal')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogInitialScope('MOST_SEARCHED');
                      setActiveTab('tables');
                    }}
                    className="text-xs font-bold text-emerald-300 hover:text-white inline-flex items-center gap-0.5"
                  >
                    <span>{t('viewTop')}{missingDemandedCodes.length > 0 ? ` (+${missingDemandedCodes.length})` : ''}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {mostSearchedChips.slice(0, 6).map((item) => {
                    const cap = item.storage || item.capacity || '64GB';
                    const itemTheme = getCapacityTheme(cap, t);
                    const diff = highlightCodeDifference(item, lang);
                    return (
                      <button
                        key={`pop-${item.code}`}
                        type="button"
                        onClick={() => handleSelectChip(item)}
                        className="p-2.5 rounded-xl pro-inset hover:border-[#3FD86A]/50 flex items-center justify-between gap-2 text-left transition"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-xs flex items-center flex-wrap break-all">
                            <span className="text-gray-300">{diff.pre}</span>
                            <span className={`px-1 rounded font-black ${itemTheme.badge}`}>
                              {diff.highlight}
                            </span>
                            <span className="text-gray-300">{diff.post}</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-emerald-200/70 truncate">
                              {item.manufacturer || item.brand}
                            </span>
                            {item.totalUses > 0 && (
                              <span className="text-[11px] font-mono font-bold text-[#3FD86A] shrink-0">
                                {item.totalUses}×
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-lg font-mono font-black text-xs border shrink-0 ${itemTheme.badge}`}
                        >
                          {cap}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* ================================================================= */}
        {/* 2. CATÁLOGO SECCIONADO POR MARCAS Y CAPACIDADES                   */}
        {/* ================================================================= */}
        {activeTab === 'tables' && (
          <BrandTablesView
            onSelectChip={handleSelectChip}
            onEditChip={openEditChipModal}
            onAddMissingCode={openAddModalWithCode}
            onRefreshTrends={() => handleRefreshGlobalTrends(true)}
            isRefreshingTrends={isRefreshingTrends}
            missingDemandedCodes={missingDemandedCodes}
            initialScope={catalogInitialScope}
            catalogVersion={catalogVersion}
            usageVersion={usageVersion}
            trendsVersion={trendsVersion}
          />
        )}

        {/* ================================================================= */}
        {/* 3. GUÍA VISUAL IC                                                 */}
        {/* ================================================================= */}
        {activeTab === 'tutorial' && <VisualTutorialView onSelectChip={handleSelectChip} />}
      </main>

      {/* ===================================================================== */}
      {/* BARRA INFERIOR MÓVIL DE 3 PESTAÑAS (SIN DUPLICARSE EN AJUSTES)        */}
      {/* ===================================================================== */}
      {!isKeyboardOpen && (
        <nav
          className="app-bottomnav-shell md:hidden fixed bottom-0 inset-x-0 z-40 safe-bottom-bar pt-1.5 border-t border-emerald-500/25 shadow-[0_-10px_28px_rgba(0,0,0,0.92)]"
          role="tablist"
          aria-label={t('navMainAria')}
        >
          <div className="grid grid-cols-3 gap-1.5 max-w-md mx-auto p-1 rounded-2xl pro-panel">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (item.id === 'tables') setCatalogInitialScope('ALL');
                    setActiveTab(item.id);
                    try {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } catch {
                      window.scrollTo(0, 0);
                    }
                  }}
                  className={`min-h-[52px] py-1.5 px-2 rounded-xl flex flex-col items-center justify-center gap-1 transition ${
                    active
                      ? 'bg-[#3FD86A] text-black font-black shadow-[0_0_14px_rgba(63,216,106,0.35)]'
                      : 'text-emerald-100/80 hover:text-white font-semibold'
                  }`}
                >
                  <Icon className="w-[19px] h-[19px] shrink-0" />
                  <span className="text-[12px] leading-none truncate max-w-full">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* PANEL DE AJUSTES (IDIOMA, TEMA, LETRA, VOZ, NUBE, +CHIP E INSTALACIÓN) */}
      <AppSettingsDrawer
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        textScale={textScale}
        onSelectTextScale={handleSelectTextScale}
        themeMode={themeMode}
        onSelectThemeMode={handleSelectThemeMode}
        onSelectLanguage={handleSelectLanguage}
        onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
        voiceEnabled={voiceEnabled}
        onToggleVoice={() => setVoiceEnabled((v) => !v)}
        isOnline={isOnline}
        isCloudSyncing={isCloudSyncing}
        onInstantCloudSync={handleInstantCloudSync}
        dbStats={dbStats}
        cloudSyncStatus={cloudSyncStatus}
        onOpenAdminModal={openAddModal}
        missingDemandedCount={missingDemandedCodes.length}
        onViewMissingDemanded={() => {
          setCatalogInitialScope('MOST_SEARCHED');
          setActiveTab('tables');
        }}
        isStandalone={isStandalone}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        onRepairCache={handleRepairCache}
      />

      {/* MODAL DINÁMICO DE 15 IDIOMAS CON BANDERAS HD */}
      <LanguagePickerModal
        isOpen={isLanguageModalOpen}
        onClose={() => setIsLanguageModalOpen(false)}
        onSelectLanguage={handleSelectLanguage}
      />

      {/* MODAL DE INSTALACIÓN */}
      {isInstallModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('installAppTitle')}
          onClick={() => setIsInstallModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-3xl pro-panel-elevated overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-500/20 bg-black/40">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-black text-white text-base">{t('installAppTitle')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsInstallModalOpen(false)}
                aria-label={t('closeWindow')}
                className="touch-target p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl pro-inset">
                <button
                  type="button"
                  onClick={() => setInstallPlatformTab('android')}
                  className={`py-2 px-2 rounded-xl text-xs font-black transition ${
                    installPlatformTab === 'android'
                      ? 'bg-[#3FD86A] text-black'
                      : 'text-emerald-200/75 hover:text-white'
                  }`}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setInstallPlatformTab('ios')}
                  className={`py-2 px-2 rounded-xl text-xs font-black transition ${
                    installPlatformTab === 'ios'
                      ? 'bg-[#3FD86A] text-black'
                      : 'text-emerald-200/75 hover:text-white'
                  }`}
                >
                  iPhone / iPad
                </button>
                <button
                  type="button"
                  onClick={() => setInstallPlatformTab('pc')}
                  className={`py-2 px-2 rounded-xl text-xs font-black transition ${
                    installPlatformTab === 'pc'
                      ? 'bg-[#3FD86A] text-black'
                      : 'text-emerald-200/75 hover:text-white'
                  }`}
                >
                  PC / Laptop
                </button>
              </div>

              {installPlatformTab === 'android' && (
                <div className="space-y-3 text-sm text-emerald-100">
                  {deferredPrompt && (
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="w-full py-3 rounded-2xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-sm flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Download className="w-4 h-4" /> {t('installNowBtn')}
                    </button>
                  )}
                  <div className="p-3.5 rounded-2xl pro-inset space-y-2 leading-relaxed">
                    <p>{t('installAndroidStep1')}</p>
                    <p>{t('installAndroidStep2')}</p>
                  </div>
                </div>
              )}

              {installPlatformTab === 'ios' && (
                <div className="p-3.5 rounded-2xl pro-inset space-y-2 text-sm text-emerald-100 leading-relaxed">
                  <p className="flex items-center gap-1 flex-wrap">
                    {t('installIosStep1')}{' '}
                    <Share className="w-4 h-4 inline text-emerald-400" />
                  </p>
                  <p>{t('installIosStep2')}</p>
                </div>
              )}

              {installPlatformTab === 'pc' && (
                <div className="p-3.5 rounded-2xl pro-inset space-y-2 text-sm text-emerald-100 leading-relaxed">
                  <p>{t('installPcStep1')}</p>
                  <p>{t('installPcStep2')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL BASE DE DATOS Y EDICIÓN CON PIN ADMIN */}
      <AdminDatabaseModal
        isOpen={isAdminOpen}
        onClose={() => {
          setIsAdminOpen(false);
          setEditingChipTarget(null);
          setPrefillAddCode('');
        }}
        initialCode={prefillAddCode || (activeResult ? '' : query)}
        initialEditChip={editingChipTarget}
        onDatabaseUpdated={() => {
          refreshCatalogStateAfterSync();
          setTrendsVersion((v) => v + 1);
          if (query) {
            const refreshed = safeDecodeChip(query);
            if (refreshed) setActiveResult(refreshed);
          }
        }}
      />
    </div>
  );
}
