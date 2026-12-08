import React, { useState, useMemo } from 'react';
import {
  Search,
  X,
  Pencil,
  Layers,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  Cloud,
  TrendingUp,
  Cpu,
  Globe,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  getAllEditableCatalog,
  capacityToGbNumber,
  getUsageProfile,
  getMostSearchedChips,
  normalizeCode,
} from '../services/icEngine';
import BrandLogoBadge from './BrandLogos';
import { useI18n } from '../i18n/LanguageContext';
import { translate } from '../i18n/translations';

// Extrae la anatomía exacta del código (Inicio + Clave de Capacidad + Terminación) y explicación técnica MIC
export function highlightCodeDifference(item, lang = 'es') {
  try {
    if (!item || !item.code) {
      return { pre: '', highlight: '', post: '', why: '', ruleDetail: '' };
    }
    const rawCode = String(item.code || '').toUpperCase();
    const repCode = String(item.representativePart || item.partNumber || rawCode).toUpperCase();
    const code = rawCode.length < 7 && repCode.startsWith(rawCode) ? repCode : rawCode;
    const isCompletedFromPrefix = code !== rawCode;
    const cap = item.storage || item.capacity || '64GB';

    if (/^KL[MU][48ABCDEFGH]G/.test(code)) {
      const seg = code.slice(3, 5);
      return {
        pre: code.slice(0, 3),
        highlight: seg,
        post: code.slice(5),
        isCompletedFromPrefix,
        why: translate(lang, 'diffKeyEq', { seg, cap }),
        ruleDetail: translate(lang, 'diffRuleSamsungKlm', {
          kind: code.startsWith('KLU') ? 'UFS' : 'eMMC',
          seg,
          cap,
        }),
      };
    }

    if (/^KM[23589][VFPLHBC][6789]/.test(code)) {
      const seg = code.slice(3, 5);
      return {
        pre: code.slice(0, 3),
        highlight: seg,
        post: code.slice(5),
        isCompletedFromPrefix,
        why: translate(lang, 'diffKeyEq', { seg, cap }),
        ruleDetail: translate(lang, 'diffRuleSamsungUmcp', {
          c3: code[3],
          c4: code[4],
          cap,
          ram: item.ram || 'LPDDR4X/5',
        }),
      };
    }

    if (/^KM[A-Z0-9]{2}/.test(code)) {
      const seg = code.slice(2, 4);
      return {
        pre: 'KM',
        highlight: seg,
        post: code.slice(4),
        isCompletedFromPrefix,
        why: translate(lang, 'diffSeriesEq', { seg, cap }),
        ruleDetail: translate(lang, 'diffRuleSamsungEmcp', { seg, cap }),
      };
    }

    if (/^(H9TP|H9TQ|H9HP|H9HK|H9HQ|H9QT|H9HR|H26M|H28U|H28S|HN8T)/.test(code) && code.length >= 6) {
      const seg = code.slice(4, 6);
      return {
        pre: code.slice(0, 4),
        highlight: seg,
        post: code.slice(6),
        isCompletedFromPrefix,
        why: translate(lang, 'diffCodeEq', { seg, cap }),
        ruleDetail: translate(lang, 'diffRuleHynix', { seg, head: code.slice(0, 6), cap }),
      };
    }

    const sdinMatch = code.match(/^(SDIN[A-Z0-9]+-)(\d+[GT]B?)(.*)$/);
    if (sdinMatch) {
      return {
        pre: sdinMatch[1],
        highlight: sdinMatch[2],
        post: sdinMatch[3] || '',
        isCompletedFromPrefix,
        why: translate(lang, 'diffEndEq', { seg: sdinMatch[2], cap }),
        ruleDetail: translate(lang, 'diffRuleSandisk', { seg: sdinMatch[2], cap }),
      };
    }

    if (/^THG(BM|AF|BX|LF|JF|BH)/.test(code) && code.length >= 8) {
      const m = code.slice(4, 10).match(/(G[56789]|T[01234])/);
      if (m) {
        const idx = code.indexOf(m[1], 4);
        return {
          pre: code.slice(0, idx),
          highlight: m[1],
          post: code.slice(idx + 2),
          isCompletedFromPrefix,
          why: translate(lang, 'diffCenterEq', { seg: m[1], cap }),
          ruleDetail: translate(lang, 'diffRuleKioxia', { seg: m[1], cap }),
        };
      }
    }

    if (/^K[56][AB][3456789]/.test(code)) {
      return {
        pre: code.slice(0, 3),
        highlight: code.slice(3, 4),
        post: code.slice(4),
        isCompletedFromPrefix,
        why: translate(lang, 'diffKeyEq', { seg: code[3], cap }),
        ruleDetail: translate(lang, 'diffRuleAppleKioxia', { seg: code[3], cap }),
      };
    }

    if (/^KICM22[345678]/.test(code)) {
      return {
        pre: 'KICM',
        highlight: code.slice(4, 7),
        post: code.slice(7),
        isCompletedFromPrefix,
        why: translate(lang, 'diffKeyEq', { seg: code.slice(4, 7), cap }),
        ruleDetail: translate(lang, 'diffRuleAppleKioxia', { seg: code.slice(4, 7), cap }),
      };
    }

    const h23Match = code.match(/^(H23[QB0]|H2JTD)(DG8|EG8|EH8|FG8|1T8|158|2T8|4T8|8T8)(.*)$/);
    if (h23Match) {
      return {
        pre: h23Match[1],
        highlight: h23Match[2],
        post: h23Match[3] || '',
        isCompletedFromPrefix,
        why: translate(lang, 'diffKeyEq', { seg: h23Match[2], cap }),
        ruleDetail: translate(lang, 'diffRuleAppleHynix', { seg: h23Match[2], cap }),
      };
    }

    const embeddedGbMatch = code.match(/^([A-Z0-9_-]*?)(004G|008G|016G|032G|064G|128G|256G|512G|4G|8G|16G|32G|64G|1T|2T)([A-Z0-9_-]*)$/);
    if (embeddedGbMatch && embeddedGbMatch[1].length >= 2) {
      return {
        pre: embeddedGbMatch[1],
        highlight: embeddedGbMatch[2],
        post: embeddedGbMatch[3] || '',
        isCompletedFromPrefix,
        why: translate(lang, 'diffKeyEq', { seg: embeddedGbMatch[2], cap }),
        ruleDetail: translate(lang, 'diffRuleEmbedded', { seg: embeddedGbMatch[2], cap }),
      };
    }

    if (/^J[A-Z0-9]{4}$/.test(rawCode)) {
      return {
        pre: rawCode.slice(0, 2),
        highlight: rawCode.slice(2),
        post: item.partNumber && item.partNumber !== rawCode ? ` → ${item.partNumber}` : '',
        isCompletedFromPrefix: false,
        why: `FBGA "${rawCode}" = ${cap}`,
        ruleDetail: translate(lang, 'diffRuleMicronFbga', {
          raw: rawCode,
          pn: item.partNumber && item.partNumber !== rawCode ? ` (${item.partNumber})` : '',
          cap,
        }),
      };
    }

    if (item.ruleSegment && code.includes(String(item.ruleSegment).toUpperCase())) {
      const seg = String(item.ruleSegment).toUpperCase();
      const idx = code.indexOf(seg);
      return {
        pre: code.slice(0, idx),
        highlight: code.slice(idx, idx + seg.length),
        post: code.slice(idx + seg.length),
        isCompletedFromPrefix,
        why: translate(lang, 'diffKeyEq', { seg, cap }),
        ruleDetail:
          lang === 'es' && item.explanation
            ? item.explanation
            : translate(lang, 'diffRuleGenericSeg', { seg, cap }),
      };
    }

    return {
      pre: '',
      highlight: code,
      post: '',
      isCompletedFromPrefix,
      why: translate(lang, 'diffCapFallback', { cap }),
      ruleDetail:
        lang === 'es' && (item.explanation || item.notes)
          ? item.explanation || item.notes
          : translate(lang, 'diffVerifiedFallback', { cap }),
    };
  } catch {
    return { pre: '', highlight: String(item?.code || ''), post: '', why: '', ruleDetail: '' };
  }
}

export function getCapacityPillStyle(storageStr) {
  const s = String(storageStr || '').toUpperCase();
  const num = parseInt(s.replace(/\D/g, ''), 10) || 0;
  if (s.includes('TB') || num >= 512) return 'bg-rose-500 text-white border-rose-300';
  if (num === 256) return 'bg-purple-500 text-white border-purple-300';
  if (num === 128) return 'bg-amber-400 text-black border-amber-200';
  if (num === 64) return 'bg-emerald-400 text-black border-emerald-200';
  if (num === 32) return 'bg-cyan-400 text-black border-cyan-200';
  return 'bg-sky-400 text-black border-sky-200';
}

const BRAND_GROUPS = [
  {
    id: 'Samsung',
    label: 'Samsung',
    shortDesc: 'eMMC (KLM), UFS (KLU) y eMCP / uMCP (KM)',
    tip: 'En KLM/KLU la 4ª letra indica los GB (BG=32, CG=64, DG=128, EG=256). En KM la memoria incluye RAM.',
    match: (mfg) => mfg.includes('samsung'),
  },
  {
    id: 'SK Hynix',
    label: 'SK Hynix',
    shortDesc: 'Series H26M, H28U, HN8T y H9TP / H9TQ / H9HP / H9HQ',
    tip: 'Los 2 dígitos después del prefijo de 4 letras (ej. H9HP52 = 64GB, H9HQ15 = 128GB) indican la capacidad.',
    match: (mfg) => mfg.includes('hynix') && !mfg.includes('apple') && !mfg.includes('iphone'),
  },
  {
    id: 'Micron',
    label: 'Micron (JW/JX/JZ)',
    shortDesc: 'Códigos cortos FBGA de 5 caracteres y MTFC / MT29',
    tip: 'Lee los 5 caracteres que empiezan con JW, JX, JY, JZ o JC (ej. JXD89 = 64GB, JZ034 = 256GB).',
    match: (mfg) => mfg.includes('micron'),
  },
  {
    id: 'SanDisk',
    label: 'SanDisk / WD',
    shortDesc: 'Memorias iNAND series SDIN7, SDIN8, SDINBDA, SDINFD',
    tip: 'Muy fácil de leer: los GB vienen escritos justo después del guion (ej. -64G, -128G, -256G).',
    match: (mfg) => mfg.includes('sandisk') || mfg.includes('western') || mfg.includes('wd'),
  },
  {
    id: 'Kioxia',
    label: 'Kioxia / Toshiba',
    shortDesc: 'Series THGBM, THGLF, THGAF y THGJF',
    tip: 'El código central define la capacidad: G7=16GB, G8=32GB, G9=64GB, T0=128GB, T1=256GB, T2=512GB.',
    match: (mfg) => (mfg.includes('kioxia') || mfg.includes('toshiba')) && !mfg.includes('iphone') && !mfg.includes('apple'),
  },
  {
    id: 'iPhone',
    label: 'Apple / iPhone',
    shortDesc: 'Memorias NAND de iPhone (H23Q, H23B, KICM, TSB, K6A)',
    tip: 'Incluye módulos NAND BGA60, BGA70, BGA110 y BGA315 desde 16GB hasta 2TB.',
    match: (mfg) => mfg.includes('apple') || mfg.includes('iphone'),
  },
  {
    id: 'Otras',
    label: 'FORESEE / Kingston / Otras',
    shortDesc: 'FORESEE, Kingston, YMTC (Huawei), BIWIN, Rayson y más',
    tip: 'En FORESEE, Kingston y BIWIN los GB casi siempre aparecen directos dentro del código (064G, 128G, 256G).',
    match: (mfg) =>
      mfg.includes('foresee') ||
      mfg.includes('longsys') ||
      mfg.includes('kingston') ||
      mfg.includes('ymtc') ||
      mfg.includes('biwin') ||
      mfg.includes('rayson') ||
      mfg.includes('scy') ||
      mfg.includes('phison') ||
      mfg.includes('silicon') ||
      mfg.includes('skyhigh') ||
      mfg.includes('cypress') ||
      mfg.includes('dosilicon') ||
      mfg.includes('xincun'),
  },
];

const CAPACITY_TIERS = [
  { id: '512GB+', label: '512 GB – 2 TB', dot: 'bg-rose-400', check: (gb) => gb >= 512 },
  { id: '256GB', label: '256 GB', dot: 'bg-purple-400', check: (gb) => gb === 256 },
  { id: '128GB', label: '128 GB', dot: 'bg-amber-400', check: (gb) => gb === 128 },
  { id: '64GB', label: '64 GB', dot: 'bg-emerald-400', check: (gb) => gb === 64 },
  { id: '32GB', label: '32 GB', dot: 'bg-cyan-400', check: (gb) => gb === 32 },
  { id: '16GB-', label: '4 – 16 GB', dot: 'bg-sky-400', check: (gb) => gb > 0 && gb <= 16 },
];

const CAPACITY_FILTER_PILLS = [
  { id: 'ALL', label: 'Todos', dot: '' },
  { id: '16GB-', label: '4–16GB', dot: 'bg-sky-400' },
  { id: '32GB', label: '32GB', dot: 'bg-cyan-400' },
  { id: '64GB', label: '64GB', dot: 'bg-emerald-400' },
  { id: '128GB', label: '128GB', dot: 'bg-amber-400' },
  { id: '256GB', label: '256GB', dot: 'bg-purple-400' },
  { id: '512GB+', label: '512GB+', dot: 'bg-rose-400' },
];

function resolveBrandGroupId(item) {
  const mfg = String(item?.manufacturer || item?.brand || '').toLowerCase();
  for (const bg of BRAND_GROUPS) {
    if (bg.match(mfg)) return bg.id;
  }
  return 'Otras';
}

function getShortTypeBadge(rawType) {
  const t = String(rawType || '').toUpperCase();
  if (t.includes('UMCP')) return 'uMCP';
  if (t.includes('EMCP')) return 'eMCP';
  if (t.includes('EMMC')) return 'eMMC';
  if (t.includes('UFS')) return 'UFS';
  if (t.includes('NVME') || t.includes('NAND')) return 'NAND';
  return rawType || 'IC';
}

function CatalogChipCard({ item, usageCount, rank = null, onSelectChip, onEditChip }) {
  const { lang, t } = useI18n();
  const diff = highlightCodeDifference(item, lang);
  const storageVal = item.storage || item.capacity || '64GB';
  const pillStyle = getCapacityPillStyle(storageVal);
  const typeBadge = getShortTypeBadge(item.type);
  const displayUses = Math.max(Number(usageCount) || 0, Number(item.totalUses) || 0, Number(item.globalCount) || 0);

  return (
    <div className="p-3.5 rounded-2xl pro-inset hover:border-[#3FD86A]/55 flex flex-col justify-between gap-2.5 transition">
      <button
        type="button"
        onClick={() => onSelectChip(item)}
        className="w-full text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3FD86A] rounded-xl"
      >
        {/* Código resaltado + GB */}
        <div className="flex items-start justify-between gap-2">
          <div className="font-mono font-bold text-sm sm:text-base flex items-center flex-wrap break-all min-w-0 flex-1 gap-y-0.5">
            {rank !== null && (
              <span className="mr-1.5 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[#3FD86A] font-mono text-xs font-black leading-none">
                #{rank}
              </span>
            )}
            <span className="text-gray-300">{diff.pre}</span>
            <span className={`px-1.5 py-0.5 mx-0.5 rounded-md font-black text-xs sm:text-sm ${pillStyle}`}>
              {diff.highlight}
            </span>
            <span className="text-gray-300">{diff.post}</span>
          </div>
          <span
            className={`px-2.5 py-1 rounded-xl font-mono font-black text-xs sm:text-sm border shrink-0 ${pillStyle}`}
          >
            {storageVal}
          </span>
        </div>

        {/* Explicación sencilla */}
        <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-200/85 flex-wrap">
          <span className="font-bold text-white">{item.manufacturer || item.brand}</span>
          <span className="px-1.5 py-0.5 rounded bg-black/55 border border-emerald-400/35 text-emerald-300 font-mono text-[11px] font-bold leading-none">
            {typeBadge}
          </span>
          {diff.why && (
            <span className="text-emerald-300 font-mono font-semibold">{diff.why}</span>
          )}
          {item.ram && item.ram !== 'Sin RAM integrada' && (
            <span className="text-gray-400 font-mono">· RAM {item.ram}</span>
          )}
          {item.isCustom && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/35 text-[11px] font-bold leading-none">
              {t('cloudBadge')}
            </span>
          )}
          {displayUses > 0 && (
            <span
              className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-mono text-[11px] font-bold leading-none inline-flex items-center gap-1"
              title={t('totalSearchesTooltip')}
            >
              {item.isGlobalTrend && <Globe className="w-3 h-3 shrink-0" />}
              <span>{displayUses}×</span>
            </span>
          )}
        </div>

        {(item.commonModels || item.notes) && (
          <p className="mt-1.5 text-xs text-gray-400 line-clamp-2 leading-snug">
            <span className="text-emerald-300/80 font-semibold">{t('devicesPrefix')}</span>
            {item.commonModels || item.notes}
          </p>
        )}
      </button>

      {/* Pie limpio con 2 acciones claras */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={() => onSelectChip(item)}
          className="text-xs font-extrabold text-[#3FD86A] hover:underline inline-flex items-center gap-1 py-1"
        >
          <span>{t('viewInScanner')}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {onEditChip && (
          <button
            type="button"
            onClick={() => onEditChip(item)}
            aria-label={`${t('editBtn')} ${item.code}`}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-emerald-100 font-bold text-xs flex items-center gap-1 transition"
          >
            <Pencil className="w-3.5 h-3.5 text-[#3FD86A]" />
            <span>{t('editBtn')}</span>
          </button>
        )}
      </div>
    </div>
  );
}

const BRAND_I18N_KEYS = {
  Samsung: { shortKey: 'brandShortSamsung', tipKey: 'brandTipSamsung' },
  'SK Hynix': { shortKey: 'brandShortHynix', tipKey: 'brandTipHynix' },
  Micron: { shortKey: 'brandShortMicron', tipKey: 'brandTipMicron' },
  SanDisk: { shortKey: 'brandShortSandisk', tipKey: 'brandTipSandisk' },
  Kioxia: { shortKey: 'brandShortKioxia', tipKey: 'brandTipKioxia' },
  iPhone: { shortKey: 'brandShortIphone', tipKey: 'brandTipIphone' },
  Otras: { labelKey: 'otherBrandsLabel', shortKey: 'brandShortOther', tipKey: 'brandTipOther' },
};

export default function BrandTablesView({
  onSelectChip,
  onEditChip,
  onAddMissingCode,
  onRefreshTrends,
  isRefreshingTrends = false,
  missingDemandedCodes = [],
  initialScope = 'ALL',
  catalogVersion = 0,
  usageVersion = 0,
  trendsVersion = 0,
}) {
  const { t } = useI18n();
  const [selectedScope, setSelectedScope] = useState(initialScope || 'ALL');
  const [selectedCapTier, setSelectedCapTier] = useState('ALL');
  const [searchText, setSearchText] = useState('');
  const [expandedBrands, setExpandedBrands] = useState({});

  function getBrandLabel(bg) {
    const keys = BRAND_I18N_KEYS[bg.id];
    return keys?.labelKey ? t(keys.labelKey) : bg.label;
  }
  function getBrandShortDesc(bg) {
    const keys = BRAND_I18N_KEYS[bg.id];
    return keys?.shortKey ? t(keys.shortKey) : bg.shortDesc;
  }
  function getBrandTip(bg) {
    const keys = BRAND_I18N_KEYS[bg.id];
    return keys?.tipKey ? t(keys.tipKey) : bg.tip;
  }

  React.useEffect(() => {
    if (initialScope && initialScope !== 'ALL') {
      setSelectedScope(initialScope);
    }
  }, [initialScope]);

  const allCatalog = useMemo(() => {
    try {
      const list = getAllEditableCatalog();
      return Array.isArray(list) ? list.filter((x) => x && x.code) : [];
    } catch {
      return [];
    }
  }, [catalogVersion]);

  const usageMap = useMemo(() => {
    try {
      return getUsageProfile()?.chips || {};
    } catch {
      return {};
    }
  }, [usageVersion, catalogVersion]);

  const customChips = useMemo(
    () => allCatalog.filter((x) => Boolean(x.isCustom)),
    [allCatalog]
  );

  const brandCounts = useMemo(() => {
    const counts = {};
    for (const bg of BRAND_GROUPS) counts[bg.id] = 0;
    for (const item of allCatalog) {
      const id = resolveBrandGroupId(item);
      counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }, [allCatalog]);

  function matchesCapTier(item, tierId) {
    if (tierId === 'ALL') return true;
    const gb = capacityToGbNumber(item.storage || item.capacity);
    const tier = CAPACITY_TIERS.find((t) => t.id === tierId);
    return tier ? tier.check(gb) : true;
  }

  function matchesSearch(item, rawQuery) {
    const q = rawQuery.toUpperCase().trim();
    if (!q) return true;
    const fields = [
      item.code,
      item.partNumber,
      item.manufacturer,
      item.brand,
      item.storage,
      item.capacity,
      item.type,
      item.commonModels,
      item.notes,
      ...(Array.isArray(item.aliases) ? item.aliases : []),
    ];
    return fields.some((f) => String(f || '').toUpperCase().includes(q));
  }

  // Lista base según filtro activo
  const filteredItems = useMemo(() => {
    let source = allCatalog;
    if (selectedScope === 'MOST_SEARCHED') {
      try {
        source = getMostSearchedChips(24) || [];
      } catch {
        source = [];
      }
      // En "Más Buscados" respetamos el ranking real global (no reordenamos por GB)
      return source.filter(
        (item) => matchesCapTier(item, selectedCapTier) && matchesSearch(item, searchText)
      );
    } else if (selectedScope === 'CUSTOM_SYNCED') {
      source = customChips;
    } else if (selectedScope !== 'ALL') {
      source = allCatalog.filter((item) => resolveBrandGroupId(item) === selectedScope);
    }

    return source
      .filter((item) => matchesCapTier(item, selectedCapTier) && matchesSearch(item, searchText))
      .sort(
        (a, b) =>
          capacityToGbNumber(b.storage || b.capacity) -
          capacityToGbNumber(a.storage || a.capacity)
      );
  }, [allCatalog, customChips, selectedScope, selectedCapTier, searchText, usageVersion, trendsVersion]);

  // Secciones agrupadas por Marca (cuando selectedScope === 'ALL' y no hay texto buscado)
  const brandSections = useMemo(() => {
    if (selectedScope !== 'ALL') return [];
    return BRAND_GROUPS.map((bg) => {
      const items = filteredItems.filter((item) => resolveBrandGroupId(item) === bg.id);
      return { ...bg, items };
    }).filter((sec) => sec.items.length > 0);
  }, [filteredItems, selectedScope]);

  // Secciones agrupadas por Capacidad GB (cuando el usuario eligió una marca específica o está buscando)
  const capacitySections = useMemo(() => {
    if (selectedScope === 'ALL' && !searchText.trim()) return [];
    return CAPACITY_TIERS.map((tier) => ({
      ...tier,
      items: filteredItems.filter((item) =>
        tier.check(capacityToGbNumber(item.storage || item.capacity))
      ),
    })).filter((sec) => sec.items.length > 0);
  }, [filteredItems, selectedScope, searchText]);

  const activeBrandMeta = BRAND_GROUPS.find((b) => b.id === selectedScope) || null;
  const hasFilters =
    selectedScope !== 'ALL' || selectedCapTier !== 'ALL' || Boolean(searchText.trim());

  function toggleExpandBrand(brandId) {
    setExpandedBrands((prev) => ({ ...prev, [brandId]: !prev[brandId] }));
  }

  function clearFilters() {
    setSelectedScope('ALL');
    setSelectedCapTier('ALL');
    setSearchText('');
  }

  return (
    <div className="space-y-4">
      {/* ================================================================= */}
      {/* CABECERA Y BARRA COMPACTA FIJA AL BAJAR (BUSCADOR + MARCA + GB)   */}
      {/* ================================================================= */}
      <section className="catalog-sticky-bar rounded-3xl pro-panel-elevated p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-[#3FD86A] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-black text-white leading-tight">
                  {t('catalogTitle')}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-mono text-xs font-bold">
                  {filteredItems.length}
                </span>
              </div>
              <p className="text-xs text-emerald-200/75 hidden sm:block">
                {t('catalogSubtitle')}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#3FD86A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              maxLength={48}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t('catalogSearchPlaceholder')}
              aria-label={t('catalogSearchAria')}
              className="w-full pl-10 pr-10 py-2 rounded-xl pro-inset text-base sm:text-sm font-mono text-white focus:outline-none focus:border-[#3FD86A]"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                aria-label={t('clearSearchAria')}
                className="touch-target absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Selector de Marca con Emblemas Reales */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label={t('filterByBrandAria')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedScope === 'ALL'}
            onClick={() => setSelectedScope('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition shrink-0 ${
              selectedScope === 'ALL'
                ? 'bg-[#3FD86A] text-black border-emerald-200'
                : 'pro-inset text-emerald-100/85 hover:border-emerald-400/50'
            }`}
          >
            {t('allBrandsTab', { count: allCatalog.length })}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedScope === 'MOST_SEARCHED'}
            onClick={() => setSelectedScope('MOST_SEARCHED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition shrink-0 inline-flex items-center gap-1.5 ${
              selectedScope === 'MOST_SEARCHED'
                ? 'bg-[#3FD86A] text-black border-emerald-200'
                : 'pro-inset text-emerald-100/85 hover:border-emerald-400/50'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{t('mostSearchedCatalogTab')}</span>
            {missingDemandedCodes.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-black leading-none ${
                  selectedScope === 'MOST_SEARCHED'
                    ? 'bg-black text-amber-300 keep-dark'
                    : 'bg-amber-400 text-black'
                }`}
              >
                +{missingDemandedCodes.length}
              </span>
            )}
          </button>

          {customChips.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={selectedScope === 'CUSTOM_SYNCED'}
              onClick={() => setSelectedScope('CUSTOM_SYNCED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition shrink-0 inline-flex items-center gap-1.5 ${
                selectedScope === 'CUSTOM_SYNCED'
                  ? 'bg-amber-400 text-black border-amber-200'
                  : 'pro-inset text-amber-200 border-amber-400/35 hover:border-amber-400/60'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{t('cloudTabCount', { count: customChips.length })}</span>
            </button>
          )}

          {BRAND_GROUPS.map((bg) => (
            <button
              key={bg.id}
              type="button"
              role="tab"
              aria-selected={selectedScope === bg.id}
              onClick={() => setSelectedScope(bg.id)}
              className={`px-2 py-1 rounded-xl text-xs font-black whitespace-nowrap border transition shrink-0 inline-flex items-center gap-1.5 ${
                selectedScope === bg.id
                  ? 'bg-[#3FD86A] text-black border-emerald-200 shadow-sm'
                  : 'pro-inset text-emerald-100/85 hover:border-emerald-400/50'
              }`}
            >
              <BrandLogoBadge brand={bg.id} size="sm" />
              <span className="font-mono text-[11px] opacity-85 pr-1">
                ({brandCounts[bg.id] || 0})
              </span>
            </button>
          ))}
        </div>

        {/* Filtro rápido por Capacidad GB */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 flex-1">
            {CAPACITY_FILTER_PILLS.map((pill) => {
              const active = selectedCapTier === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSelectedCapTier(pill.id)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-mono font-black border transition shrink-0 inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#3FD86A] text-black border-emerald-300'
                      : 'pro-inset text-emerald-100/85 hover:border-emerald-400/50'
                  }`}
                >
                  {pill.dot && (
                    <span className={`w-2 h-2 rounded-full shrink-0 ${pill.dot}`} />
                  )}
                  <span>{pill.id === 'ALL' ? t('allCapsPill') : pill.label}</span>
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-bold text-[#3FD86A] hover:underline whitespace-nowrap shrink-0"
            >
              {t('clearFiltersShort')}
            </button>
          )}
        </div>
      </section>

      {/* ================================================================= */}
      {/* VISTA ESPECIAL: MÁS BUSCADOS GLOBAL (ENTRE TODOS LOS EQUIPOS)     */}
      {/* ================================================================= */}
      {selectedScope === 'MOST_SEARCHED' ? (
        <div className="space-y-4">
          {/* Bloque 1: Códigos buscados que AÚN NO están registrados */}
          {missingDemandedCodes.length > 0 && (
            <section className="rounded-3xl pro-panel border-amber-400/45 p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-amber-400/25">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm sm:text-base font-black text-white">
                        {t('missingCodesTitle')}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black font-mono text-xs font-black">
                        {missingDemandedCodes.length}
                      </span>
                    </div>
                    <p className="text-xs text-amber-200/80 mt-0.5 leading-snug">
                      {t('missingCodesDesc')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {missingDemandedCodes.map((m) => (
                  <div
                    key={m.code}
                    className="p-3 rounded-2xl pro-inset border-amber-400/35 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-black text-sm sm:text-base text-white break-all">
                        {m.code}
                      </div>
                      <div className="text-xs text-amber-200/80 font-mono mt-0.5">
                        {m.count} {m.count === 1 ? t('searchSingular') : t('searchPlural')}
                        {m.deviceCount > 1 ? ` · ${t('devicesCount', { count: m.deviceCount })}` : ''}
                      </div>
                    </div>
                    {onAddMissingCode && (
                      <button
                        type="button"
                        onClick={() => onAddMissingCode(m.code)}
                        className="touch-target px-3 py-1.5 rounded-xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-xs flex items-center gap-1 shrink-0 transition"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>{t('addBtnShort')}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Bloque 2: Ranking Top Chips Más Buscados entre todos los equipos */}
          <section className="rounded-3xl pro-panel p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-500/20">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#3FD86A] shrink-0" />
                  <span>{t('topGlobalTitle')}</span>
                </h2>
                <p className="text-xs text-emerald-200/75 mt-0.5">
                  {t('topGlobalDesc')}
                </p>
              </div>
              {onRefreshTrends && (
                <button
                  type="button"
                  disabled={isRefreshingTrends}
                  onClick={onRefreshTrends}
                  className="px-3 py-1.5 rounded-xl pro-inset hover:border-emerald-400/50 text-xs font-bold text-emerald-200 inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingTrends ? 'animate-spin' : ''}`} />
                  <span>{isRefreshingTrends ? t('updatingShort') : t('refreshBtn')}</span>
                </button>
              )}
            </div>

            {filteredItems.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm font-bold text-white">{t('noFilterMatches')}</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 rounded-xl bg-[#3FD86A] text-black font-black text-xs"
                >
                  {t('clearFiltersBtn')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredItems.map((item, idx) => {
                  const stat = usageMap[normalizeCode(item.code)];
                  const totalUses = stat ? (stat.readCount || 0) + (stat.batchCount || 0) : 0;
                  return (
                    <CatalogChipCard
                      key={`top-${item.code}`}
                      item={item}
                      rank={idx + 1}
                      usageCount={totalUses}
                      onSelectChip={onSelectChip}
                      onEditChip={onEditChip}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl pro-panel p-8 text-center space-y-3">
          <p className="text-sm font-bold text-white">{t('noChipsFoundFilter')}</p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2.5 rounded-xl bg-[#3FD86A] text-black font-black text-xs sm:text-sm"
          >
            {t('showFullCatalog')}
          </button>
        </div>
      ) : selectedScope === 'ALL' && !searchText.trim() ? (
        /* =============================================================== */
        /* VISTA DIRECTORIO SECCIONADO POR MARCA (MUY CLARA Y ORDENADA)    */
        /* =============================================================== */
        <div className="space-y-4">
          {/* Bloque destacado de chips actualizados en la nube (solo si aplica) */}
          {selectedCapTier === 'ALL' && customChips.length > 0 && (
            <section className="rounded-3xl pro-panel border-amber-400/35 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-black text-white">
                      {t('recentCloudTitle')}
                    </h2>
                    <p className="text-xs text-amber-200/75">
                      {t('recentCloudDesc', { count: customChips.length })}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedScope('CUSTOM_SYNCED')}
                  className="text-xs font-extrabold text-amber-300 hover:underline inline-flex items-center gap-0.5 shrink-0"
                >
                  <span>{t('viewAllBtn')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {customChips.slice(0, 4).map((item) => {
                  const stat = usageMap[normalizeCode(item.code)];
                  const totalUses = stat ? (stat.readCount || 0) + (stat.batchCount || 0) : 0;
                  return (
                    <CatalogChipCard
                      key={`cloud-${item.code}`}
                      item={item}
                      usageCount={totalUses}
                      onSelectChip={onSelectChip}
                      onEditChip={onEditChip}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Secciones por cada Marca */}
          {brandSections.map((section) => {
            const isExpanded = Boolean(expandedBrands[section.id]);
            const previewCount = 4;
            const visibleList = isExpanded ? section.items : section.items.slice(0, previewCount);
            const hasMore = section.items.length > previewCount;
            const secLabel = getBrandLabel(section);

            return (
              <section key={section.id} className="rounded-3xl pro-panel p-4 sm:p-5 space-y-3.5">
                {/* Encabezado de Marca con Logo Real + guía de 1 línea */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-emerald-500/20">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <BrandLogoBadge brand={section.id} size="md" />
                      <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                        {secLabel}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-mono text-xs font-bold">
                        {section.items.length}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-200/80 leading-relaxed">
                      {getBrandTip(section)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedScope(section.id)}
                    className="self-start sm:self-center px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-[#3FD86A] font-bold text-xs inline-flex items-center gap-1 shrink-0 transition"
                  >
                    <span>{t('viewByGbBtn')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Tarjetas de la Marca */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {visibleList.map((item) => {
                    const stat = usageMap[normalizeCode(item.code)];
                    const totalUses = stat ? (stat.readCount || 0) + (stat.batchCount || 0) : 0;
                    return (
                      <CatalogChipCard
                        key={`${section.id}-${item.code}`}
                        item={item}
                        usageCount={totalUses}
                        onSelectChip={onSelectChip}
                        onEditChip={onEditChip}
                      />
                    );
                  })}
                </div>

                {/* Botón expandir / colapsar */}
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => toggleExpandBrand(section.id)}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-extrabold text-emerald-200 flex items-center justify-center gap-1.5 transition"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                    <span>
                      {isExpanded
                        ? t('showLessBrand', { brand: secLabel })
                        : t('showAllBrandChips', { count: section.items.length, brand: secLabel })}
                    </span>
                  </button>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        /* =============================================================== */
        /* VISTA DE MARCA ESPECÍFICA O BÚSQUEDA: SECCIONADO POR CAPACIDAD  */
        /* =============================================================== */
        <div className="space-y-4">
          {/* Guía de la marca seleccionada */}
          {activeBrandMeta && (
            <div className="rounded-2xl pro-panel border-emerald-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <BrandLogoBadge brand={activeBrandMeta.id} size="md" />
                  <h2 className="font-black text-base text-white">
                    {getBrandLabel(activeBrandMeta)}
                  </h2>
                  <span className="text-xs text-emerald-300 font-mono font-bold">
                    {getBrandShortDesc(activeBrandMeta)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
                  <strong>{t('howToIdentify')}</strong> {getBrandTip(activeBrandMeta)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScope('ALL')}
                className="self-start sm:self-center px-3 py-2 rounded-xl pro-inset hover:border-emerald-400/50 text-xs font-bold text-emerald-200 inline-flex items-center gap-1 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('allBrandsBack')}</span>
              </button>
            </div>
          )}

          {/* Secciones por Nivel de Capacidad (512GB+, 256GB, 128GB, 64GB, 32GB, 4-16GB) */}
          {capacitySections.map((capSec) => (
            <section key={capSec.id} className="rounded-3xl pro-panel p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-3 h-3 rounded-full shrink-0 ${capSec.dot}`} />
                  <h3 className="font-mono font-black text-sm sm:text-base text-white leading-snug">
                    {t('capacityGroupHeading', { label: capSec.label })}
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 font-mono text-xs font-bold text-emerald-200 whitespace-nowrap shrink-0">
                  {capSec.items.length} {capSec.items.length === 1 ? t('chipUnit') : t('chipsUnit')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {capSec.items.map((item) => {
                  const stat = usageMap[normalizeCode(item.code)];
                  const totalUses = stat ? (stat.readCount || 0) + (stat.batchCount || 0) : 0;
                  return (
                    <CatalogChipCard
                      key={`${capSec.id}-${item.code}`}
                      item={item}
                      usageCount={totalUses}
                      onSelectChip={onSelectChip}
                      onEditChip={onEditChip}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
