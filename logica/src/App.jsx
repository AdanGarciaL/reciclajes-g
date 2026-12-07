import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Volume2,
  VolumeX,
  Database,
  Plus,
  Minus,
  Cpu,
  X,
  CheckCircle2,
  Table2,
  Eye,
  PackageCheck,
  AlertTriangle,
  Download,
  Smartphone,
  Share,
  ArrowLeft,
  Pencil,
  ChevronRight,
  GitBranch,
  TrendingUp,
  Zap,
  Box,
  Cloud,
  RefreshCw,
  Sparkles,
  Check,
  Layers,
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
  getUsageSummary,
  pullCloudDatabase,
  pushChangesToCloudDatabase,
  syncCloudDatabaseBidirectional,
  subscribeToCloudRealtime,
  getCloudSyncStatus,
  safeGetStorage,
  safeSetStorage,
} from './services/icEngine';
import { speakChipResult, playDetectionBeep } from './services/voiceService';
import AdminDatabaseModal from './components/AdminDatabaseModal';
import BatchCounterPanel, { normalizeBucketKey } from './components/BatchCounterPanel';
import BrandTablesView, { highlightCodeDifference } from './components/BrandTablesView';
import VisualTutorialView from './components/VisualTutorialView';

const TEXT_SCALE_OPTIONS = [
  { id: 'normal', shortLabel: 'A', fullLabel: 'Letra Estándar' },
  { id: 'large', shortLabel: 'A+', fullLabel: 'Letra Grande' },
  { id: 'xlarge', shortLabel: 'A++', fullLabel: 'Letra Extra Grande' },
];

const QUICK_LOT_BUCKETS = [
  {
    key: '16GB',
    label: '4–16 GB',
    sub: 'Básica',
    pill: 'bg-sky-400 text-black border-sky-200',
    border: 'border-sky-500/40 bg-sky-950/25',
  },
  {
    key: '32GB',
    label: '32 GB',
    sub: 'Media',
    pill: 'bg-cyan-400 text-black border-cyan-200',
    border: 'border-cyan-500/40 bg-cyan-950/25',
  },
  {
    key: '64GB',
    label: '64 GB',
    sub: 'Estándar',
    pill: 'bg-emerald-400 text-black border-emerald-200',
    border: 'border-emerald-500/50 bg-emerald-950/30',
  },
  {
    key: '128GB',
    label: '128 GB',
    sub: 'Alta',
    pill: 'bg-amber-400 text-black border-amber-200',
    border: 'border-amber-500/50 bg-amber-950/30',
  },
  {
    key: '256GB',
    label: '256 GB',
    sub: 'Superior',
    pill: 'bg-purple-500 text-white border-purple-300',
    border: 'border-purple-500/50 bg-purple-950/30',
  },
  {
    key: '512GB+',
    label: '512G–2TB',
    sub: 'Máxima',
    pill: 'bg-rose-500 text-white border-rose-300',
    border: 'border-rose-500/50 bg-rose-950/30',
  },
];

export function getCapacityTheme(storageStr) {
  const s = String(storageStr || '').toUpperCase().trim();
  const num = parseInt(s.replace(/\D/g, ''), 10) || 0;
  if (s.includes('TB') || num >= 512) {
    return {
      badge: 'bg-rose-500 text-white border-rose-300 shadow-[0_0_26px_rgba(244,63,94,0.45)]',
      card: 'border-rose-500/80 bg-gradient-to-br from-[#280914] via-[#0d1812] to-[#050b07]',
      accentText: 'text-rose-300',
      dot: 'bg-rose-400',
      tierLabel: 'ALTA GAMA (512GB–2TB)',
      bagLabel: `Bolsa ${s}`,
    };
  }
  if (num === 256) {
    return {
      badge: 'bg-purple-500 text-white border-purple-300 shadow-[0_0_26px_rgba(168,85,247,0.45)]',
      card: 'border-purple-500/80 bg-gradient-to-br from-[#1f0b33] via-[#0d1812] to-[#050b07]',
      accentText: 'text-purple-300',
      dot: 'bg-purple-400',
      tierLabel: 'CAPACIDAD SUPERIOR (256GB)',
      bagLabel: 'Bolsa 256 GB',
    };
  }
  if (num === 128) {
    return {
      badge: 'bg-amber-400 text-black border-amber-200 shadow-[0_0_26px_rgba(251,191,36,0.42)]',
      card: 'border-amber-400/85 bg-gradient-to-br from-[#281b05] via-[#0d1812] to-[#050b07]',
      accentText: 'text-amber-300',
      dot: 'bg-amber-400',
      tierLabel: 'CAPACIDAD ALTA (128GB)',
      bagLabel: 'Bolsa 128 GB',
    };
  }
  if (num === 64) {
    return {
      badge: 'bg-emerald-400 text-black border-emerald-200 shadow-[0_0_28px_rgba(52,211,153,0.48)]',
      card: 'border-emerald-400/85 bg-gradient-to-br from-[#07301d] via-[#0b1a11] to-[#050a07]',
      accentText: 'text-emerald-300',
      dot: 'bg-emerald-400',
      tierLabel: 'CAPACIDAD ESTÁNDAR (64GB)',
      bagLabel: 'Bolsa 64 GB',
    };
  }
  if (num === 32) {
    return {
      badge: 'bg-cyan-400 text-black border-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.42)]',
      card: 'border-cyan-400/80 bg-gradient-to-br from-[#062830] via-[#0b1812] to-[#050a07]',
      accentText: 'text-cyan-300',
      dot: 'bg-cyan-400',
      tierLabel: 'CAPACIDAD MEDIA (32GB)',
      bagLabel: 'Bolsa 32 GB',
    };
  }
  return {
    badge: 'bg-sky-400 text-black border-sky-200 shadow-[0_0_24px_rgba(56,189,248,0.42)]',
    card: 'border-sky-400/80 bg-gradient-to-br from-[#072233] via-[#0b1812] to-[#050a07]',
    accentText: 'text-sky-300',
    dot: 'bg-sky-400',
    tierLabel: 'CAPACIDAD BÁSICA (4–16GB)',
    bagLabel: `Bolsa ${s || '8–16 GB'}`,
  };
}

function getChipTypeInfo(chip) {
  const raw = String(chip?.type || 'IC').toUpperCase();
  if (raw.includes('UMCP')) return { badge: 'uMCP', desc: 'UFS + RAM Integrada' };
  if (raw.includes('EMCP')) return { badge: 'eMCP', desc: 'eMMC + RAM Integrada' };
  if (raw.includes('EMMC')) return { badge: 'eMMC', desc: 'Solo Almacenamiento' };
  if (raw.includes('UFS')) return { badge: 'UFS', desc: 'Flash UFS Alta Velocidad' };
  if (raw.includes('NVME') || raw.includes('NAND') || raw.includes('APPLE')) {
    return { badge: 'NAND', desc: 'Memoria Flash iPhone' };
  }
  return { badge: chip?.type || 'IC', desc: 'Memoria Flash IC' };
}

export function getBoardTierInfo(chip) {
  if (!chip) return null;
  const typeStr = String(chip.type || '').toUpperCase();
  const techStr = String(chip.tech || '').toUpperCase();
  const mfg = String(chip.manufacturer || chip.brand || '').toUpperCase();

  // 1. Apple iPhone NVMe NAND (BGA60 / 70 / 110 / 315)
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
      boxLabel: 'Separar en: Caja / Bolsa iPhone (Tipo L / Normal)',
      shortBox: 'Caja iPhone',
      voiceBox: 'caja iPhone',
      badgeClass: 'bg-amber-400 text-black border-amber-200',
      boxClass: 'border-amber-400/75 bg-amber-950/45 text-amber-200',
      pillClass: 'bg-amber-500/20 text-amber-300 border-amber-400/45',
      isModernUfs: false,
      isApple: true,
    };
  }

  // 2. UFS / uMCP (Generación Moderna 2018–2026, alta velocidad)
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
      boxLabel: `Separar en: Bolsa ${chip.storage || ''} · Caja UFS / uMCP`,
      shortBox: 'Caja UFS/uMCP',
      voiceBox: 'caja UFS',
      badgeClass: 'bg-emerald-400 text-black border-emerald-200',
      boxClass: 'border-emerald-400/75 bg-emerald-950/45 text-emerald-200',
      pillClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45',
      isModernUfs: true,
      isApple: false,
    };
  }

  // 3. eMMC / eMCP (Generación Estándar)
  const isEmcp = typeStr.includes('EMCP') || techStr.includes('EMCP');
  const gen = techStr.includes('5.1') ? 'eMMC 5.1' : techStr.includes('5.0') ? 'eMMC 5.0' : 'eMMC';
  return {
    tierKey: 'EMMC',
    tierName: isEmcp ? `eMCP (${gen} + RAM)` : `eMMC (${gen})`,
    boxLabel: `Separar en: Bolsa ${chip.storage || ''} · Caja eMMC / eMCP`,
    shortBox: 'Caja eMMC/eMCP',
    voiceBox: 'caja eMMC',
    badgeClass: 'bg-sky-400 text-black border-sky-200',
    boxClass: 'border-sky-400/65 bg-sky-950/40 text-sky-200',
    pillClass: 'bg-sky-500/20 text-sky-300 border-sky-400/45',
    isModernUfs: false,
    isApple: false,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('search');

  const [query, setQuery] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('q') || '').toUpperCase().trim();
    } catch {
      return '';
    }
  });
  const [activeResult, setActiveResult] = useState(null);
  const [cpuWarning, setCpuWarning] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const [textScale, setTextScale] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_text_scale_v1');
      if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
    } catch {
      // ignore
    }
    return 'normal';
  });

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-text-scale', textScale);
      localStorage.setItem('eco_text_scale_v1', textScale);
    } catch {
      // ignore
    }
  }, [textScale]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    let baselineHeight = Math.max(window.innerHeight, vv.height);

    function handleViewportResize() {
      if (vv.height > baselineHeight) {
        baselineHeight = vv.height;
      }
      const heightDiff = baselineHeight - vv.height;
      setIsKeyboardOpen(heightDiff > 140);
    }

    function handleOrientationChange() {
      setTimeout(() => {
        baselineHeight = Math.max(window.innerHeight, vv.height);
        setIsKeyboardOpen(false);
      }, 250);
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
      setToastMsg(found.fullLabel);
      setTimeout(() => setToastMsg(''), 1500);
    }
  }

  function cycleTextScale() {
    const scales = ['normal', 'large', 'xlarge'];
    const currentIdx = Math.max(0, scales.indexOf(textScale));
    const nextScale = scales[(currentIdx + 1) % scales.length];
    handleSelectTextScale(nextScale);
  }

  const [isHudMode, setIsHudMode] = useState(() => {
    return Boolean(safeGetStorage('eco_hud_mode_v1', false));
  });

  function toggleHudMode() {
    setIsHudMode((prev) => {
      const next = !prev;
      safeSetStorage('eco_hud_mode_v1', next);
      setToastMsg(next ? '⚡ Modo Mesa Activado (Operador Rápido)' : 'Modo Estándar');
      setTimeout(() => setToastMsg(''), 1400);
      return next;
    });
  }

  const [usageVersion, setUsageVersion] = useState(0);

  const [recentHistory, setRecentHistory] = useState(() => {
    const saved = safeGetStorage('eco_recent_history_v1', null);
    if (Array.isArray(saved) && saved.length > 0) {
      const isLegacySeedDefault =
        saved[0]?.code === 'KLM4G1FE3B-B001' && saved[1]?.code === 'KLM8G1GETF-B041';
      if (!isLegacySeedDefault) {
        return saved.map((x) => {
          const verified = x?.code ? decodeChipOffline(x.code) : null;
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
  });

  const [batchCounts, setBatchCounts] = useState(() =>
    safeGetStorage('eco_batch_counts_v1', {
      '16GB': 0,
      '32GB': 0,
      '64GB': 0,
      '128GB': 0,
      '256GB': 0,
      '512GB+': 0,
    })
  );
  const [clientName, setClientName] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [editingChipTarget, setEditingChipTarget] = useState(null);
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [dbStats, setDbStats] = useState(() => getDatabaseStats());
  const [cloudSyncStatus, setCloudSyncStatus] = useState(() => getCloudSyncStatus());
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);

  function refreshCatalogStateAfterSync(toastText = '') {
    setDbStats(getDatabaseStats());
    setCloudSyncStatus(getCloudSyncStatus());
    setCatalogVersion((v) => v + 1);
    setRecentHistory((prev) => {
      if (!Array.isArray(prev) || prev.length === 0) return getMostSearchedChips(6);
      const updated = prev.map((x) => {
        const verified = x?.code ? decodeChipOffline(x.code) : null;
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
      setToastMsg(toastText);
      setTimeout(() => setToastMsg(''), 3400);
    }
  }

  async function handleInstantCloudSync() {
    if (isCloudSyncing) return;
    setIsCloudSyncing(true);
    try {
      const currentStatus = getCloudSyncStatus();
      if (currentStatus.unsyncedCount > 0 || currentStatus.localCount > 0) {
        const res = await syncCloudDatabaseBidirectional({
          promotePending: false,
          forcePushAllLocal: true,
          reasonNote: 'sincronización directa desde cabecera',
        });
        if (res?.pushed) {
          refreshCatalogStateAfterSync(
            `☁️ ¡Sincronizado! ${res.totalCount} chip(s) activos en todos los equipos`
          );
          return;
        }
      }
      const res = await syncCloudDatabaseBidirectional({ promotePending: false });
      if (res?.pushed) {
        refreshCatalogStateAfterSync(
          `☁️ ¡Sincronizado! Tus ${res.totalCount} chips actualizados ya están en todos los equipos`
        );
      } else if (res?.pulled) {
        refreshCatalogStateAfterSync(
          `☁️ Base actualizada (${res.cloudCount} chips sincronizados)`
        );
      } else {
        refreshCatalogStateAfterSync(
          `☁️ Base Global al día (${res?.cloudCount || getDatabaseStats().customCount} chips sincronizados)`
        );
      }
    } catch {
      setToastMsg('Modo offline activo · Tus chips están seguros en este equipo');
      setTimeout(() => setToastMsg(''), 2500);
    } finally {
      setIsCloudSyncing(false);
    }
  }

  // Sincronización bidireccional automática y en tiempo real con la Base Global (iPhone 14 Pro ↔ Todos los equipos y PWAs)
  useEffect(() => {
    let cancelled = false;
    let lastCheckMs = 0;

    async function syncFromGlobalCloud(force = false) {
      const now = Date.now();
      if (!force && now - lastCheckMs < 20000) return;
      lastCheckMs = now;
      try {
        const res = await syncCloudDatabaseBidirectional({ promotePending: false });
        if (cancelled || !res?.ok) return;
        setDbStats(getDatabaseStats());
        setCloudSyncStatus(getCloudSyncStatus());
        if (res.pushed) {
          refreshCatalogStateAfterSync(
            `☁️ ¡Sincronizado! Tus ${res.totalCount} chips actualizados ya están en todos los equipos`
          );
        } else if (res.pulled || res.promotedCount > 0) {
          refreshCatalogStateAfterSync(
            res.pulled ? `☁️ Nuevas actualizaciones recibidas (${res.cloudCount} chips)` : ''
          );
        }
      } catch {
        // Continúa 100% offline sin interrumpir al usuario
      }
    }

    syncFromGlobalCloud(true);

    const unsubscribeRealtime = subscribeToCloudRealtime((liveRes) => {
      if (cancelled) return;
      refreshCatalogStateAfterSync(
        `☁️ Actualización en vivo recibida (${liveRes?.cloudCount || ''} chips)`
      );
    });

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromGlobalCloud(false);
      }
    }, 25000);

    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        syncFromGlobalCloud(true);
      }
    }
    function handleOnline() {
      syncFromGlobalCloud(true);
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
      unsubscribeRealtime();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  });
  const [isIOS] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  });
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [installPlatformTab, setInstallPlatformTab] = useState(() => {
    if (typeof navigator === 'undefined') return 'android';
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'pc';
  });
  const [cookieAccepted, setCookieAccepted] = useState(() => {
    try {
      return Boolean(localStorage.getItem('eco_cookie_notice_accepted_v1'));
    } catch {
      return true;
    }
  });

  function handleAcceptCookies(mode = 'accepted') {
    try {
      localStorage.setItem('eco_cookie_notice_accepted_v1', mode);
    } catch {
      // ignore
    }
    setCookieAccepted(true);
  }

  function openAddModal() {
    setEditingChipTarget(null);
    setIsAdminOpen(true);
  }

  function openEditChipModal(chip) {
    if (!chip) return;
    setEditingChipTarget(chip);
    setIsAdminOpen(true);
  }

  const inputRef = useRef(null);
  const scannerTopRef = useRef(null);
  const lastSpokenCodeRef = useRef('');
  const lastRecordedScanRef = useRef('');

  const mostSearchedChips = useMemo(
    () => getMostSearchedChips(8),
    [usageVersion, catalogVersion]
  );

  const adaptivePrefixes = useMemo(
    () => getAdaptiveQuickPrefixes(12),
    [usageVersion, catalogVersion]
  );

  const usageSummary = useMemo(() => getUsageSummary(), [usageVersion]);

  const dynamicSearchPlaceholder = useMemo(() => {
    const topCodes = mostSearchedChips.slice(0, 3).map((c) => c.code);
    if (topCodes.length > 0) {
      return `Escribe código IC (ej. ${topCodes.slice(0, 2).join(', ')})...`;
    }
    return 'Escribe el código grabado en el chip...';
  }, [mostSearchedChips]);

  const totalBatchPieces = Object.values(batchCounts).reduce((acc, v) => acc + (v || 0), 0);

  useEffect(() => {
    function onBeforeInstallPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }
    function onAppInstalled() {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setIsInstallModalOpen(false);
      setToastMsg('Aplicación instalada');
      setTimeout(() => setToastMsg(''), 2500);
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
  }, [isStandalone]);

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
        // fallback to modal
      }
    }
    setIsInstallModalOpen(true);
  }

  useEffect(() => {
    safeSetStorage('eco_batch_counts_v1', batchCounts);
  }, [batchCounts]);

  useEffect(() => {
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

    const instantList = searchChipsInstant(clean, 8);
    setSuggestions(instantList);

    if (clean.length < 2) {
      setActiveResult(null);
      setCpuWarning(null);
      setIsSearchingOnline(false);
      return;
    }

    const cpuDetected = detectCpuInsteadOfMemory(clean);
    setCpuWarning(cpuDetected);

    const direct = decodeChipOffline(clean);
    if (direct) {
      if (direct.isPureDram || (!direct.storage && direct.ram)) {
        setActiveResult(null);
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
          playDetectionBeep(direct.storage);
          speakChipResult(direct, voiceEnabled, false);
          pushToRecent(direct);
        }
        return;
      }
    }

    setActiveResult(null);
    if (clean.length >= 4 && !cpuDetected) {
      let cancelled = false;
      setIsSearchingOnline(true);
      const timer = setTimeout(async () => {
        const learned = await lookupOnlineFallbackAndLearn(clean);
        if (!cancelled) {
          setIsSearchingOnline(false);
          if (learned && learned.storage) {
            setActiveResult(learned);
            setDbStats(getDatabaseStats());
            playDetectionBeep(learned.storage);
            speakChipResult(learned, voiceEnabled, false);
            pushToRecent(learned);
          }
        }
      }, 280);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }
  }, [query, catalogVersion, usageVersion]);

  useEffect(() => {
    if (!activeResult || !activeResult.code || !activeResult.storage) return;
    const cleanTarget = normalizeCode(activeResult.code);
    if (!cleanTarget || lastRecordedScanRef.current === cleanTarget) return;

    const timer = setTimeout(() => {
      if (lastRecordedScanRef.current !== cleanTarget) {
        lastRecordedScanRef.current = cleanTarget;
        recordChipUsage(activeResult, 'scan');
        setUsageVersion((v) => v + 1);
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [activeResult]);

  const variantReport = useMemo(() => {
    const clean = normalizeCode(query);
    if (!clean || clean.length < 3 || cpuWarning) return null;
    return analyzeChipVariants(clean, activeResult);
  }, [query, activeResult, cpuWarning, catalogVersion]);

  function pushToRecent(chip) {
    if (!chip || !chip.code) return;
    const normalizedChip = {
      ...chip,
      storage: chip.storage || chip.capacity || '64GB',
      manufacturer: chip.manufacturer || chip.brand || 'Samsung',
    };
    setRecentHistory((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      const filtered = list.filter((x) => normalizeCode(x.code) !== normalizeCode(normalizedChip.code));
      const next = [normalizedChip, ...filtered].slice(0, 6);
      safeSetStorage('eco_recent_history_v1', next);
      return next;
    });
  }

  function handleSelectPrefix(prefixVal) {
    if (!prefixVal) return;
    setActiveTab('search');
    setQuery(prefixVal);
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
    }, 20);
  }

  function handleSelectChip(chip) {
    if (!chip) return;
    const targetCode = chip.code || chip.partNumber || chip.value;
    if (!targetCode) return;
    setActiveTab('search');
    setQuery(targetCode);
    setIsInputFocused(false);
    inputRef.current?.blur();
    const full = decodeChipOffline(targetCode) || {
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
      recordChipUsage(full, 'select');
      setUsageVersion((v) => v + 1);
      playDetectionBeep(full.storage);
      speakChipResult(full, voiceEnabled, false);
      pushToRecent(full);
    }
  }

  function addChipToBatch(chip) {
    const cap = chip?.storage || chip?.capacity;
    if (!chip || !cap) return;
    const bucket = normalizeBucketKey(cap);
    setBatchCounts((prev) => ({
      ...prev,
      [bucket]: (prev[bucket] || 0) + 1,
    }));
    recordChipUsage({ ...chip, storage: cap }, 'batch');
    setUsageVersion((v) => v + 1);
    playDetectionBeep(cap);
    speakChipResult({ ...chip, storage: cap }, voiceEnabled, true);
    setToastMsg(`+1 (${cap}) sumado a tu bolsa / lote`);
    setTimeout(() => setToastMsg(''), 1500);
    if (isHudMode) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }

  function handleAdjustBatchCount(bucketKey, delta) {
    setBatchCounts((prev) => ({
      ...prev,
      [bucketKey]: Math.max(0, (prev[bucketKey] || 0) + delta),
    }));
  }

  function handleSetBatchCount(bucketKey, exactVal) {
    setBatchCounts((prev) => ({
      ...prev,
      [bucketKey]: Math.max(0, exactVal || 0),
    }));
  }

  function handleResetBatch() {
    setBatchCounts({ '16GB': 0, '32GB': 0, '64GB': 0, '128GB': 0, '256GB': 0, '512GB+': 0 });
  }

  function handleAddDirectBucket(capKey) {
    const bucket = normalizeBucketKey(capKey);
    setBatchCounts((prev) => ({
      ...prev,
      [bucket]: (prev[bucket] || 0) + 1,
    }));
    playDetectionBeep(capKey);
    speakChipResult({ code: capKey, storage: capKey, type: 'Flash' }, voiceEnabled, true, false);
    setToastMsg(`+1 (${capKey}) sumado al lote`);
    setTimeout(() => setToastMsg(''), 1400);
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Escape') {
      setQuery('');
      setIsInputFocused(false);
      inputRef.current?.blur();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeResult) {
        speakChipResult(activeResult, true, false);
        setIsInputFocused(false);
        inputRef.current?.blur();
      } else if (suggestions.length > 0) {
        handleSelectChip(suggestions[0]);
      }
    }
  }

  const theme = activeResult ? getCapacityTheme(activeResult.storage) : null;
  const activeDiff = activeResult ? highlightCodeDifference(activeResult) : null;
  const activeTypeInfo = activeResult ? getChipTypeInfo(activeResult) : null;
  const activeBoardTier = activeResult ? getBoardTierInfo(activeResult) : null;

  const hasDualMemoryInChip = Boolean(
    activeResult &&
      activeResult.storage &&
      activeResult.ram &&
      !String(activeResult.ram).toLowerCase().includes('sin ram')
  );

  const visibleSuggestions = activeResult
    ? suggestions.filter((s) => normalizeCode(s.code) !== normalizeCode(activeResult.code)).slice(0, 6)
    : suggestions.slice(0, 8);

  const compactKeyboardMode = activeTab === 'search' && (isInputFocused || isKeyboardOpen);

  const navItems = [
    { id: 'search', label: 'Escáner', icon: Search },
    { id: 'tables', label: 'Catálogo', icon: Table2 },
    { id: 'tutorial', label: 'Guía IC', icon: Eye },
    { id: 'batch', label: 'Bolsas / Lote', icon: PackageCheck, badge: totalBatchPieces },
  ];

  const headerShieldClass =
    isStandalone && isIOS
      ? 'ios-top-shield-standalone'
      : isIOS
        ? 'ios-top-shield-iphone'
        : 'ios-top-shield';

  return (
    <div className="min-h-dvh flex flex-col text-white pb-24 md:pb-12">
      {/* ===================================================================== */}
      {/* CABECERA CORPORATIVA ECO LÓGICA GARCÍA — CON LOGO OFICIAL Y NUBE VIVA */}
      {/* ===================================================================== */}
      <header
        className={`sticky top-0 z-30 ${headerShieldClass} pb-1.5 px-2 sm:px-4 border-b border-emerald-500/25 shadow-[0_12px_36px_rgba(0,0,0,0.88)]`}
      >
        <div className="relative max-w-6xl mx-auto rounded-2xl pro-panel px-2.5 sm:px-4 py-2">
          <div className="xmas-header-lights" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2">
            {/* Identidad Corporativa con Logo Oficial */}
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              {!isStandalone && (
                <a
                  href="../index.html#app-logica"
                  title="Volver a ecologicagarcia.com"
                  className="hidden xl:inline-flex px-2.5 py-1.5 rounded-xl pro-inset hover:border-emerald-400/50 text-emerald-300 text-xs font-bold items-center gap-1 transition shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Sitio</span>
                </a>
              )}

              {/* Escudo Oficial Eco Lógica García */}
              <div className="relative w-9 h-9 rounded-xl bg-[#072615] border border-emerald-400/50 p-0.5 flex items-center justify-center shadow-[0_0_18px_rgba(63,216,106,0.32)] shrink-0">
                <img
                  src="./logo-ecologica.png"
                  alt="Logo Oficial Eco Lógica García"
                  className="w-full h-full object-contain rounded-lg"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#040b07] eco-live-dot"
                  title="Base Global Sincronizada en Vivo"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="font-black tracking-tight text-white text-xs sm:text-sm lg:text-base leading-none whitespace-nowrap">
                    ECO <span className="text-[#3FD86A]">LÓGICA</span>{' '}
                    <span className="text-emerald-100/90 font-extrabold">GARCÍA</span>
                  </h1>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-200/80 font-mono font-medium whitespace-nowrap mt-0.5">
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3FD86A] inline-block" />
                    {dbStats.totalOfflineCount.toLocaleString()} Chips
                  </span>
                  {dbStats.customCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-bold text-[9px] sm:text-[10px]">
                      +{dbStats.customCount} Nube
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Navegación Desktop */}
            <nav
              className="hidden md:flex items-center gap-1 p-1 rounded-xl pro-inset"
              role="tablist"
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
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition ${
                      active
                        ? 'bg-[#3FD86A] text-black shadow-[0_0_16px_rgba(63,216,106,0.4)]'
                        : 'text-emerald-100/80 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {item.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                          active ? 'bg-black text-[#3FD86A]' : 'bg-[#3FD86A] text-black'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Controles Rápidos Optimizados para Móvil y Escritorio */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Botón táctil para ciclar letra en móvil (A -> A+ -> A++) */}
              <button
                type="button"
                onClick={cycleTextScale}
                title="Cambiar tamaño de letra (A / A+ / A++)"
                className="sm:hidden px-2 py-1.5 rounded-xl pro-inset font-mono text-xs font-black text-emerald-300 hover:text-white transition"
              >
                {TEXT_SCALE_OPTIONS.find((o) => o.id === textScale)?.shortLabel || 'A'}
              </button>

              {/* Segmented control en tablet/desktop */}
              <div
                className="hidden sm:flex items-center p-0.5 rounded-xl pro-inset"
                role="group"
                aria-label="Tamaño de letra"
              >
                {TEXT_SCALE_OPTIONS.map((opt) => {
                  const active = textScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectTextScale(opt.id)}
                      title={opt.fullLabel}
                      aria-pressed={active}
                      className={`px-2 py-1 rounded-lg font-mono text-xs font-black transition ${
                        active ? 'bg-[#3FD86A] text-black' : 'text-emerald-200/80 hover:text-white'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setVoiceEnabled(!voiceEnabled)}
                aria-label={voiceEnabled ? 'Desactivar voz' : 'Activar voz'}
                title={voiceEnabled ? 'Voz activada' : 'Voz desactivada'}
                className={`p-2 rounded-xl pro-inset text-xs font-bold transition ${
                  voiceEnabled ? 'text-emerald-300 border-emerald-400/40' : 'text-gray-500'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={toggleHudMode}
                title={isHudMode ? 'Volver a modo completo' : 'Activar Modo Mesa (Operador Rápido)'}
                aria-pressed={isHudMode}
                className={`px-2 sm:px-2.5 py-1.5 rounded-xl font-black text-xs flex items-center gap-1 transition shrink-0 ${
                  isHudMode
                    ? 'bg-amber-400 text-black border border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                    : 'pro-inset hover:border-emerald-400/50 text-emerald-300'
                }`}
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Mesa</span>
              </button>

              <button
                type="button"
                onClick={handleInstantCloudSync}
                disabled={isCloudSyncing}
                title={
                  (cloudSyncStatus.unsyncedCount || 0) > 0
                    ? `Sincronizar ahora ${cloudSyncStatus.unsyncedCount} chip(s) con todos los equipos`
                    : `Base Global sincronizada en todos los celulares y PCs (${dbStats.customCount || 0} chips personalizados) · Toca para actualizar`
                }
                className={`px-2 sm:px-2.5 py-1.5 rounded-xl font-black text-xs flex items-center gap-1 transition shrink-0 ${
                  (cloudSyncStatus.unsyncedCount || 0) > 0
                    ? 'bg-amber-400 hover:bg-amber-300 text-black border border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                    : 'pro-inset hover:border-emerald-400/50 text-emerald-300'
                }`}
              >
                {isCloudSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-300" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span className="hidden lg:inline">
                  {(cloudSyncStatus.unsyncedCount || 0) > 0
                    ? `Subir (${cloudSyncStatus.unsyncedCount})`
                    : 'Nube'}
                </span>
                {dbStats.customCount > 0 && (cloudSyncStatus.unsyncedCount || 0) === 0 && (
                  <span className="font-mono text-[10px] text-emerald-400">
                    {dbStats.customCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={openAddModal}
                title={
                  (dbStats.unsyncedCount || 0) > 0
                    ? `Tienes ${dbStats.unsyncedCount} chip(s) en este celular listos para sincronizar`
                    : 'Agregar o editar chips IC / Base Global Sincronizada'
                }
                className="relative px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-xs flex items-center gap-1 shadow-[0_0_16px_rgba(63,216,106,0.35)] transition"
              >
                <Database className="w-3.5 h-3.5" />
                <span>+Chip</span>
                {dbStats.pendingCount + (dbStats.unsyncedCount || 0) > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-black text-[10px] font-black flex items-center justify-center border border-black">
                    {dbStats.pendingCount + (dbStats.unsyncedCount || 0)}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* CONTENEDOR PRINCIPAL ADAPTATIVO (MÓVIL, TABLET Y WORKSTATION PC)      */}
      {/* ===================================================================== */}
      <main
        ref={scannerTopRef}
        className="max-w-6xl w-full mx-auto px-2.5 sm:px-4 pt-2.5 sm:pt-4 flex-1"
      >
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#3FD86A] text-black font-black text-xs shadow-2xl flex items-center gap-1.5 max-w-[92vw] text-center"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{toastMsg}</span>
          </div>
        )}

        {/* ================================================================= */}
        {/* 1. PÁGINA DE ESCÁNER — WORKSTATION DE 2 COLUMNAS EN PC / 1 EN MÓVIL */}
        {/* ================================================================= */}
        {activeTab === 'search' && (
          <div className="space-y-3.5">
            {/* BANNER HUD CUANDO EL MODO MESA ESTÁ ACTIVO */}
            {isHudMode && (
              <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-950/85 via-black to-emerald-950/85 border-2 border-amber-400/75 shadow-[0_0_24px_rgba(251,191,36,0.22)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-black flex items-center justify-center font-black shrink-0">
                    <Zap className="w-5 h-5 fill-current" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono font-black text-xs sm:text-sm text-white flex items-center gap-1.5 truncate">
                      <span>MODO MESA DE SEPARACIÓN</span>
                      <span className="px-1.5 py-0.2 rounded bg-amber-400 text-black text-[9px] font-black uppercase shrink-0">
                        Rápido
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-300 font-mono block truncate">
                      Dicta GB y bolsa en voz alta · Suma y limpia para el siguiente chip
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="px-2.5 py-1 rounded-xl bg-black/70 border border-emerald-400/50 font-mono text-xs font-black text-emerald-300">
                    Lote: {totalBatchPieces}
                  </div>
                  <button
                    type="button"
                    onClick={toggleHudMode}
                    className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 font-mono text-xs font-bold transition"
                  >
                    ✕ Salir
                  </button>
                </div>
              </div>
            )}

            <div className={`grid grid-cols-1 ${!isHudMode ? 'lg:grid-cols-12' : ''} gap-3.5 items-start`}>
              {/* ============================================================= */}
              {/* COLUMNA PRINCIPAL (7 COLS EN PC): ESCÁNER + TARJETA DE LECTURA */}
              {/* ============================================================= */}
              <div className={`${!isHudMode ? 'lg:col-span-7' : ''} space-y-3`}>
                {/* PANEL DEL ESCÁNER */}
                <div
                  className={`rounded-3xl pro-panel-elevated p-3.5 sm:p-5 space-y-3.5 ${
                    isHudMode ? 'border-amber-400/50' : ''
                  }`}
                >
                  {/* Barra de título del escáner */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#3FD86A]/15 border border-[#3FD86A]/40 text-[#3FD86A] font-mono font-black text-[10px] uppercase tracking-wider">
                        Detector IC Oficial
                      </span>
                      <span className="text-xs font-bold text-emerald-100/90">
                        Escribe el código grabado en la memoria
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleInstantCloudSync}
                      className="text-[11px] font-mono font-bold text-emerald-300/90 hover:text-white flex items-center gap-1 transition"
                      title="Toca para verificar sincronización con otros equipos"
                    >
                      <Cloud className="w-3.5 h-3.5 text-[#3FD86A]" />
                      <span>
                        {isCloudSyncing
                          ? 'Sincronizando...'
                          : `Nube al día${dbStats.customCount > 0 ? ` (${dbStats.customCount})` : ''}`}
                      </span>
                    </button>
                  </div>

                  {/* CAMPO DE BÚSQUEDA A ANCHO COMPLETO (NUNCA SE CORTA EN IPHONE) */}
                  <div className="relative flex items-center">
                    <Search
                      className={`w-5 h-5 sm:w-6 sm:h-6 absolute left-3.5 pointer-events-none ${
                        isHudMode ? 'text-amber-400' : 'text-[#3FD86A]'
                      }`}
                    />
                    <input
                      ref={inputRef}
                      type="text"
                      value={query}
                      onFocus={() => setIsInputFocused(true)}
                      onBlur={() => setTimeout(() => setIsInputFocused(false), 180)}
                      onChange={(e) => setQuery(e.target.value.toUpperCase())}
                      onKeyDown={handleSearchKeyDown}
                      placeholder={
                        isHudMode
                          ? 'Escribe chip (KMDP, KMGX, H9, JZ...)'
                          : dynamicSearchPlaceholder
                      }
                      aria-label="Código del chip"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      className={`w-full pl-11 sm:pl-12 pr-12 py-3.5 sm:py-4 rounded-2xl pro-inset focus:outline-none font-mono font-black text-lg sm:text-2xl text-white placeholder:text-emerald-100/40 placeholder:font-sans placeholder:font-medium placeholder:text-xs sm:placeholder:text-sm tracking-wider transition ${
                        isHudMode
                          ? 'focus:border-amber-400 border-amber-400/35'
                          : 'focus:border-[#3FD86A] focus:ring-2 focus:ring-[#3FD86A]/25'
                      }`}
                    />

                    {query && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery('');
                          inputRef.current?.focus();
                        }}
                        aria-label="Limpiar código"
                        className="absolute right-2.5 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 transition"
                      >
                        <X className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    )}
                  </div>

                  {/* ACCESO RÁPIDO A PREFIJOS DE MARCA DEBAJO DEL BUSCADOR */}
                  {!activeResult && !cpuWarning && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono text-emerald-200/80">
                        <span className="font-bold uppercase tracking-wider">
                          Toca el inicio de tu chip para escribir más rápido:
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('tutorial')}
                          className="text-[#3FD86A] hover:underline font-bold flex items-center gap-0.5"
                        >
                          <span>¿Dónde leer?</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                        {adaptivePrefixes.slice(0, 12).map((p) => (
                          <button
                            key={p.prefix}
                            type="button"
                            onClick={() => handleSelectPrefix(p.prefix)}
                            className="px-2.5 py-2 rounded-xl pro-inset hover:border-[#3FD86A]/60 flex flex-col items-center justify-center text-center transition active:scale-95 group"
                          >
                            <span className="font-mono font-black text-xs sm:text-sm text-white group-hover:text-[#3FD86A]">
                              {p.prefix}
                            </span>
                            <span className="text-[9px] text-emerald-200/70 truncate max-w-full">
                              {p.brand}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* ALERTA DIRECTA DE CHIP EQUIVOCADO (PURA RAM O PROCESADOR) */}
                  {/* ========================================================= */}
                  {cpuWarning && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/95 to-[#16070b] border-2 border-rose-500/85 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center shrink-0">
                            <AlertTriangle className="w-5 h-5 text-rose-400" />
                          </div>
                          <div className="min-w-0">
                            <span className="px-2 py-0.5 rounded bg-rose-500 text-white font-mono font-black text-[10px] uppercase">
                              {cpuWarning.isRamOnlyWarning ? 'CHIP DE PURA RAM' : 'ES PROCESADOR / CPU'}
                            </span>
                            <div className="text-sm sm:text-base font-black text-white truncate mt-0.5">
                              {cpuWarning.isRamOnlyWarning
                                ? `Solo Memoria RAM (${cpuWarning.ramDetected || cpuWarning.cpuBrand})`
                                : `${cpuWarning.cpuType} (${cpuWarning.cpuBrand})`}
                            </div>
                          </div>
                        </div>
                        <span className="px-3 py-1.5 rounded-xl bg-rose-500 text-white font-mono font-black text-xs sm:text-sm shrink-0">
                          0 GB
                        </span>
                      </div>
                      <p className="text-xs text-rose-100/95 leading-relaxed bg-black/40 p-2.5 rounded-xl border border-rose-400/25">
                        Este chip <strong>no tiene los Gigabytes del teléfono</strong>. Busca en la
                        lógica el chip de almacenamiento que inicia con:{' '}
                        <strong className="font-mono text-emerald-300">
                          KLM · KLU · KM · H9 · HN8T · JZ · JW · SDIN · THG · KICM
                        </strong>
                      </p>
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* MODO MESA / HUD DE OPERADOR RÁPIDO                        */}
                  {/* ========================================================= */}
                  {isHudMode && activeResult && theme && activeTypeInfo && activeBoardTier && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="rounded-2xl border-2 border-amber-400/80 bg-gradient-to-b from-[#141006] via-black to-[#05130b] p-3.5 sm:p-4 shadow-[0_0_30px_rgba(251,191,36,0.22)] space-y-3"
                    >
                      <div
                        className={`p-2.5 sm:p-3 rounded-xl border-2 flex items-center justify-between gap-2 ${activeBoardTier.boxClass}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Box className="w-5 h-5 shrink-0" />
                          <span className="font-mono font-black text-xs sm:text-sm uppercase tracking-wide truncate">
                            {activeBoardTier.boxLabel}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-black/70 font-mono text-[10px] font-black shrink-0">
                          {activeBoardTier.tierName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-2xl border-2 font-mono font-black text-4xl sm:text-6xl tracking-tight leading-none shrink-0 ${theme.badge}`}
                          >
                            {activeResult.storage}
                          </div>
                          <div className="min-w-0">
                            <div className="font-mono font-black text-lg sm:text-2xl text-white truncate">
                              {activeTypeInfo.badge}
                            </div>
                            <div className="text-xs font-mono text-gray-300 truncate">
                              {activeResult.manufacturer}{' '}
                              {hasDualMemoryInChip ? `· RAM ${activeResult.ram}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                          <button
                            type="button"
                            onClick={() => speakChipResult(activeResult, true, false, true)}
                            aria-label="Escuchar capacidad y caja"
                            className="p-3 sm:p-3.5 rounded-xl bg-black/70 border border-emerald-400/40 text-emerald-300 hover:bg-black transition shrink-0"
                          >
                            <Volume2 className="w-5 h-5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => addChipToBatch(activeResult)}
                            className="flex-1 sm:flex-initial px-5 sm:px-7 py-3 sm:py-4 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-sm sm:text-base flex items-center justify-center gap-1.5 shadow-[0_0_25px_rgba(63,216,106,0.5)] active:scale-95 transition"
                          >
                            <Plus className="w-5 h-5 stroke-[3]" />
                            <span>+1 SUMAR</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* TARJETA MAESTRA DE RESULTADO (DISEÑO PROFESIONAL CLARO)   */}
                  {/* ========================================================= */}
                  {!isHudMode && activeResult && theme && activeTypeInfo && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`rounded-3xl border-2 p-3.5 sm:p-5 transition-all space-y-3.5 ${theme.card}`}
                    >
                      {/* PASO 1: INSTRUCCIÓN DIRECTA DE SEPARACIÓN (BOLSA Y CAJA) */}
                      {activeBoardTier && (
                        <div
                          className={`p-2.5 sm:p-3 rounded-2xl border flex items-center justify-between gap-2 flex-wrap ${activeBoardTier.boxClass}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Box className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                            <span className="font-mono font-black text-xs sm:text-sm uppercase tracking-wide">
                              {activeBoardTier.boxLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {(activeResult.isCustom || activeResult.source === 'custom-db') && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-400 text-black font-mono font-black text-[10px] shadow">
                                ☁️ ACTUALIZADO EN NUBE
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-lg bg-black/70 font-mono text-[11px] font-black text-white">
                              {activeBoardTier.tierName}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* PASO 2: LECTURA PRINCIPAL GIGANTE + ACCIONES RÁPIDAS */}
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                          {/* Badge Gigante de GB */}
                          <div
                            className={`px-4 sm:px-6 py-3 sm:py-3.5 rounded-2xl border-2 font-mono font-black text-3xl sm:text-5xl tracking-tight leading-none shrink-0 shadow-lg ${theme.badge}`}
                          >
                            {activeResult.storage}
                          </div>

                          <div className="min-w-0 space-y-1 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md bg-black/70 border border-emerald-400/50 font-mono font-black text-xs text-[#3FD86A]">
                                {activeTypeInfo.badge}
                              </span>
                              <span className="text-xs font-mono text-emerald-200/90 font-semibold">
                                {activeTypeInfo.desc}
                              </span>
                            </div>
                            <div className="font-black text-base sm:text-xl text-white truncate">
                              {activeResult.manufacturer}
                            </div>
                            <div className="text-xs font-mono text-gray-300 leading-snug">
                              {hasDualMemoryInChip
                                ? `Incluye ${activeResult.ram} RAM (se clasifica por ${activeResult.storage})`
                                : 'Memoria pura de almacenamiento'}
                            </div>
                          </div>
                        </div>

                        {/* Botones de Acción Táctiles */}
                        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => speakChipResult(activeResult, true, false, true)}
                            aria-label="Escuchar capacidad y tipo"
                            className="px-3 py-2.5 rounded-xl bg-black/65 hover:bg-black/85 border border-emerald-400/40 text-emerald-300 font-mono font-bold text-xs flex items-center gap-1.5 transition shrink-0"
                            title="Escuchar capacidad en voz alta"
                          >
                            <Volume2 className="w-4 h-4" />
                            <span>Voz</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditChipModal(activeResult)}
                            aria-label="Editar capacidad o datos del chip"
                            className="px-3 py-2.5 rounded-xl bg-black/65 hover:bg-white/10 border border-white/20 text-emerald-200 font-bold text-xs flex items-center gap-1.5 transition shrink-0"
                            title="Actualizar capacidad de este chip en todos los equipos"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#3FD86A]" />
                            <span>Editar / Sugerir GB</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => addChipToBatch(activeResult)}
                            className="ml-auto flex-1 sm:flex-none px-4 sm:px-5 py-2.5 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_0_22px_rgba(63,216,106,0.45)] active:scale-95 transition"
                          >
                            <Plus className="w-4 h-4 stroke-[3]" />
                            <span>+1 Bolsa {activeResult.storage}</span>
                          </button>
                        </div>
                      </div>

                      {/* PASO 3: REPRESENTACIÓN VISUAL DEL CHIP FÍSICO (QUÉ LETRAS INDICAN LOS GB) */}
                      <div className="p-3 sm:p-3.5 rounded-2xl chip-silicon-surface space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-gray-400">
                          <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                            Lectura visual sobre el chip físico
                          </span>
                          {activeDiff?.why && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-black">
                              {activeDiff.why}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5">
                          <div className="font-mono flex items-center gap-1 flex-wrap">
                            {activeDiff && activeDiff.highlight ? (
                              <>
                                {activeDiff.pre && (
                                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/15 text-gray-200 font-bold text-sm sm:text-base">
                                    {activeDiff.pre}
                                  </span>
                                )}
                                <span
                                  className={`px-2.5 py-1 rounded-lg font-black text-sm sm:text-base border-2 ${theme.badge}`}
                                  title="Esta parte del código define los Gigabytes"
                                >
                                  {activeDiff.highlight}
                                </span>
                                {activeDiff.post && (
                                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/15 text-gray-300 font-bold text-sm sm:text-base break-all">
                                    {activeDiff.post}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="font-mono font-black text-sm sm:text-base text-white break-all">
                                {activeResult.code}
                              </span>
                            )}
                          </div>

                          {activeDiff?.ruleDetail && (
                            <p className="text-[11px] text-emerald-100/80 leading-snug sm:max-w-xs">
                              {activeDiff.ruleDetail}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* PASO 4: 4 FICHAS TÉCNICAS CLARAS */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="px-3 py-2 rounded-xl bg-emerald-950/55 border border-emerald-400/45 flex flex-col justify-between">
                          <span className="text-[10px] font-mono font-bold text-[#3FD86A] uppercase">
                            1. Almacenamiento
                          </span>
                          <span className="font-mono font-black text-base sm:text-lg text-white mt-0.5">
                            {activeResult.storage}
                          </span>
                        </div>

                        <div className="px-3 py-2 rounded-xl bg-black/55 border border-white/15 flex flex-col justify-between">
                          <span className="text-[10px] font-mono font-bold text-emerald-300 uppercase">
                            2. Bolsa Destino
                          </span>
                          <span className="font-mono font-bold text-xs sm:text-sm text-sky-300 truncate mt-0.5">
                            {theme.bagLabel}
                          </span>
                        </div>

                        <div className="px-3 py-2 rounded-xl bg-black/55 border border-white/10 flex flex-col justify-between">
                          <span className="text-[10px] font-mono font-bold text-gray-400 uppercase">
                            3. RAM (No cuenta)
                          </span>
                          <span className="font-mono font-bold text-xs sm:text-sm text-gray-200 truncate mt-0.5">
                            {hasDualMemoryInChip ? activeResult.ram : 'Sin RAM'}
                          </span>
                        </div>

                        <div className="px-3 py-2 rounded-xl bg-black/55 border border-white/10 flex flex-col justify-between">
                          <span className="text-[10px] font-mono font-bold text-gray-400 uppercase">
                            4. Marca / Tipo
                          </span>
                          <span className="font-bold text-xs sm:text-sm text-white truncate mt-0.5">
                            {activeResult.manufacturer}
                          </span>
                        </div>
                      </div>

                      {/* PASO 5: VARIANTES DE TERMINACIÓN */}
                      {variantReport &&
                        (variantReport.sameCapacityVariants.length > 1 ||
                          variantReport.differentCapacityVariants.length > 0) && (
                          <div className="pt-2 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {variantReport.sameCapacityVariants.length > 1 && (
                              <div className="p-2.5 rounded-xl bg-black/45 border border-emerald-400/35 space-y-1.5">
                                <span className="text-[11px] font-mono font-extrabold text-emerald-300 flex items-center gap-1">
                                  <GitBranch className="w-3.5 h-3.5 shrink-0" />
                                  <span>MISMA CAPACIDAD ({activeResult.storage})</span>
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {variantReport.sameCapacityVariants.map((v) => (
                                    <button
                                      key={v.code}
                                      type="button"
                                      onClick={() => handleSelectChip(v)}
                                      className={`px-2 py-1 rounded-lg font-mono text-xs border transition flex items-center gap-1 ${
                                        v.isCurrent
                                          ? 'bg-emerald-500/25 border-emerald-400 text-white'
                                          : 'bg-black/60 hover:bg-black/80 border-white/15 text-gray-300'
                                      }`}
                                    >
                                      <span className="text-gray-400">{v.basePart}</span>
                                      <span className="px-1 rounded bg-emerald-400/20 border border-emerald-400/50 font-black text-emerald-300">
                                        {v.diffTermination}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {variantReport.differentCapacityVariants.length > 0 && (
                              <div className="p-2.5 rounded-xl bg-black/45 border border-amber-400/35 space-y-1.5">
                                <span className="text-[11px] font-mono font-extrabold text-amber-300 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>TERMINACIÓN CAMBIA GB</span>
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {variantReport.differentCapacityVariants.map((v) => {
                                    const vTheme = getCapacityTheme(v.storage);
                                    return (
                                      <button
                                        key={v.code}
                                        type="button"
                                        onClick={() => handleSelectChip(v)}
                                        className="px-2 py-1 rounded-lg bg-black/65 hover:bg-black/90 border border-white/15 font-mono text-xs flex items-center gap-1.5 transition"
                                      >
                                        <span>
                                          <span className="text-gray-400">{v.basePart}</span>
                                          <span className="px-1 mx-0.5 rounded bg-white/10 font-black text-white underline decoration-amber-400">
                                            {v.diffTermination}
                                          </span>
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${vTheme.badge}`}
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
                  )}

                  {/* Estado sin coincidencias */}
                  {query.trim().length >= 2 &&
                    !activeResult &&
                    suggestions.length === 0 &&
                    !cpuWarning && (
                      <div className="p-4 rounded-2xl pro-inset border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <span className="text-xs sm:text-sm font-mono font-bold text-white block">
                            {isSearchingOnline
                              ? `Buscando "${query}" en base global...`
                              : `El código "${query}" aún no está registrado`}
                          </span>
                          <span className="text-xs text-emerald-200/75">
                            Agrégalo aquí y se sincronizará automáticamente en todos los celulares y PCs.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={openAddModal}
                          className="px-4 py-2.5 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-xs shrink-0 transition shadow-lg"
                        >
                          + Agregar &ldquo;{query}&rdquo; a la Base
                        </button>
                      </div>
                    )}

                  {/* SUGERENCIAS EN VIVO DE LA SERIE MIENTRAS ESCRIBES */}
                  {visibleSuggestions.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300/85 block">
                        Coincidencias cercanas (toca una para ver o editar):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {visibleSuggestions.map((item, idx) => {
                          const itemTheme = getCapacityTheme(item.storage);
                          const diff = highlightCodeDifference(item);
                          const tInfo = getChipTypeInfo(item);
                          return (
                            <button
                              key={`${item.code}-${item.partNumber}-${idx}`}
                              type="button"
                              onClick={() => handleSelectChip(item)}
                              className="px-3 py-2.5 rounded-xl pro-inset hover:border-[#3FD86A]/60 flex items-center justify-between gap-2 text-left transition"
                            >
                              <div className="min-w-0">
                                <div className="font-mono font-bold text-xs sm:text-sm flex items-center flex-wrap break-all">
                                  <span className="text-gray-300">{diff.pre}</span>
                                  <span
                                    className={`px-1 py-0.2 mx-0.5 rounded font-black ${itemTheme.badge}`}
                                  >
                                    {diff.highlight}
                                  </span>
                                  <span className="text-gray-300">{diff.post}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] text-emerald-200/75 truncate mt-0.5">
                                  <span>{item.manufacturer}</span>
                                  <span className="px-1.5 py-0.2 rounded bg-black/50 border border-emerald-400/35 text-emerald-300 font-mono font-bold">
                                    {tInfo.badge}
                                  </span>
                                  {(item.isCustom || item.source === 'custom-db') && (
                                    <span className="text-amber-300 font-bold">· ☁️ Nube</span>
                                  )}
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
                </div>

                {/* ========================================================= */}
                {/* MÁS BUSCADOS (DEBAJO DEL ESCÁNER CUANDO NO HAY BÚSQUEDA)  */}
                {/* ========================================================= */}
                {!query && !isHudMode && (
                  <div className="rounded-3xl pro-panel p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#3FD86A] flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 shrink-0" />
                        <span>Chips Más Consultados en Operación</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('tables')}
                        className="text-xs font-bold text-emerald-300 hover:text-white flex items-center gap-0.5"
                      >
                        <span>Ver catálogo completo</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {mostSearchedChips.slice(0, 6).map((item) => {
                        const cap = item.storage || item.capacity || '64GB';
                        const itemTheme = getCapacityTheme(cap);
                        const diff = highlightCodeDifference(item);
                        const tInfo = getChipTypeInfo(item);
                        return (
                          <div
                            key={item.code}
                            className="p-2.5 rounded-2xl pro-inset hover:border-[#3FD86A]/50 flex items-center justify-between gap-2 transition"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectChip(item)}
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="font-mono font-bold text-xs sm:text-sm flex items-center flex-wrap break-all">
                                <span className="text-gray-300">{diff.pre}</span>
                                <span className={`px-1 rounded font-black ${itemTheme.badge}`}>
                                  {diff.highlight}
                                </span>
                                <span className="text-gray-300">{diff.post}</span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="text-[10px] text-emerald-200/80 truncate">
                                  {item.manufacturer || item.brand}
                                </span>
                                <span className="px-1.5 py-0.2 rounded bg-white/10 text-emerald-300 font-mono font-bold text-[9px]">
                                  {tInfo.badge}
                                </span>
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSelectChip(item)}
                                className={`px-2.5 py-1 rounded-xl font-mono font-black text-xs border ${itemTheme.badge}`}
                              >
                                {cap}
                              </button>
                              <button
                                type="button"
                                onClick={() => addChipToBatch(item)}
                                title={`Sumar 1 (${cap}) al lote`}
                                aria-label={`Sumar ${cap} al lote`}
                                className="p-2 rounded-xl bg-white/10 hover:bg-[#3FD86A] hover:text-black text-emerald-300 transition"
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* ============================================================= */}
              {/* COLUMNA LATERAL (5 COLS EN PC): BOLSAS / LOTE + RECIENTES     */}
              {/* ============================================================= */}
              {!isHudMode && (
                <div className="lg:col-span-5 space-y-3.5">
                  {/* PANEL EN VIVO DE CONTEO DE BOLSAS / LOTE */}
                  <div className="rounded-3xl pro-panel p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-[#3FD86A]/15 border border-[#3FD86A]/40 flex items-center justify-center text-[#3FD86A]">
                          <PackageCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-white block leading-none">
                            Separación por Bolsas (GB)
                          </span>
                          <span className="text-[10px] text-emerald-200/75">
                            Suma piezas mientras escaneas
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#3FD86A] text-black font-mono font-black text-xs">
                          {totalBatchPieces} pzas
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('batch')}
                          className="text-xs font-bold text-[#3FD86A] hover:underline flex items-center gap-0.5"
                        >
                          <span>WhatsApp</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {QUICK_LOT_BUCKETS.map((b) => {
                        const count = batchCounts[b.key] || 0;
                        return (
                          <div
                            key={b.key}
                            className={`rounded-2xl p-2.5 border ${b.border} flex flex-col justify-between gap-2`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`px-2 py-0.5 rounded-md font-mono font-black text-xs border ${b.pill}`}
                              >
                                {b.label}
                              </span>
                              <span className="font-mono font-black text-lg text-white">
                                {count}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={() => handleAdjustBatchCount(b.key, -1)}
                                disabled={count <= 0}
                                aria-label={`Restar 1 a ${b.label}`}
                                className="py-1.5 rounded-lg bg-black/55 hover:bg-black/80 disabled:opacity-25 text-white flex items-center justify-center transition"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAdjustBatchCount(b.key, 1)}
                                aria-label={`Sumar 1 a ${b.label}`}
                                className="py-1.5 rounded-lg bg-white/15 hover:bg-[#3FD86A] hover:text-black text-white flex items-center justify-center transition"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ÚLTIMOS CHIPS CONSULTADOS + ACCESO A BASE SINCRONIZADA */}
                  <div className="rounded-3xl pro-panel p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-300">
                        Últimos Chips Consultados
                      </span>
                      <button
                        type="button"
                        onClick={openAddModal}
                        className="text-xs font-bold text-[#3FD86A] hover:underline flex items-center gap-1"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Sugerir / Editar</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {recentHistory.map((item) => {
                        const cap = item.storage || item.capacity || '64GB';
                        const itemTheme = getCapacityTheme(cap);
                        const diff = highlightCodeDifference(item);
                        return (
                          <button
                            key={item.code}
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
                              <span className="text-[10px] text-emerald-200/70 block truncate mt-0.5">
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
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 2. VISTA CATÁLOGO POR MARCA                                       */}
        {/* ================================================================= */}
        {activeTab === 'tables' && (
          <BrandTablesView
            onSelectChip={handleSelectChip}
            onAddChipToBatch={addChipToBatch}
            onEditChip={openEditChipModal}
            catalogVersion={catalogVersion}
            usageVersion={usageVersion}
          />
        )}

        {/* ================================================================= */}
        {/* 3. VISTA GUÍA VISUAL                                              */}
        {/* ================================================================= */}
        {activeTab === 'tutorial' && <VisualTutorialView onSelectChip={handleSelectChip} />}

        {/* ================================================================= */}
        {/* 4. VISTA LOTE                                                     */}
        {/* ================================================================= */}
        {activeTab === 'batch' && (
          <BatchCounterPanel
            counts={batchCounts}
            onAdjustCount={handleAdjustBatchCount}
            onSetCount={handleSetBatchCount}
            onResetBatch={handleResetBatch}
            clientName={clientName}
            setClientName={setClientName}
          />
        )}
      </main>

      {/* ===================================================================== */}
      {/* BARRA INFERIOR MÓVIL — SE OCULTA AL ABRIR EL TECLADO                  */}
      {/* ===================================================================== */}
      {!compactKeyboardMode && (
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#030906]/95 backdrop-blur-lg border-t border-emerald-500/25 px-2.5 pt-1.5 ios-bottom-dock shadow-[0_-10px_30px_rgba(0,0,0,0.95)]"
          role="tablist"
          aria-label="Navegación móvil"
        >
          <div className="grid grid-cols-4 gap-1.5 max-w-md mx-auto p-1 rounded-2xl pro-panel">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 transition ${
                    active
                      ? 'bg-[#3FD86A] text-black font-black shadow-[0_0_14px_rgba(63,216,106,0.35)]'
                      : 'text-emerald-100/75 hover:text-white font-semibold'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[11px] leading-none">{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`absolute top-1 right-2 px-1.5 py-0.2 rounded-full font-mono font-black text-[10px] ${
                        active ? 'bg-black text-[#3FD86A]' : 'bg-[#3FD86A] text-black'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* MODAL DE INSTALACIÓN */}
      {isInstallModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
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
                <h3 className="font-black text-white text-sm sm:text-base">
                  Instalar Aplicación
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsInstallModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 transition"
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
                <div className="space-y-3 text-xs sm:text-sm text-emerald-100">
                  {deferredPrompt && (
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="w-full py-3 rounded-2xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-sm flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Download className="w-4 h-4" /> Instalar ahora
                    </button>
                  )}
                  <div className="p-3.5 rounded-2xl pro-inset space-y-2">
                    <p>1. Abre el menú de Chrome (⋮) arriba a la derecha.</p>
                    <p>
                      2. Toca <strong>Instalar aplicación</strong> o{' '}
                      <strong>Agregar a pantalla principal</strong>.
                    </p>
                  </div>
                </div>
              )}

              {installPlatformTab === 'ios' && (
                <div className="p-3.5 rounded-2xl pro-inset space-y-2 text-xs sm:text-sm text-emerald-100">
                  <p className="flex items-center gap-1 flex-wrap">
                    1. En Safari, toca <strong>Compartir</strong>{' '}
                    <Share className="w-3.5 h-3.5 inline text-emerald-400" /> en la barra inferior.
                  </p>
                  <p>
                    2. Elige <strong>Agregar a inicio</strong> y confirma en{' '}
                    <strong>Agregar</strong>.
                  </p>
                </div>
              )}

              {installPlatformTab === 'pc' && (
                <div className="p-3.5 rounded-2xl pro-inset space-y-2 text-xs sm:text-sm text-emerald-100">
                  <p>
                    1. En Chrome o Edge, haz clic en el ícono de instalar en la barra de
                    direcciones.
                  </p>
                  <p>
                    2. Confirma en <strong>Instalar</strong>.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AVISO DE ALMACENAMIENTO LOCAL */}
      {!cookieAccepted && !compactKeyboardMode && (
        <aside
          role="region"
          className="fixed bottom-16 md:bottom-4 left-3 right-3 z-50 max-w-3xl mx-auto p-3.5 rounded-2xl pro-panel-elevated flex items-center justify-between gap-3 flex-wrap"
        >
          <p className="text-xs text-emerald-100/90">
            Usamos almacenamiento local y sincronización en la nube para mantener tus chips y lotes
            actualizados.
          </p>
          <button
            type="button"
            onClick={() => handleAcceptCookies('accepted')}
            className="px-4 py-1.5 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-xs"
          >
            Aceptar
          </button>
        </aside>
      )}

      {/* MODAL BASE DE DATOS Y EDICIÓN CON PIN ADMIN */}
      <AdminDatabaseModal
        isOpen={isAdminOpen}
        onClose={() => {
          setIsAdminOpen(false);
          setEditingChipTarget(null);
        }}
        initialCode={activeResult ? '' : query}
        initialEditChip={editingChipTarget}
        onDatabaseUpdated={() => {
          refreshCatalogStateAfterSync();
          if (query) {
            const refreshed = decodeChipOffline(query);
            if (refreshed) setActiveResult(refreshed);
          }
        }}
      />
    </div>
  );
}
