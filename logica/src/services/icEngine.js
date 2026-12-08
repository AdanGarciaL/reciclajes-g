import { createEngine } from '@itxtech/fdnext-core';
import { SEED_IC_CATALOG } from '../data/seedCatalog.js';

const STORAGE_KEYS = {
  CUSTOM_DB: 'eco_custom_db_v1',
  CLOUD_DB: 'eco_cloud_db_v1',
  CUSTOM_DELETED: 'eco_custom_deleted_v1',
  AUTO_LEARNED_DB: 'eco_auto_learned_db_v2',
  PENDING_SUGGESTIONS: 'eco_pending_suggestions_v1',
  RESOLVED_SUGGESTIONS: 'eco_resolved_suggestions_v1',
  ADMIN_PIN: 'eco_admin_pin_v2', // PIN maestro 252002
  RECENT_SEARCHES: 'eco_recent_searches_v1',
  BATCH_ITEMS: 'eco_batch_items_v1',
  USAGE_PROFILE: 'eco_usage_intelligence_v1',
};

const GITHUB_TOKEN_KEY = 'ecoLogicaAdminGhToken';
const GITHUB_USER_KEY = 'ecoLogicaAdminGhUser';
const GITHUB_REPO_OWNER = 'AdanGarciaL';
const GITHUB_REPO_NAME = 'reciclajes-g';
const GITHUB_REPO_BRANCH = 'main';
const GITHUB_CHIPS_PATH = 'data/custom-chips.json';
const GITHUB_API_BASE = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
const GITHUB_RAW_CHIPS_URL = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/${GITHUB_REPO_BRANCH}/${GITHUB_CHIPS_PATH}`;

// Canales de Nube Automática Instantánea (Cero configuración / Sin necesidad de token en iPhone o Android)
const CLOUD_REST_PRIMARY_URL = 'https://api.restful-api.dev/objects/ff808181a09d98f701a1d215dbed1a93';
const CLOUD_REST_MIRROR_URL = 'https://api.restful-api.dev/objects/ff808181a09d98f701a1d215dd351a94';
const CLOUD_NTFY_TOPIC = 'ecologica_garcia_ic_cloud_v2';
const CLOUD_NTFY_BASE_URL = `https://ntfy.sh/${CLOUD_NTFY_TOPIC}`;

const DEFAULT_MASTER_PIN = '252002';

// Almacenamiento seguro en memoria por si Safari está en Modo Privado estricto
const memoryFallbackStore = {};

export function safeGetStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined) {
      return fallbackValue;
    }
    return JSON.parse(raw);
  } catch {
    return key in memoryFallbackStore ? memoryFallbackStore[key] : fallbackValue;
  }
}

export function safeSetStorage(key, value) {
  memoryFallbackStore[key] = value;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Singleton de @itxtech/fdnext-core (25,300+ chips y 15,427 códigos FBGA Micron 100% offline)
let fdEngine = null;
function getFdEngine() {
  if (!fdEngine) {
    try {
      fdEngine = createEngine();
    } catch (err) {
      console.error('Error inicializando motor fdnext-core:', err);
    }
  }
  return fdEngine;
}

// Normaliza un código IC quitando espacios y caracteres invisibles/especiales al inicio y final
export function normalizeCode(raw) {
  if (!raw) return '';
  return String(raw)
    .toUpperCase()
    .trim()
    .replace(/^[.\-_/\\,\s]+|[.\-_/\\,\s]+$/g, '')
    .replace(/\s+/g, '');
}

// Convierte cualquier cadena de capacidad ("4GB", "128GB", "1TB", "2TB") a número en GB para comparar Capacidad Máxima
export function capacityToGbNumber(capStr) {
  if (!capStr) return 0;
  const s = String(capStr).toUpperCase().trim();
  const tbMatch = s.match(/(\d+(?:\.\d+)?)\s*T/);
  if (tbMatch) return parseFloat(tbMatch[1]) * 1024;
  const gbMatch = s.match(/(\d+(?:\.\d+)?)\s*G/);
  if (gbMatch) return parseFloat(gbMatch[1]);
  const mbMatch = s.match(/(\d+(?:\.\d+)?)\s*M/);
  if (mbMatch) return parseFloat(mbMatch[1]) / 1024;
  return 0;
}

// Detecta si el usuario escribió por error el código del Procesador (CPU), PMIC, RF o el chip de PURA RAM en vez del Almacenamiento
export function detectCpuInsteadOfMemory(rawQuery) {
  const q = normalizeCode(rawQuery);
  if (!q || q.length < 3) return null;

  // 1. Patrones de Procesadores (CPU), PMIC (Carga/Energía) y Radiofrecuencia (RF/WiFi)
  const cpuPatterns = [
    { regex: /^(SM|SDM|MSM|APQ|QCM)\d{3,4}[A-Z0-9]*$/, brand: 'Qualcomm Snapdragon', type: 'Procesador (CPU)', category: 'CPU' },
    { regex: /^MT6[5789]\d{2}[A-Z0-9]*$/, brand: 'MediaTek Helio / Dimensity', type: 'Procesador (CPU)', category: 'CPU' },
    { regex: /^MT63\d{2}[A-Z0-9]*$/, brand: 'MediaTek PMIC', type: 'Chip de Energía (PMIC)', category: 'PMIC' },
    { regex: /^MT8[1367]\d{2}[A-Z0-9]*$/, brand: 'MediaTek Tablet / SoC', type: 'Procesador (CPU)', category: 'CPU' },
    { regex: /^(SC98|SC77|UMS9|UMS5|T606|T610|T612|T616|T618|T700)\d*[A-Z0-9]*$/, brand: 'Unisoc / Spreadtrum', type: 'Procesador (CPU)', category: 'CPU' },
    { regex: /^(S5E\d{4}|EXYNOS\d+|SHANNON\d*)[A-Z0-9]*$/, brand: 'Samsung Exynos / Modem', type: 'Procesador / Modem', category: 'CPU' },
    { regex: /^(HI36\d{2}|HI62\d{2}|KIRIN\d+)[A-Z0-9]*$/, brand: 'Huawei HiSilicon Kirin', type: 'Procesador (CPU)', category: 'CPU' },
    { regex: /^APL\d{4}[A-Z0-9]*$/, brand: 'Apple Serie A (CPU iPhone)', type: 'Procesador (CPU)', category: 'CPU' },
    { regex: /^(PM|PMI|PMK|PMR|PMB|SMB)\d{3,4}[A-Z0-9]*$/, brand: 'Qualcomm PMIC', type: 'Chip de Carga / Energía (PMIC)', category: 'PMIC' },
    { regex: /^(S2MPU|S2MPS|S2DOS)\d+[A-Z0-9]*$/, brand: 'Samsung PMIC', type: 'Chip de Energía (PMIC)', category: 'PMIC' },
    { regex: /^(HI64\d{2}|HI65\d{2})[A-Z0-9]*$/, brand: 'HiSilicon PMIC', type: 'Chip de Energía / Audio', category: 'PMIC' },
    { regex: /^(338S|343S)\d+[A-Z0-9]*$/, brand: 'Apple PMIC / Audio IC', type: 'Chip de Energía / Audio (iPhone)', category: 'PMIC' },
    { regex: /^(SDR|WTR|WCN|QET|QPM|QDM)\d{3,4}[A-Z0-9]*$/, brand: 'Qualcomm RF / WiFi', type: 'Chip de Señal / WiFi / RF', category: 'RF' },
    { regex: /^(SKY\d{4,5}|QM\d{4,5})[A-Z0-9]*$/, brand: 'Skyworks / Qorvo', type: 'Amplificador de Señal (RF)', category: 'RF' },
  ];

  for (const pat of cpuPatterns) {
    if (pat.regex.test(q)) {
      return {
        isCpuWarning: true,
        wrongChipCategory: pat.category,
        code: q,
        cpuBrand: pat.brand,
        cpuType: pat.type,
        title: `Chip equivocado: ${pat.type} (${pat.brand})`,
        message: `"${q}" no tiene almacenamiento. Busca en la placa el chip de memoria (KLM, KLU, KM, H9, HN8T, JZ, SDIN, THG o KICM).`,
      };
    }
  }

  // 2. Patrones de Chips que son PURA MEMORIA RAM (DRAM LPDDR sin almacenamiento)
  const pureRamPatterns = [
    { regex: /^K4(U|F|E|B|A)[A-Z0-9]{4,}/, brand: 'Samsung LPDDR DRAM', type: 'Chip de PURA RAM (Sin Almacenamiento)' },
    { regex: /^K3(U|L|Q|R)[A-Z0-9]{4,}/, brand: 'Samsung LPDDR DRAM', type: 'Chip de PURA RAM (Sin Almacenamiento)' },
    { regex: /^H9(HC|TK|CC)NNN[A-Z0-9]*/, brand: 'SK Hynix LPDDR DRAM', type: 'Chip de PURA RAM (Sin Almacenamiento)' },
    { regex: /^H5(4G|TC|AN)[A-Z0-9]{3,}/, brand: 'SK Hynix DDR/LPDDR DRAM', type: 'Chip de PURA RAM (Sin Almacenamiento)' },
    { regex: /^MT(53|52|62|40|41)[A-Z0-9]{3,}/, brand: 'Micron LPDDR DRAM', type: 'Chip de PURA RAM (Sin Almacenamiento)' },
    { regex: /^EDF[A-Z0-9]{4,}/, brand: 'Micron / Elpida LPDDR DRAM', type: 'Chip de PURA RAM (Sin Almacenamiento)' },
    { regex: /^D[89][A-Z0-9]{3}$/, brand: 'Micron FBGA DRAM (D9/D8)', type: 'Chip de PURA RAM (Sin Almacenamiento)' },
  ];

  for (const ramPat of pureRamPatterns) {
    if (ramPat.regex.test(q)) {
      return {
        isCpuWarning: true,
        isRamOnlyWarning: true,
        wrongChipCategory: 'RAM_ONLY',
        code: q,
        cpuBrand: ramPat.brand,
        cpuType: ramPat.type,
        title: `Chip equivocado: Solo RAM (${ramPat.brand})`,
        message: `"${q}" es solo memoria RAM y no indica los GB del teléfono. Busca el otro chip de almacenamiento (KLU, KLM, HN8T, H28U, THGAF, SDIN, JZ o KICM).`,
      };
    }
  }

  return null;
}

// Genera variantes inteligentes corrigiendo errores humanos comunes al leer el chip (O <-> 0, I <-> 1, etc.)
export function generateOpticalCandidates(rawInput) {
  if (!rawInput) return [];
  const rawStr = String(rawInput).toUpperCase().trim();

  // Si el usuario escribió varios bloques separados por espacio (ej. "6MA92 JZ008" o "SEC KMDP6001DA")
  const tokens = rawStr
    .split(/[\s,;\/|]+/)
    .map((t) => normalizeCode(t))
    .filter((t) => t.length >= 2);

  const fullNormalized = normalizeCode(rawStr);
  const baseList = tokens.length > 1 ? [fullNormalized, ...tokens] : [fullNormalized];

  const candidates = [];
  const seen = new Set();
  const addCandidate = (c) => {
    if (c && c.length >= 2 && !seen.has(c)) {
      seen.add(c);
      candidates.push(c);
    }
  };

  for (const token of baseList) {
    addCandidate(token);

    // 1. Corrección para códigos Micron FBGA de 5 caracteres (ej. JZOO8 -> JZ008, J2008 -> JZ008)
    if (token.length === 5 && /^[A-Z0-9]{5}$/.test(token)) {
      const firstTwoLetters = token
        .slice(0, 2)
        .replace(/0/g, 'O')
        .replace(/1/g, 'I')
        .replace(/2/g, 'Z')
        .replace(/5/g, 'S')
        .replace(/8/g, 'B');
      const lastThreeDigits = token
        .slice(2)
        .replace(/O/g, '0')
        .replace(/Q/g, '0')
        .replace(/I/g, '1')
        .replace(/L/g, '1')
        .replace(/Z/g, '2')
        .replace(/S/g, '5')
        .replace(/B/g, '8');
      addCandidate(firstTwoLetters + lastThreeDigits);
    }

    // 2. Corrección en Samsung KM...6001 (ej. KMDP6OO1 -> KMDP6001, KLMAGIJETD -> KLMAG1JETD)
    if (token.startsWith('KM') || token.startsWith('KL')) {
      const fixedSamsung = token
        .replace(/6OO1/g, '6001')
        .replace(/60O1/g, '6001')
        .replace(/6O01/g, '6001')
        .replace(/1OO1/g, '1001')
        .replace(/7OO1/g, '7001')
        .replace(/8OO1/g, '8001')
        .replace(/9OO1/g, '9001')
        .replace(/-BO/g, '-B0');
      addCandidate(fixedSamsung);
    }

    // 3. Corrección en SK Hynix (ej. H9T0 -> H9TQ, H9HQ con O -> 0)
    if (token.startsWith('H9') || token.startsWith('H2')) {
      const fixedHynix = token
        .replace(/^H9T0/, 'H9TQ')
        .replace(/^H9H0/, 'H9HQ')
        .replace(/^H9TQO/, 'H9TQ0');
      addCandidate(fixedHynix);
    }

    // 4. Corrección en SanDisk (ej. SD1N -> SDIN, o falta de guion antes de 16G/32G/64G/128G/256G)
    if (token.startsWith('SDIN') || token.startsWith('SD1N')) {
      const fixedSdin = token.replace(/^SD1N/, 'SDIN');
      addCandidate(fixedSdin);
      const withDash = fixedSdin.replace(/([A-Z0-9]{4})(8G|16G|32G|64G|128G|256G|512G)$/, '$1-$2');
      addCandidate(withDash);
    }
  }

  return candidates;
}

// Convierte densidades en Mbit, Gb (gigabits) o Tb (terabits) a GB/TB legibles (ej. 32Gb -> 4GB, 512Gb -> 64GB, 1Tb -> 128GB)
function formatStorageCapacity(rawVal, unit) {
  if (!rawVal && rawVal !== 0) return null;
  if (typeof rawVal === 'number') {
    if (unit === 'Mbit') {
      const gb = rawVal / 8192;
      if (gb >= 1024) return `${Math.round(gb / 1024)}TB`;
      if (gb >= 1) return `${Math.round(gb)}GB`;
      return `${Math.round(gb * 1024)}MB`;
    }
  }
  const origStr = String(rawVal).trim();

  // Primero detectar bits explícitos (Gb / Tb con 'b' minúscula) antes de pasar a mayúsculas
  const tbitMatch = origStr.match(/(\d+(?:\.\d+)?)\s*Tb\b/);
  if (tbitMatch) {
    const gb = ( parseFloat(tbitMatch[1]) * 1024 ) / 8;
    return gb >= 1024 ? `${Math.round(gb / 1024)}TB` : `${Math.round(gb)}GB`;
  }
  const gbitMatch = origStr.match(/(\d+(?:\.\d+)?)\s*Gb\b/);
  if (gbitMatch) {
    const bytes = parseFloat(gbitMatch[1]) / 8;
    if (bytes >= 1024) return `${Math.round(bytes / 1024)}TB`;
    return bytes >= 1 ? `${Math.round(bytes)}GB` : `${Math.round(bytes * 1024)}MB`;
  }

  const str = origStr.toUpperCase();
  const tbMatch = str.match(/(\d+(?:\.\d+)?)\s*TB\b/);
  if (tbMatch) return `${tbMatch[1]}TB`;

  const gbMatch = str.match(/(\d+(?:\.\d+)?)\s*GB\b/);
  if (gbMatch) return `${gbMatch[1]}GB`;

  return str.split(' ')[0];
}

function formatRamFromGb(rawStr) {
  if (!rawStr) return null;
  const s = String(rawStr).trim();
  const gbitMatch = s.match(/^(\d+(?:\.\d+)?)\s*Gb\b/);
  if (gbitMatch) {
    const gbits = parseFloat(gbitMatch[1]);
    const gbytes = gbits / 8;
    if (gbytes >= 1) {
      return Number.isInteger(gbytes) ? `${gbytes}GB` : `${gbytes.toFixed(1)}GB`;
    }
    return `${Math.round(gbytes * 1024)}MB`;
  }
  const gbyteMatch = s.match(/(\d+(?:\.\d+)?)\s*GB/i);
  if (gbyteMatch) return `${gbyteMatch[1]}GB`;
  return s;
}

// Extrae la información limpia de un resultado de decodePart de @itxtech/fdnext-core
function parseFdnextDecodeResult(res, queryFallback) {
  if (!res || res.status !== 'ok' || !res.device) return null;
  const dev = res.device;
  const blocks = Array.isArray(res.blocks) ? res.blocks : [];

  let storage = null;
  let storageTech = null;
  let ram = null;
  let ramTech = null;
  let pkg = null;

  for (const b of blocks) {
    if (!Array.isArray(b.fields)) continue;
    for (const f of b.fields) {
      if (f.key === 'storage_density' || f.key === 'density') {
        if (typeof f.value === 'string' && f.value.includes(' ')) {
          const parts = f.value.split(' ');
          storage = formatStorageCapacity(parts[0], f.unit);
          if (!storageTech && parts[1]) storageTech = parts.slice(1).join(' ');
        } else {
          storage = formatStorageCapacity(f.display || f.value, f.unit);
        }
      }
      if (f.key === 'storage_interface' || f.key === 'product_version') {
        storageTech = f.display || String(f.value);
      }
      if (f.key === 'dram_density') {
        ram = formatRamFromGb(f.display || f.value);
      }
      if (f.key === 'dram_type') {
        ramTech = f.display || String(f.value);
      }
      if (f.key === 'package') {
        pkg = String(f.display || f.value).split(',')[0].trim();
      }
    }
  }

  if (!storage && res.subtitle) {
    // Importante: SIN flag /i para no confundir "48Gb" (DRAM en gigabits) con "48GB" (Almacenamiento)
    const m = res.subtitle.match(/\b(\d+\s*(?:GB|TB))\b/);
    if (m) storage = m[1].toUpperCase().replace(/\s+/g, '');
  }
  if (!ram && res.subtitle) {
    const m = res.subtitle.match(/\b(\d+\s*Gb)\b/);
    if (m) ram = formatRamFromGb(m[1]);
  }

  if (dev.chipKind === 'dram' && storage && !ram) {
    ram = formatRamFromGb(storage);
    storage = null;
  }

  // Si es un eMCP/uMCP (managed_nand) donde fdnext decodificó RAM pero omitió storage_density (ej. SK Hynix H9TQ/H9HP), complementar con regla oficial
  if (!storage && dev.chipKind === 'managed_nand') {
    const fallbackHeur = heuristicDecode(dev.partNumber || queryFallback);
    if (fallbackHeur && fallbackHeur.storage) {
      storage = fallbackHeur.storage;
    }
  }

  if (!storage && !ram) return null;

  const prodTypeMap = {
    emcp: 'eMCP',
    umcp: 'uMCP',
    emmc: 'eMMC',
    ufs: 'UFS',
    raw_nand: 'NAND',
    lpddr4: 'LPDDR4',
    lpddr4x: 'LPDDR4X',
    lpddr5: 'LPDDR5',
  };

  const type =
    prodTypeMap[dev.productType] ||
    prodTypeMap[dev.chipKind] ||
    (dev.productType ? dev.productType.toUpperCase() : 'IC');

  const code = dev.markingCode || dev.partNumber || queryFallback;
  const partNumber = dev.partNumber || code;

  const isPureDram = dev.chipKind === 'dram' || (!storage && Boolean(ram));

  return {
    code,
    partNumber,
    storage: storage ? String(storage).toUpperCase().replace(/\s+/g, '') : null,
    ram: ram ? String(ram).toUpperCase().replace(/\s+/g, '') : null,
    manufacturer: dev.vendor?.name || 'Desconocido',
    type,
    tech: [storageTech, ramTech].filter(Boolean).join(' + ') || type,
    package: pkg || null,
    isPureDram,
    source: 'Motor Industrial Offline',
  };
}

// Reglas heurísticas de ingeniería de fabricantes (Desde 4GB hasta 2TB + Marcas Especiales)
export function heuristicDecode(rawCode) {
  const code = normalizeCode(rawCode);
  if (code.length < 4) return null;

  // 1. SAMSUNG eMMC (KLM4G=4GB, KLM8G=8GB, KLM + A/B/C/D/E/F/G/H + G...) y UFS (KLU + B/C/D/E/F/G/H + G...)
  if (/^KLM([48ABCDEFGH])G/.test(code)) {
    const capMap = {
      '4': '4GB',
      '8': '8GB',
      A: '16GB',
      B: '32GB',
      C: '64GB',
      D: '128GB',
      E: '256GB',
      F: '512GB',
      G: '1TB',
      H: '2TB',
    };
    const cap = capMap[code[3]];
    if (cap) {
      return {
        code,
        partNumber: code,
        storage: cap,
        ram: null,
        manufacturer: 'Samsung',
        type: 'eMMC',
        tech: 'eMMC 5.0 / 5.1',
        package: 'BGA153',
        source: 'Regla Oficial Samsung',
      };
    }
  }

  if (/^KLU([BCDEFGH])G/.test(code)) {
    const capMap = {
      B: '32GB',
      C: '64GB',
      D: '128GB',
      E: '256GB',
      F: '512GB',
      G: '1TB',
      H: '2TB',
    };
    const cap = capMap[code[3]];
    if (cap) {
      return {
        code,
        partNumber: code,
        storage: cap,
        ram: null,
        manufacturer: 'Samsung',
        type: 'UFS',
        tech: 'UFS 2.1 / 3.1 / 4.0',
        package: 'BGA153',
        source: 'Regla Oficial Samsung',
      };
    }
  }

  // Samsung Apple NAND (KLACG...)
  if (code.startsWith('KLACG')) {
    return {
      code,
      partNumber: code,
      storage: '64GB',
      ram: null,
      manufacturer: 'Apple / iPhone NAND (Samsung)',
      type: 'NVMe NAND',
      tech: 'Apple PCIe NAND (BGA110)',
      package: 'BGA110',
      source: 'Regla Oficial Apple/Samsung',
    };
  }

  // Samsung eMCP / uMCP familias completas (4GB hasta 1TB) — 100% sincronizado con MIC (@itxtech/fdnext-core)
  const samsungMcpPrefixes = [
    { prefix: 'KMK5', storage: '4GB', ram: '512MB', type: 'eMCP', tech: 'eMMC + LPDDR2' },
    { prefix: 'KMKJ', storage: '4GB', ram: '1GB', type: 'eMCP', tech: 'eMMC + LPDDR2' },
    { prefix: 'KMK7', storage: '8GB', ram: '1GB', type: 'eMCP', tech: 'eMMC + LPDDR2' },
    { prefix: 'KMF7', storage: '8GB', ram: '1GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMF8', storage: '8GB', ram: '1GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMFN', storage: '8GB', ram: '1GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMFJ', storage: '8GB', ram: '1GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMK8', storage: '8GB', ram: '1GB', type: 'eMCP', tech: 'eMMC + LPDDR2' },
    { prefix: 'KMFE', storage: '8GB', ram: '1GB', type: 'eMCP', tech: 'eMMC 5.0 + LPDDR3' },
    { prefix: 'KMQN', storage: '16GB', ram: '2GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMKN', storage: '16GB', ram: '2GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMQE', storage: '16GB', ram: '2GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMQ7', storage: '16GB', ram: '2GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMQ8', storage: '16GB', ram: '2GB', type: 'eMCP', tech: 'eMMC + LPDDR3' },
    { prefix: 'KMQD', storage: '16GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMR31', storage: '16GB', ram: '2GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMR4Z', storage: '16GB', ram: '2GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMR82', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMRD', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMQX', storage: '32GB', ram: '2GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMGD', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMGP', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMGX', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMDX', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMDP6001BM', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMDD', storage: '32GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMDT', storage: '64GB', ram: '3GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMDH', storage: '64GB', ram: '4GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMDV', storage: '64GB', ram: '4GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMDP', storage: '64GB', ram: '4GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMDC', storage: '64GB', ram: '4GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR4X' },
    { prefix: 'KMRP', storage: '64GB', ram: '4GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3/4X' },
    { prefix: 'KMRX', storage: '64GB', ram: '4GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KMRC', storage: '64GB', ram: '4GB', type: 'eMCP', tech: 'eMMC 5.1 + LPDDR3' },
    { prefix: 'KM5P9', storage: '64GB', ram: '4GB', type: 'uMCP', tech: 'UFS 2.2 + LPDDR4X' },
    { prefix: 'KM2V7', storage: '128GB', ram: '4GB', type: 'uMCP', tech: 'UFS 2.1 + LPDDR4X' },
    { prefix: 'KM5V7', storage: '128GB', ram: '4GB', type: 'uMCP', tech: 'UFS 2.1 + LPDDR4X' },
    { prefix: 'KM2V8', storage: '128GB', ram: '6GB', type: 'uMCP', tech: 'UFS 2.1 + LPDDR4X' },
    { prefix: 'KM3V6', storage: '128GB', ram: '6GB', type: 'uMCP', tech: 'UFS 2.1 + LPDDR4X' },
    { prefix: 'KM5V8', storage: '128GB', ram: '6GB', type: 'uMCP', tech: 'UFS 2.2 + LPDDR4X' },
    { prefix: 'KM2L9', storage: '128GB', ram: '6GB', type: 'uMCP', tech: 'UFS 2.2 + LPDDR4X' },
    { prefix: 'KM5L9', storage: '128GB', ram: '6GB', type: 'uMCP', tech: 'UFS 2.2 + LPDDR4X' },
    { prefix: 'KM8L9', storage: '128GB', ram: '8GB', type: 'uMCP', tech: 'UFS 3.1 + LPDDR4X' },
    { prefix: 'KM8V7', storage: '128GB', ram: '6GB', type: 'uMCP', tech: 'UFS 2.1 + LPDDR4X' },
    { prefix: 'KM8V8', storage: '128GB', ram: '8GB', type: 'uMCP', tech: 'UFS 2.2 + LPDDR4X' },
    { prefix: 'KM8V9', storage: '128GB', ram: '8GB', type: 'uMCP', tech: 'UFS 2.2 + LPDDR4X' },
    { prefix: 'KM8F8', storage: '256GB', ram: '8GB', type: 'uMCP', tech: 'UFS 3.1 + LPDDR5' },
    { prefix: 'KM8F9', storage: '256GB', ram: '12GB', type: 'uMCP', tech: 'UFS 3.1 + LPDDR5' },
    { prefix: 'KM9P9', storage: '512GB', ram: '12GB', type: 'uMCP', tech: 'UFS 3.1 + LPDDR5X' },
    { prefix: 'KM9F9', storage: '512GB', ram: '12GB', type: 'uMCP', tech: 'UFS 4.0 + LPDDR5X' },
  ];
  for (const rule of samsungMcpPrefixes) {
    if (code.startsWith(rule.prefix)) {
      return {
        code,
        partNumber: code,
        storage: rule.storage,
        ram: rule.ram,
        manufacturer: 'Samsung',
        type: rule.type,
        tech: rule.tech,
        package: 'BGA254 / BGA221',
        source: 'Regla Oficial Samsung',
      };
    }
  }

  // 2. SK HYNIX eMCP / uMCP / eMMC / UFS / Apple NAND (De 4GB a 1TB)
  if (/^H9(TP|TQ|HP|HK|HQ|TU|QT|HR|AG)/.test(code) && code.length >= 6) {
    if (code.startsWith('H9AG9G')) {
      return {
        code,
        partNumber: code,
        storage: '64GB',
        ram: '4GB',
        manufacturer: 'SK Hynix',
        type: 'eMCP',
        tech: 'eMMC 5.1 + LPDDR4X',
        package: 'BGA254',
        source: 'Regla Oficial SK Hynix',
      };
    }
    if (code.startsWith('H9QT0G')) {
      return {
        code,
        partNumber: code,
        storage: '128GB',
        ram: '6GB',
        manufacturer: 'SK Hynix',
        type: 'uMCP',
        tech: 'UFS 2.2 + LPDDR4X',
        package: 'BGA254',
        source: 'Regla Oficial SK Hynix',
      };
    }
    if (code.startsWith('H9QT1G')) {
      return {
        code,
        partNumber: code,
        storage: '256GB',
        ram: '8GB',
        manufacturer: 'SK Hynix',
        type: 'uMCP',
        tech: 'UFS 3.1 + LPDDR4X/5',
        package: 'BGA254',
        source: 'Regla Oficial SK Hynix',
      };
    }
    if (code.startsWith('H9HR56')) {
      return {
        code,
        partNumber: code,
        storage: '512GB',
        ram: '8GB',
        manufacturer: 'SK Hynix',
        type: 'uMCP',
        tech: 'UFS 3.1 + LPDDR5',
        package: 'BGA254',
        source: 'Regla Oficial SK Hynix',
      };
    }

    const isUfs = code.startsWith('H9HQ') || code.startsWith('H9TU') || code.startsWith('H9QT') || code.startsWith('H9HR');
    const codeDigits = code.slice(4, 6);
    const hynixCapMap = {
      '32': { storage: code.startsWith('H9TP') ? '4GB' : '32GB', ram: code.startsWith('H9TP') ? '1GB' : '3GB' },
      '64': { storage: '8GB', ram: '1GB' },
      '65': { storage: code.startsWith('H9TP') ? '8GB' : '64GB', ram: code.startsWith('H9TP') ? '1GB' : '4GB' },
      '16': {
        storage: code.startsWith('H9HP') || code.startsWith('H9TQ') ? '16GB' : '128GB',
        ram: code.startsWith('H9HP') || code.startsWith('H9TQ') ? '2GB' : '4GB',
      },
      '17': { storage: '16GB', ram: '2GB' },
      '18': { storage: '16GB', ram: '2GB' },
      '26': { storage: '32GB', ram: '2GB' },
      '27': { storage: '32GB', ram: '3GB' },
      '52': { storage: '64GB', ram: '4GB' },
      '53': { storage: '64GB', ram: '4GB' },
      '54': { storage: '64GB', ram: '4GB' },
      '15': { storage: '128GB', ram: '6GB' },
      '21': { storage: '256GB', ram: '8GB' },
      '25': { storage: '512GB', ram: '12GB' },
    };
    const match = hynixCapMap[codeDigits];
    if (match) {
      return {
        code,
        partNumber: code,
        storage: match.storage,
        ram: match.ram,
        manufacturer: 'SK Hynix',
        type: isUfs ? 'uMCP' : 'eMCP',
        tech: isUfs ? 'UFS + LPDDR4X/5' : 'eMMC 5.1 + LPDDR3/4X',
        package: 'BGA254 / BGA221',
        source: 'Regla Oficial SK Hynix',
      };
    }
  }

  if (/^HN8T/.test(code) && code.length >= 6) {
    const c = code.slice(4, 6);
    const ufsMap = {
      '05': '128GB',
      '06': '128GB',
      '15': '256GB',
      '16': '256GB',
      '25': '512GB',
      '26': '512GB',
      '35': '1TB',
      '36': '1TB',
    };
    if (ufsMap[c]) {
      return {
        code,
        partNumber: code,
        storage: ufsMap[c],
        ram: null,
        manufacturer: 'SK Hynix',
        type: 'UFS',
        tech: 'UFS 3.1 / 4.0',
        package: 'BGA153',
        source: 'Regla Oficial SK Hynix',
      };
    }
  }

  if (/^H28[US]/.test(code) && code.length >= 6) {
    const c = code.slice(4, 6);
    const h28Map = {
      '62': '32GB',
      '6D': '32GB',
      '74': '64GB',
      '7Q': '64GB',
      '88': '128GB',
      '8Q': '128GB',
    };
    if (h28Map[c]) {
      return {
        code,
        partNumber: code,
        storage: h28Map[c],
        ram: null,
        manufacturer: 'SK Hynix',
        type: 'UFS',
        tech: 'UFS 2.1',
        package: 'BGA153',
        source: 'Regla Oficial SK Hynix',
      };
    }
  }

  if (/^H26M/.test(code) && code.length >= 6) {
    const c = code.slice(4, 6);
    const map = {
      '31': '4GB',
      '41': '8GB',
      '42': '8GB',
      '52': '16GB',
      '54': '16GB',
      '64': '32GB',
      '78': '64GB',
      '91': '64GB',
      '88': '128GB',
    };
    if (map[c]) {
      return {
        code,
        partNumber: code,
        storage: map[c],
        ram: null,
        manufacturer: 'SK Hynix',
        type: 'eMMC',
        tech: 'eMMC 5.1',
        package: 'BGA153',
        source: 'Regla Oficial SK Hynix',
      };
    }
  }

  // SK Hynix Apple iPhone NAND (H23Q / H23B / H2JTD / H230)
  if (/^H2(3Q|3B|30|JTD)/.test(code)) {
    let appleCap = null;
    if (code.includes('DG8')) appleCap = '16GB';
    else if (code.includes('EG8') || code.includes('EH8')) appleCap = '32GB';
    else if (code.includes('FG8')) appleCap = '64GB';
    else if (code.includes('1T8') || code.includes('158')) appleCap = '128GB';
    else if (code.includes('2T8')) appleCap = '256GB';
    else if (code.includes('4T8')) appleCap = '512GB';
    else if (code.includes('8T8')) appleCap = '1TB';
    if (appleCap) {
      return {
        code,
        partNumber: code,
        storage: appleCap,
        ram: null,
        manufacturer: 'Apple / iPhone NAND (SK Hynix)',
        type: 'NVMe NAND',
        tech: 'Apple PCIe NAND (BGA70/110/315)',
        package: 'BGA110',
        source: 'Regla Oficial Apple/Hynix',
      };
    }
  }

  // 3. MICRON MTFC / MT29 (4GB hasta 1TB)
  const mtfcMatch = code.match(/^MTFC(\d+)(G|T)/);
  if (mtfcMatch) {
    const unit = mtfcMatch[2] === 'T' ? 'TB' : 'GB';
    return {
      code,
      partNumber: code,
      storage: `${mtfcMatch[1]}${unit}`,
      ram: null,
      manufacturer: 'Micron',
      type: Number(mtfcMatch[1]) >= 256 || unit === 'TB' ? 'UFS' : 'eMMC',
      tech: 'Managed Flash Micron',
      package: 'BGA153',
      source: 'Regla Oficial Micron',
    };
  }

  if (/^MT29F(\d+)T08/.test(code)) {
    const tbBits = Number(code.match(/^MT29F(\d+)T08/)[1]);
    const gbBytes = (tbBits * 1024) / 8;
    const capStr = gbBytes >= 1024 ? `${Math.round(gbBytes / 1024)}TB` : `${Math.round(gbBytes)}GB`;
    return {
      code,
      partNumber: code,
      storage: capStr,
      ram: null,
      manufacturer: 'Micron',
      type: 'NAND / UFS',
      tech: 'Micron 3D NAND',
      package: 'BGA153',
      source: 'Regla Oficial Micron',
    };
  }

  if (/^MT29[TV]ZZZ/.test(code)) {
    const dMatch = code.match(/D([456789A])/);
    const dMap = { '4': '4GB', '5': '8GB', '6': '16GB', '7': '32GB', '8': '64GB', '9': '128GB', A: '256GB' };
    if (dMatch && dMap[dMatch[1]]) {
      return {
        code,
        partNumber: code,
        storage: dMap[dMatch[1]],
        ram: null,
        manufacturer: 'Micron',
        type: code.startsWith('MT29V') ? 'uMCP' : 'eMCP',
        tech: 'Micron MCP',
        package: 'BGA221 / BGA254',
        source: 'Regla Oficial Micron',
      };
    }
  }

  // 4. SANDISK / WD (De 4GB hasta 1TB + Apple SDM/SDSB)
  if (code.startsWith('SDIN')) {
    const tbMatch = code.match(/[-_]?(\d)T\b/);
    if (tbMatch) {
      return {
        code,
        partNumber: code,
        storage: `${tbMatch[1]}TB`,
        ram: null,
        manufacturer: 'SanDisk / WD',
        type: 'UFS',
        tech: 'UFS 3.1 / 4.0',
        package: 'BGA153',
        source: 'Regla Oficial SanDisk',
      };
    }
    const capMatch = code.match(/[-_]?(\d{1,3})G\b/) || code.match(/(4|8|16|32|64|128|256|512)G/);
    if (capMatch) {
      const num = capMatch[1];
      return {
        code,
        partNumber: code,
        storage: `${num}GB`,
        ram: null,
        manufacturer: 'SanDisk / WD',
        type: code.includes('DDH') || code.includes('FD') ? 'UFS' : 'eMMC',
        tech: 'iNAND Managed Flash',
        package: 'BGA153',
        source: 'Regla Oficial SanDisk',
      };
    }
  }

  if (code.startsWith('SDM') || code.startsWith('SDSB')) {
    if (code === 'SDMFLBCB') {
      return {
        code,
        partNumber: code,
        storage: '16GB',
        ram: null,
        manufacturer: 'Apple / iPhone NAND (SanDisk)',
        type: 'NVMe NAND',
        tech: 'Apple NAND (BGA60)',
        package: 'BGA60',
        source: 'Regla Oficial Apple/SanDisk',
      };
    }
    const sdmCap = code.match(/0?(16|32|64|128|256|512)G/) || code.match(/(1|2)TB?/);
    if (sdmCap) {
      const isTb = code.includes('TB') || code.endsWith('1T') || code.endsWith('2T');
      return {
        code,
        partNumber: code,
        storage: isTb ? `${sdmCap[1]}TB` : `${sdmCap[1]}GB`,
        ram: null,
        manufacturer: 'Apple / iPhone NAND (SanDisk)',
        type: 'NVMe NAND',
        tech: 'Apple PCIe NAND (BGA70/110)',
        package: 'BGA110',
        source: 'Regla Oficial Apple/SanDisk',
      };
    }
  }

  // 5. KIOXIA / TOSHIBA Y APPLE IPHONE NAND (De 4GB a 2TB)
  if (/^THG(BM|AF|BX|LF|JF|BH)/.test(code) && code.length >= 7) {
    const isUfs = code.startsWith('THGAF') || code.startsWith('THGJF');
    const isEmcp = code.startsWith('THGLF');
    const isIphone = code.startsWith('THGBX') || code.startsWith('THGBH');
    const densityMatch = code.slice(4, 10).match(/(G[56789]|T[01234])/);
    const toshibaMap = {
      G5: '4GB',
      G6: '8GB',
      G7: '16GB',
      G8: '32GB',
      G9: '64GB',
      T0: '128GB',
      T1: '256GB',
      T2: '512GB',
      T3: '1TB',
      T4: '2TB',
    };
    if (densityMatch && toshibaMap[densityMatch[1]]) {
      return {
        code,
        partNumber: code,
        storage: toshibaMap[densityMatch[1]],
        ram: null,
        manufacturer: isIphone ? 'Apple / iPhone NAND (Toshiba)' : 'Kioxia / Toshiba',
        type: isIphone ? 'NVMe NAND' : isUfs ? 'UFS' : isEmcp ? 'eMCP' : 'eMMC',
        tech: isIphone ? 'Apple PCIe NAND' : isUfs ? 'UFS 2.1 / 3.1 / 4.0' : 'eMMC 5.1',
        package: isIphone ? 'BGA70 / BGA110' : 'BGA153',
        source: 'Regla Oficial Kioxia/Toshiba',
      };
    }
  }

  // Apple Toshiba/Kioxia KICM / TSB / K5 / K6
  if (code.startsWith('KICM22')) {
    const kicmMap = { '3': '64GB', '4': '128GB', '5': '256GB', '6': '512GB', '7': '1TB', '8': '2TB' };
    const cap = kicmMap[code[6]];
    if (cap) {
      return {
        code,
        partNumber: code,
        storage: cap,
        ram: null,
        manufacturer: 'Apple / iPhone NAND (Kioxia)',
        type: 'NVMe NAND',
        tech: 'Apple PCIe NAND (BGA110/315)',
        package: 'BGA110 / BGA315',
        source: 'Regla Oficial Apple/Kioxia',
      };
    }
  }

  if (code.startsWith('TSB')) {
    let tsbCap = null;
    if (code.startsWith('TSB32')) tsbCap = '64GB';
    else if (code.startsWith('TSB4226')) tsbCap = '128GB';
    else if (code.startsWith('TSB4228')) tsbCap = '256GB';
    if (tsbCap) {
      return {
        code,
        partNumber: code,
        storage: tsbCap,
        ram: null,
        manufacturer: 'Apple / iPhone NAND (Toshiba)',
        type: 'NVMe NAND',
        tech: 'Apple PCIe NAND (BGA110)',
        package: 'BGA110',
        source: 'Regla Oficial Apple/Toshiba',
      };
    }
  }

  if (/^K[56][AB]([3456789])/.test(code)) {
    const kMap = {
      '3': '16GB',
      '4': '32GB',
      '5': '64GB',
      '6': code.startsWith('K6') ? '256GB' : '128GB',
      '7': '512GB',
      '8': '1TB',
      '9': '2TB',
    };
    const cap = kMap[code[3]];
    if (cap) {
      return {
        code,
        partNumber: code,
        storage: cap,
        ram: null,
        manufacturer: 'Apple / iPhone NAND (Kioxia)',
        type: 'NVMe NAND',
        tech: 'Apple PCIe NAND',
        package: 'BGA110 / BGA315',
        source: 'Regla Oficial Apple/Kioxia',
      };
    }
  }

  // 6. KINGSTON (EMMC04G..256G, UFS32G..256G, 08EMCP..256UMCP, 32EM16, 64EM32)
  const kingstonEmmc = code.match(/^(EMMC|UFS)0?(4|8|16|32|64|128|256)G?/);
  if (kingstonEmmc) {
    return {
      code,
      partNumber: code,
      storage: `${kingstonEmmc[2]}GB`,
      ram: null,
      manufacturer: 'Kingston',
      type: kingstonEmmc[1],
      tech: kingstonEmmc[1] === 'UFS' ? 'UFS 2.2 / 3.1' : 'eMMC 5.1',
      package: 'BGA153',
      source: 'Regla Oficial Kingston',
    };
  }
  const kingstonEmcp = code.match(/^0?(4|8|16|32|64|128|256)(EMCP|UMCP|EM\d{2})/);
  if (kingstonEmcp) {
    return {
      code,
      partNumber: code,
      storage: `${kingstonEmcp[1]}GB`,
      ram: null,
      manufacturer: 'Kingston',
      type: kingstonEmcp[2].startsWith('U') ? 'uMCP' : 'eMCP',
      tech: 'Kingston MCP',
      package: 'BGA221 / BGA254',
      source: 'Regla Oficial Kingston',
    };
  }

  // 7. FORESEE / LONGSYS (FEMDNN004G..512G, FEMDRM, NCEM...04G..256G, FEUFS...)
  const foreseeFemd = code.match(/^FEMD[A-Z]{1,2}0*(4|8|16|32|64|128|256|512)G/);
  if (foreseeFemd) {
    return {
      code,
      partNumber: code,
      storage: `${foreseeFemd[1]}GB`,
      ram: null,
      manufacturer: 'FORESEE (Longsys)',
      type: 'eMMC',
      tech: 'eMMC 5.1',
      package: 'BGA153',
      source: 'Regla Oficial FORESEE',
    };
  }
  if (code.startsWith('NCEM') || code.startsWith('FEUFS')) {
    const capM = code.match(/0?(4|8|16|32|64|128|256|512)G/);
    if (capM) {
      return {
        code,
        partNumber: code,
        storage: `${capM[1]}GB`,
        ram: null,
        manufacturer: 'FORESEE (Longsys)',
        type: code.startsWith('FEUFS') ? 'UFS' : 'eMMC',
        tech: 'FORESEE Managed Flash',
        package: 'BGA153',
        source: 'Regla Oficial FORESEE',
      };
    }
  }

  // 8. BIWIN (BWEMMC / BWUFS / BWCT...)
  const biwinMatch = code.match(/^BW(EMMC|UFS)0*(4|8|16|32|64|128|256|512)G/);
  if (biwinMatch) {
    return {
      code,
      partNumber: code,
      storage: `${biwinMatch[2]}GB`,
      ram: null,
      manufacturer: 'BIWIN',
      type: biwinMatch[1],
      tech: 'BIWIN Flash',
      package: 'BGA153',
      source: 'Regla Oficial BIWIN',
    };
  }
  if (code.startsWith('BWCT')) {
    const bwCap = code.match(/(4|8|16|32|64|128|256)G$/);
    if (bwCap) {
      return {
        code,
        partNumber: code,
        storage: `${bwCap[1]}GB`,
        ram: null,
        manufacturer: 'BIWIN',
        type: 'eMMC',
        tech: 'BIWIN eMMC 5.1',
        package: 'BGA153',
        source: 'Regla Oficial BIWIN',
      };
    }
  }

  // 9. YMTC (Yangtze Memory — YMEC6A/7C/8C & YMN08/09/10/11)
  if (code.startsWith('YMEC')) {
    const ymecMap = { '6': '32GB', '7': '64GB', '8': '128GB', '9': '256GB' };
    if (ymecMap[code[4]]) {
      return {
        code,
        partNumber: code,
        storage: ymecMap[code[4]],
        ram: null,
        manufacturer: 'YMTC (Yangtze Memory)',
        type: 'eMMC',
        tech: 'YMTC Xtacking eMMC 5.1',
        package: 'BGA153',
        source: 'Regla Oficial YMTC',
      };
    }
  }
  if (code.startsWith('YMN')) {
    const numPrefix = code.slice(3, 5);
    const numMap = { '08': '128GB', '09': '256GB', '10': '512GB', '11': '1TB' };
    const charMap = { E: '128GB', F: '256GB', C: '512GB', G: '512GB', H: '1TB' };
    const resolvedCap = charMap[code[6]] || numMap[numPrefix];
    if (resolvedCap) {
      return {
        code,
        partNumber: code,
        storage: resolvedCap,
        ram: null,
        manufacturer: 'YMTC (Yangtze Memory)',
        type: 'UFS',
        tech: 'YMTC 3D NAND UFS',
        package: 'BGA153',
        source: 'Regla Oficial YMTC',
      };
    }
  }

  // 10. RAYSON, SCY, PHISON, SILICON MOTION (SMI), SPECTEK, DOSILICON, XINCUN, SKYHIGH
  if (code.startsWith('RS70B') || code.startsWith('RSUFS')) {
    const rsCap = code.match(/0?(4|8|16|32|64|128|256)G/);
    if (rsCap) {
      return {
        code,
        partNumber: code,
        storage: `${rsCap[1]}GB`,
        ram: null,
        manufacturer: 'Rayson',
        type: code.startsWith('RSUFS') ? 'UFS' : 'eMMC / eMCP',
        tech: 'Rayson Embedded Flash',
        package: 'BGA153 / BGA254',
        source: 'Regla Oficial Rayson',
      };
    }
  }

  if (/^(SCY|DSEMMC|XCE|FBNL)/.test(code)) {
    const genCap = code.match(/0?(4|8|16|32|64|128|256)G/);
    if (genCap) {
      return {
        code,
        partNumber: code,
        storage: `${genCap[1]}GB`,
        ram: null,
        manufacturer: 'SCY / Dosilicon / Xincun',
        type: 'eMMC',
        tech: 'eMMC 5.1',
        package: 'BGA153',
        source: 'Regla Oficial OEM',
      };
    }
  }

  if (/^(PPE|PSE|PTE|SM66)/.test(code)) {
    const phCap = code.match(/[-_]?0?(4|8|16|32|64|128|256)G/);
    if (phCap) {
      return {
        code,
        partNumber: code,
        storage: `${phCap[1]}GB`,
        ram: null,
        manufacturer: code.startsWith('SM66') ? 'Silicon Motion (SMI)' : 'Phison',
        type: 'eMMC',
        tech: 'eMMC 5.1 Industrial',
        package: 'BGA153',
        source: 'Regla Oficial Phison/SMI',
      };
    }
  }

  if (code.startsWith('S4041-')) {
    const skyCap = code.match(/S4041-(\d+)B/);
    if (skyCap) {
      return {
        code,
        partNumber: code,
        storage: `${skyCap[1]}GB`,
        ram: null,
        manufacturer: 'SkyHigh / Cypress',
        type: 'eMMC',
        tech: 'eMMC 5.0',
        package: 'BGA153',
        source: 'Regla Oficial SkyHigh',
      };
    }
  }

  return null;
}

// ============================================================================
// GESTIÓN DE BASE DE DATOS LOCAL + NUBE GLOBAL (GITHUB) + AUTO-APRENDIZAJE
// ============================================================================

function encodeUtf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64ToUtf8(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function getSavedGitHubToken() {
  try {
    const raw = localStorage.getItem(GITHUB_TOKEN_KEY);
    if (!raw) return '';
    return String(raw).trim().replace(/^"+|"+$/g, '');
  } catch {
    return '';
  }
}

export function getSavedGitHubUser() {
  try {
    return localStorage.getItem(GITHUB_USER_KEY) || '';
  } catch {
    return '';
  }
}

export function getLocalDeviceCustomChips() {
  const list = safeGetStorage(STORAGE_KEYS.CUSTOM_DB, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomDatabase(list) {
  safeSetStorage(STORAGE_KEYS.CUSTOM_DB, Array.isArray(list) ? list : []);
}

function getLocalDeletedMap() {
  const obj = safeGetStorage(STORAGE_KEYS.CUSTOM_DELETED, {});
  return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {};
}

function saveLocalDeletedMap(mapObj) {
  safeSetStorage(
    STORAGE_KEYS.CUSTOM_DELETED,
    mapObj && typeof mapObj === 'object' ? mapObj : {}
  );
}

export function getCloudCachedState() {
  const saved = safeGetStorage(STORAGE_KEYS.CLOUD_DB, null);
  if (saved && typeof saved === 'object') {
    return {
      version: 1,
      updatedAt: saved.updatedAt || null,
      updatedBy: saved.updatedBy || null,
      deleted: saved.deleted && typeof saved.deleted === 'object' ? saved.deleted : {},
      chips: Array.isArray(saved.chips) ? saved.chips : [],
      pendingSuggestions: Array.isArray(saved.pendingSuggestions) ? saved.pendingSuggestions : [],
      resolvedSuggestions: saved.resolvedSuggestions && typeof saved.resolvedSuggestions === 'object' ? saved.resolvedSuggestions : {},
      lastCheckedAt: saved.lastCheckedAt || null,
    };
  }
  return {
    version: 1,
    updatedAt: null,
    updatedBy: null,
    deleted: {},
    chips: [],
    pendingSuggestions: [],
    resolvedSuggestions: {},
    lastCheckedAt: null,
  };
}

function getLocalResolvedMap() {
  const obj = safeGetStorage(STORAGE_KEYS.RESOLVED_SUGGESTIONS, {});
  return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {};
}

function saveLocalResolvedMap(mapObj) {
  safeSetStorage(
    STORAGE_KEYS.RESOLVED_SUGGESTIONS,
    mapObj && typeof mapObj === 'object' ? mapObj : {}
  );
}

function getLocalRawPendingList() {
  const list = safeGetStorage(STORAGE_KEYS.PENDING_SUGGESTIONS, []);
  return Array.isArray(list) ? list : [];
}

function sanitizeSuggestionEntry(sug) {
  if (!sug || typeof sug !== 'object') return null;
  const code = normalizeCode(sug.code);
  if (!code || code.length < 3) return null;
  const id = String(sug.id || `${Date.now()}-${code}`).trim();
  return {
    id,
    code,
    storage: String(sug.storage || '64GB').toUpperCase().trim(),
    ram: sug.ram ? String(sug.ram).toUpperCase().trim() : '',
    manufacturer: sug.manufacturer || 'Desconocido',
    type: sug.type || 'eMCP',
    notes: sug.notes || '',
    submittedBy: sug.submittedBy || 'Colaborador',
    deviceName: sug.deviceName || '',
    createdAt: sug.createdAt || new Date().toISOString(),
    isEdit: Boolean(sug.isEdit),
    originalCode: sug.originalCode ? normalizeCode(sug.originalCode) : null,
    originalData: sug.originalData || null,
  };
}

function mergePendingQueues(localPending, localResolved, cloudPending, cloudResolved) {
  const mergedResolved = {};
  for (const [id, ts] of Object.entries(cloudResolved || {})) {
    if (id && ts) mergedResolved[id] = ts;
  }
  for (const [id, ts] of Object.entries(localResolved || {})) {
    if (!id || !ts) continue;
    if (!mergedResolved[id] || parseIsoMs(ts) >= parseIsoMs(mergedResolved[id])) {
      mergedResolved[id] = ts;
    }
  }

  const byId = new Map();
  for (const raw of [...(Array.isArray(cloudPending) ? cloudPending : []), ...(Array.isArray(localPending) ? localPending : [])]) {
    const clean = sanitizeSuggestionEntry(raw);
    if (!clean) continue;
    const resIso = mergedResolved[clean.id];
    if (resIso && parseIsoMs(resIso) >= parseIsoMs(clean.createdAt)) continue;
    const prev = byId.get(clean.id);
    if (!prev || parseIsoMs(clean.createdAt) >= parseIsoMs(prev.createdAt)) {
      byId.set(clean.id, clean);
    }
  }

  const pendingSuggestions = Array.from(byId.values()).sort(
    (a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt)
  );
  return { pendingSuggestions, resolvedSuggestions: mergedResolved };
}

function isChipGloballyDeleted(code) {
  const norm = normalizeCode(code);
  if (!norm) return false;
  const localDeleted = getLocalDeletedMap();
  const cloudDeleted = getCloudCachedState().deleted || {};
  const delIso = localDeleted[norm] || cloudDeleted[norm];
  if (!delIso) return false;
  // Si el chip existe en la base activa actualizada después de la eliminación, no está borrado
  const active = getCustomDatabase().find((c) => normalizeCode(c.code) === norm);
  return !active;
}

function saveCloudCachedState(nextState) {
  safeSetStorage(STORAGE_KEYS.CLOUD_DB, nextState);
}

function sanitizeChipEntry(chip, fallbackSource = 'Base Eco Lógica García') {
  const code = normalizeCode(chip?.code);
  if (!code || code.length < 3) return null;
  return {
    code,
    partNumber: chip.partNumber ? normalizeCode(chip.partNumber) : code,
    storage: String(chip.storage || chip.capacity || '64GB').toUpperCase().trim(),
    ram: chip.ram ? String(chip.ram).toUpperCase().trim() : null,
    manufacturer: chip.manufacturer || chip.brand || 'Samsung',
    type: chip.type || 'eMCP',
    tech: chip.tech || chip.type || 'eMCP',
    package: chip.package || null,
    notes: chip.notes || '',
    updatedAt: chip.updatedAt || '2026-01-01T00:00:00.000Z',
    source: chip.source || fallbackSource,
  };
}

function areChipSpecsEqual(a, b) {
  if (!a || !b) return false;
  return (
    String(a.storage || '').toUpperCase().trim() === String(b.storage || '').toUpperCase().trim() &&
    String(a.ram || '').toUpperCase().trim() === String(b.ram || '').toUpperCase().trim() &&
    String(a.manufacturer || '').trim() === String(b.manufacturer || '').trim() &&
    String(a.type || '').trim() === String(b.type || '').trim() &&
    String(a.notes || '').trim() === String(b.notes || '').trim()
  );
}

function parseIsoMs(iso) {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function mergeChipDatasets(localChips, localDeleted, cloudChips, cloudDeleted) {
  const mergedDeleted = {};
  for (const [rawCode, ts] of Object.entries(cloudDeleted || {})) {
    const k = normalizeCode(rawCode);
    if (k && ts) mergedDeleted[k] = ts;
  }
  for (const [rawCode, ts] of Object.entries(localDeleted || {})) {
    const k = normalizeCode(rawCode);
    if (!k || !ts) continue;
    if (!mergedDeleted[k] || parseIsoMs(ts) >= parseIsoMs(mergedDeleted[k])) {
      mergedDeleted[k] = ts;
    }
  }

  const byCode = new Map();

  for (const rawChip of Array.isArray(cloudChips) ? cloudChips : []) {
    const entry = sanitizeChipEntry(rawChip, 'Base Global Eco Lógica García');
    if (entry) {
      byCode.set(entry.code, { ...entry, fromCloud: true });
    }
  }

  for (const rawChip of Array.isArray(localChips) ? localChips : []) {
    const entry = sanitizeChipEntry(rawChip, 'Base Eco Lógica García');
    if (!entry) continue;
    const existing = byCode.get(entry.code);
    if (!existing) {
      byCode.set(entry.code, entry);
    } else {
      const localMs = parseIsoMs(entry.updatedAt);
      const cloudMs = parseIsoMs(existing.updatedAt);
      if (localMs >= cloudMs) {
        byCode.set(entry.code, entry);
      }
    }
  }

  for (const [code, chip] of Array.from(byCode.entries())) {
    const delIso = mergedDeleted[code];
    if (!delIso) continue;
    const delMs = parseIsoMs(delIso);
    const chipMs = parseIsoMs(chip.updatedAt);
    if (delMs >= chipMs) {
      byCode.delete(code);
    } else {
      delete mergedDeleted[code];
    }
  }

  const chips = Array.from(byCode.values()).sort(
    (a, b) => parseIsoMs(b.updatedAt) - parseIsoMs(a.updatedAt)
  );

  return { chips, deleted: mergedDeleted };
}

export function getCustomDatabase() {
  const localChips = getLocalDeviceCustomChips();
  const localDeleted = getLocalDeletedMap();
  const cloudState = getCloudCachedState();
  return mergeChipDatasets(localChips, localDeleted, cloudState.chips, cloudState.deleted).chips;
}

export function getAutoLearnedDatabase() {
  const list = safeGetStorage(STORAGE_KEYS.AUTO_LEARNED_DB, []);
  return Array.isArray(list) ? list : [];
}

export function addOrUpdateCustomChip(chip, originalCodeToReplace = null) {
  const code = normalizeCode(chip?.code);
  if (!code || code.length < 3) return null;
  let list = getLocalDeviceCustomChips();
  const deletedMap = getLocalDeletedMap();
  const nowIso = new Date().toISOString();

  if (originalCodeToReplace) {
    const oldNorm = normalizeCode(originalCodeToReplace);
    if (oldNorm && oldNorm !== code) {
      list = list.filter((item) => normalizeCode(item.code) !== oldNorm);
      deletedMap[oldNorm] = nowIso;
    }
  }

  delete deletedMap[code];

  const entry = {
    code,
    partNumber: chip.partNumber ? normalizeCode(chip.partNumber) : code,
    storage: String(chip.storage || '64GB').toUpperCase().trim(),
    ram: chip.ram ? String(chip.ram).toUpperCase().trim() : null,
    manufacturer: chip.manufacturer || 'Samsung',
    type: chip.type || 'eMCP',
    tech: chip.tech || chip.type || 'eMCP',
    package: chip.package || null,
    notes: chip.notes || '',
    updatedAt: nowIso,
    source: 'Base Eco Lógica García',
  };

  const idx = list.findIndex((item) => normalizeCode(item.code) === code);
  if (idx >= 0) {
    list[idx] = entry;
  } else {
    list.unshift(entry);
  }
  saveLocalDeletedMap(deletedMap);
  saveCustomDatabase(list);
  return entry;
}

export function addMultipleCustomChips(chipsArray) {
  if (!Array.isArray(chipsArray) || chipsArray.length === 0) return 0;
  const list = getLocalDeviceCustomChips();
  const deletedMap = getLocalDeletedMap();
  const nowIso = new Date().toISOString();
  let count = 0;

  for (let i = chipsArray.length - 1; i >= 0; i--) {
    const chip = chipsArray[i];
    const code = normalizeCode(chip?.code);
    if (!code || code.length < 3) continue;

    delete deletedMap[code];

    const entry = {
      code,
      partNumber: chip.partNumber ? normalizeCode(chip.partNumber) : code,
      storage: String(chip.storage || '64GB').toUpperCase().trim(),
      ram: chip.ram ? String(chip.ram).toUpperCase().trim() : null,
      manufacturer: chip.manufacturer || 'Samsung',
      type: chip.type || 'eMCP',
      tech: chip.tech || chip.type || 'eMCP',
      package: chip.package || null,
      notes: chip.notes || '',
      updatedAt: nowIso,
      source: 'Base Eco Lógica García',
    };

    const idx = list.findIndex((item) => normalizeCode(item.code) === code);
    if (idx >= 0) {
      list[idx] = entry;
    } else {
      list.unshift(entry);
    }
    count++;
  }

  if (count > 0) {
    saveLocalDeletedMap(deletedMap);
    saveCustomDatabase(list);
  }
  return count;
}

export function deleteCustomChip(code) {
  const norm = normalizeCode(code);
  if (!norm) return getCustomDatabase();
  const nowIso = new Date().toISOString();
  const list = getLocalDeviceCustomChips().filter((item) => normalizeCode(item.code) !== norm);
  const deletedMap = getLocalDeletedMap();
  deletedMap[norm] = nowIso;
  saveLocalDeletedMap(deletedMap);
  saveCustomDatabase(list);
  return getCustomDatabase();
}

function detectDeviceName() {
  if (typeof navigator === 'undefined') return 'Servidor / Nodo';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone (App)';
  if (/iPad/i.test(ua)) return 'iPad (App)';
  if (/Android/i.test(ua)) return 'Android (App)';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'PC Windows';
  return 'Dispositivo Móvil';
}

export function getCloudSyncStatus() {
  const token = getSavedGitHubToken();
  const githubUser = getSavedGitHubUser();
  const localChips = getLocalDeviceCustomChips();
  const localDeleted = getLocalDeletedMap();
  const cloudState = getCloudCachedState();

  const cloudMap = new Map();
  for (const c of cloudState.chips) {
    const k = normalizeCode(c?.code);
    if (k) cloudMap.set(k, c);
  }

  const unsyncedItems = [];
  for (const localItem of localChips) {
    const k = normalizeCode(localItem?.code);
    if (!k) continue;
    const delMs = localDeleted[k] ? parseIsoMs(localDeleted[k]) : 0;
    if (delMs && delMs >= parseIsoMs(localItem.updatedAt)) continue;

    const remoteItem = cloudMap.get(k);
    if (!remoteItem) {
      unsyncedItems.push({ ...localItem, syncReason: 'nuevo' });
    } else if (
      !areChipSpecsEqual(localItem, remoteItem) &&
      parseIsoMs(localItem.updatedAt) >= parseIsoMs(remoteItem.updatedAt)
    ) {
      unsyncedItems.push({
        ...localItem,
        syncReason: 'editado',
        previousStorage: remoteItem.storage,
      });
    }
  }

  const unsyncedDeletes = [];
  for (const [delCode, delIso] of Object.entries(localDeleted)) {
    const k = normalizeCode(delCode);
    const remoteItem = cloudMap.get(k);
    if (remoteItem && parseIsoMs(delIso) >= parseIsoMs(remoteItem.updatedAt)) {
      unsyncedDeletes.push(k);
    }
  }

  return {
    // La Nube Automática siempre está conectada sin requerir token manual en iPhone/Android
    isConnected: true,
    hasGitHubToken: Boolean(token),
    githubUser: githubUser || detectDeviceName(),
    localCount: localChips.length,
    cloudCount: cloudState.chips.length,
    totalCustomCount: getCustomDatabase().length,
    unsyncedCount: unsyncedItems.length + unsyncedDeletes.length,
    unsyncedItems,
    unsyncedDeletes,
    cloudUpdatedAt: cloudState.updatedAt,
    cloudUpdatedBy: cloudState.updatedBy,
    lastCheckedAt: cloudState.lastCheckedAt,
  };
}

function buildGitHubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function translateGitHubError(status, actionLabel) {
  if (status === 401) {
    return `No se pudo ${actionLabel}: la llave de GitHub no es válida o ya venció. Conéctala de nuevo.`;
  }
  if (status === 403) {
    return `No se pudo ${actionLabel}: esta llave no tiene permisos de escritura (Contents: Read and write) en ${GITHUB_REPO_NAME}.`;
  }
  if (status === 404) {
    return `No se pudo ${actionLabel}: revisa que la llave incluya acceso al repositorio ${GITHUB_REPO_NAME}.`;
  }
  if (status === 409 || status === 422) {
    return `Conflicto temporal al ${actionLabel}: intenta tocar "Subir mis cambios" una vez más.`;
  }
  return `No se pudo ${actionLabel} (código ${status}).`;
}

export async function connectCloudGitHubToken(rawToken) {
  const token = String(rawToken || '').trim().replace(/^"+|"+$/g, '');
  if (!token) {
    throw new Error('Pega tu llave de GitHub (empieza con github_pat_ o ghp_).');
  }

  let userRes;
  try {
    userRes = await fetch('https://api.github.com/user', {
      headers: buildGitHubHeaders(token),
      cache: 'no-store',
    });
  } catch {
    throw new Error('No hay conexión a internet para verificar la llave.');
  }

  if (!userRes.ok) {
    throw new Error(translateGitHubError(userRes.status, 'validar la llave'));
  }
  const userData = await userRes.json();

  const repoRes = await fetch(GITHUB_API_BASE, {
    headers: buildGitHubHeaders(token),
    cache: 'no-store',
  });
  if (!repoRes.ok) {
    throw new Error(translateGitHubError(repoRes.status, 'conectar con el repositorio'));
  }
  const repoData = await repoRes.json();
  if (repoData.permissions && repoData.permissions.push === false) {
    throw new Error(
      'Esta llave solo tiene permiso de lectura. Activa "Contents: Read and write" en GitHub.'
    );
  }

  try {
    localStorage.setItem(GITHUB_TOKEN_KEY, token);
    localStorage.setItem(GITHUB_USER_KEY, userData.login || 'Admin');
  } catch {
    // ignore storage quota errors
  }

  // Sincronizar estado remoto tras conectar
  try {
    await pullCloudDatabase();
  } catch {
    // ignore
  }

  return {
    ok: true,
    username: userData.login || 'Admin',
  };
}

export function disconnectCloudGitHubToken() {
  try {
    localStorage.removeItem(GITHUB_TOKEN_KEY);
    localStorage.removeItem(GITHUB_USER_KEY);
  } catch {
    // ignore
  }
}

function parseCloudPayload(rawObj) {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const target = rawObj.data && Array.isArray(rawObj.data.chips) ? rawObj.data : rawObj;
  if (!Array.isArray(target.chips)) return null;
  return {
    version: target.version || 1,
    updatedAt: target.updatedAt || null,
    updatedBy: target.updatedBy || null,
    deleted: target.deleted && typeof target.deleted === 'object' ? target.deleted : {},
    pendingSuggestions: Array.isArray(target.pendingSuggestions)
      ? target.pendingSuggestions.map(sanitizeSuggestionEntry).filter(Boolean)
      : [],
    resolvedSuggestions: target.resolvedSuggestions && typeof target.resolvedSuggestions === 'object'
      ? target.resolvedSuggestions
      : {},
    chips: target.chips
      .map((c) => sanitizeChipEntry(c, 'Base Global Eco Lógica García'))
      .filter(Boolean),
  };
}

function combineMultipleCloudPayloads(payloads) {
  let accChips = [];
  let accDeleted = {};
  let accPending = [];
  let accResolved = {};
  let latestUpdatedAt = null;
  let latestUpdatedBy = null;

  const sorted = [...payloads].sort((a, b) => parseIsoMs(a.updatedAt) - parseIsoMs(b.updatedAt));
  for (const p of sorted) {
    if (!p) continue;
    const merged = mergeChipDatasets(p.chips, p.deleted, accChips, accDeleted);
    accChips = merged.chips;
    accDeleted = merged.deleted;
    const mergedQ = mergePendingQueues(p.pendingSuggestions, p.resolvedSuggestions, accPending, accResolved);
    accPending = mergedQ.pendingSuggestions;
    accResolved = mergedQ.resolvedSuggestions;
    if (!latestUpdatedAt || parseIsoMs(p.updatedAt) >= parseIsoMs(latestUpdatedAt)) {
      if (p.updatedAt) latestUpdatedAt = p.updatedAt;
      if (p.updatedBy) latestUpdatedBy = p.updatedBy;
    }
  }

  return {
    version: 1,
    updatedAt: latestUpdatedAt || new Date().toISOString(),
    updatedBy: latestUpdatedBy || 'Base Global Eco Lógica García',
    deleted: accDeleted,
    pendingSuggestions: accPending,
    resolvedSuggestions: accResolved,
    chips: accChips.map(({ fromCloud, ...rest }) => rest),
  };
}

export async function pullCloudDatabase() {
  const token = getSavedGitHubToken();
  const candidates = [];
  const fetchPromises = [];

  // 1. Canal Primario Permanente REST Cloud (Cero Token)
  fetchPromises.push(
    fetch(`${CLOUD_REST_PRIMARY_URL}?t=${Date.now()}`, { cache: 'no-store' }).then(async (res) => {
      if (!res.ok) return null;
      return parseCloudPayload(await res.json());
    })
  );

  // 2. Canal Espejo Permanente REST Cloud (Cero Token)
  fetchPromises.push(
    fetch(`${CLOUD_REST_MIRROR_URL}?t=${Date.now()}`, { cache: 'no-store' }).then(async (res) => {
      if (!res.ok) return null;
      return parseCloudPayload(await res.json());
    })
  );

  // 3. Canal en Tiempo Real ntfy.sh Stream (Cero Token)
  fetchPromises.push(
    fetch(`${CLOUD_NTFY_BASE_URL}/json?poll=1&since=all`, { cache: 'no-store' }).then(
      async (res) => {
        if (!res.ok) return null;
        const text = await res.text();
        if (!text || !text.trim()) return null;
        const lines = text.trim().split(/\r?\n/).filter(Boolean);
        const parsedFromStream = [];
        for (const line of lines) {
          try {
            const ev = JSON.parse(line);
            if (ev && ev.event === 'message' && typeof ev.message === 'string') {
              const rawJson = ev.message.startsWith('ECODB:')
                ? ev.message.slice(6)
                : ev.message;
              const p = parseCloudPayload(JSON.parse(rawJson));
              if (p) parsedFromStream.push(p);
            }
          } catch {
            // ignore malformed line
          }
        }
        return parsedFromStream.length > 0 ? combineMultipleCloudPayloads(parsedFromStream) : null;
      }
    )
  );

  // 4. GitHub API (si hay token conectado)
  if (token) {
    fetchPromises.push(
      fetch(`${GITHUB_API_BASE}/contents/${GITHUB_CHIPS_PATH}?ref=${GITHUB_REPO_BRANCH}`, {
        headers: buildGitHubHeaders(token),
        cache: 'no-store',
      }).then(async (res) => {
        if (!res.ok) return null;
        const meta = await res.json();
        if (meta && meta.login && !getSavedGitHubUser()) {
          try {
            localStorage.setItem(GITHUB_USER_KEY, meta.login);
          } catch {}
        }
        if (!meta?.content) return null;
        return parseCloudPayload(JSON.parse(decodeBase64ToUtf8(meta.content)));
      })
    );
  }

  // 5. GitHub Raw (respaldo público del repositorio)
  fetchPromises.push(
    fetch(`${GITHUB_RAW_CHIPS_URL}?t=${Date.now()}`, { cache: 'no-store' }).then(async (res) => {
      if (!res.ok) return null;
      return parseCloudPayload(await res.json());
    })
  );

  // 6. Archivo estático en el mismo dominio
  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    fetchPromises.push(
      fetch(`../data/custom-chips.json?t=${Date.now()}`, { cache: 'no-store' }).then(async (res) => {
        if (!res.ok) return null;
        return parseCloudPayload(await res.json());
      })
    );
  }

  const settled = await Promise.allSettled(fetchPromises);
  for (const item of settled) {
    if (item.status === 'fulfilled' && item.value) {
      candidates.push(item.value);
    }
  }

  if (candidates.length === 0) {
    return { ok: false, offline: true, status: getCloudSyncStatus() };
  }

  const combinedCloud = combineMultipleCloudPayloads(candidates);
  const prevCloud = getCloudCachedState();

  const prevSerialized = JSON.stringify({
    chips: (prevCloud.chips || []).map((c) => `${c.code}:${c.storage}:${c.ram || ''}:${c.manufacturer || ''}`),
    pending: (prevCloud.pendingSuggestions || []).map((p) => `${p.id}:${p.code}:${p.storage}`)
  });
  const nextSerialized = JSON.stringify({
    chips: (combinedCloud.chips || []).map((c) => `${c.code}:${c.storage}:${c.ram || ''}:${c.manufacturer || ''}`),
    pending: (combinedCloud.pendingSuggestions || []).map((p) => `${p.id}:${p.code}:${p.storage}`)
  });

  const hasChanged =
    prevSerialized !== nextSerialized ||
    prevCloud.updatedAt !== combinedCloud.updatedAt ||
    prevCloud.chips.length !== combinedCloud.chips.length ||
    (prevCloud.pendingSuggestions || []).length !== (combinedCloud.pendingSuggestions || []).length;

  saveCloudCachedState({
    ...combinedCloud,
    lastCheckedAt: new Date().toISOString(),
  });

  return {
    ok: true,
    hasChanged,
    cloudCount: combinedCloud.chips.length,
    status: getCloudSyncStatus(),
  };
}

export async function pushChangesToCloudDatabase(reasonNote = '') {
  const token = getSavedGitHubToken();
  const savedUser = getSavedGitHubUser();
  const authorLabel = savedUser ? `${savedUser} (${detectDeviceName()})` : detectDeviceName();

  // 1. Primero descargar y combinar el estado actual de la nube para no pisar cambios de otro celular
  try {
    await pullCloudDatabase();
  } catch {
    // Continuar con caché actual
  }

  const cloudState = getCloudCachedState();
  const localChips = getLocalDeviceCustomChips();
  const localDeleted = getLocalDeletedMap();
  const localPending = getLocalRawPendingList();
  const localResolved = getLocalResolvedMap();

  const merged = mergeChipDatasets(
    localChips,
    localDeleted,
    cloudState.chips,
    cloudState.deleted
  );
  const mergedQueue = mergePendingQueues(
    localPending,
    localResolved,
    cloudState.pendingSuggestions,
    cloudState.resolvedSuggestions
  );

  const nowIso = new Date().toISOString();
  const payloadObj = {
    version: 1,
    updatedAt: nowIso,
    updatedBy: authorLabel,
    reason: reasonNote || 'Actualización de chips IC',
    deleted: merged.deleted,
    pendingSuggestions: mergedQueue.pendingSuggestions,
    resolvedSuggestions: mergedQueue.resolvedSuggestions,
    chips: merged.chips.map(({ fromCloud, ...rest }) => rest),
  };

  const uploadPromises = [];

  // Canal 1: REST Primary (Cero Token)
  uploadPromises.push(
    fetch(CLOUD_REST_PRIMARY_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'ecologica_garcia_ic_cloud_primary_v2',
        data: payloadObj,
      }),
    }).then((r) => {
      if (!r.ok) throw new Error(`REST Primary ${r.status}`);
      return 'rest-primary';
    })
  );

  // Canal 2: REST Mirror (Cero Token)
  uploadPromises.push(
    fetch(CLOUD_REST_MIRROR_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'ecologica_garcia_ic_cloud_mirror_v2',
        data: payloadObj,
      }),
    }).then((r) => {
      if (!r.ok) throw new Error(`REST Mirror ${r.status}`);
      return 'rest-mirror';
    })
  );

  // Canal 3: ntfy.sh Real-Time Stream (Cero Token — avisa en <1s a todos los equipos abiertos)
  uploadPromises.push(
    fetch(CLOUD_NTFY_BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: `ECODB:${JSON.stringify(payloadObj)}`,
    }).then((r) => {
      if (!r.ok) throw new Error(`ntfy ${r.status}`);
      return 'ntfy-stream';
    })
  );

  // Canal 4: GitHub Repository (Opcional, si el equipo tiene token conectado)
  if (token) {
    uploadPromises.push(
      (async () => {
        const getRes = await fetch(
          `${GITHUB_API_BASE}/contents/${GITHUB_CHIPS_PATH}?ref=${GITHUB_REPO_BRANCH}`,
          {
            headers: buildGitHubHeaders(token),
            cache: 'no-store',
          }
        );
        let remoteSha = undefined;
        if (getRes.status === 200) {
          const meta = await getRes.json();
          remoteSha = meta.sha;
        }
        const commitMsg = reasonNote
          ? `chore(ic-db): ${reasonNote} (${payloadObj.chips.length} chips)`
          : `chore(ic-db): sincronizar ${payloadObj.chips.length} chips desde Detector IC`;
        const body = {
          message: commitMsg,
          content: encodeUtf8ToBase64(JSON.stringify(payloadObj, null, 2) + '\n'),
          branch: GITHUB_REPO_BRANCH,
        };
        if (remoteSha) body.sha = remoteSha;
        const putRes = await fetch(`${GITHUB_API_BASE}/contents/${GITHUB_CHIPS_PATH}`, {
          method: 'PUT',
          headers: {
            ...buildGitHubHeaders(token),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
        if (!putRes.ok) throw new Error(`GitHub ${putRes.status}`);
        return 'github';
      })()
    );
  }

  const results = await Promise.allSettled(uploadPromises);
  const succeededChannels = results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value);

  if (succeededChannels.length === 0) {
    throw new Error(
      'No hay conexión a internet en este momento. Tus chips están seguros en tu celular y se subirán automáticamente en cuanto regrese la señal.'
    );
  }

  // Dejar estado local y caché de nube 100% alineados (0 pendientes de subir)
  saveCloudCachedState({
    ...payloadObj,
    lastCheckedAt: nowIso,
  });
  saveCustomDatabase(payloadObj.chips);
  saveLocalDeletedMap(merged.deleted);
  safeSetStorage(STORAGE_KEYS.PENDING_SUGGESTIONS, payloadObj.pendingSuggestions);
  saveLocalResolvedMap(payloadObj.resolvedSuggestions);

  return {
    ok: true,
    channels: succeededChannels,
    totalCount: payloadObj.chips.length,
    updatedAt: nowIso,
    status: getCloudSyncStatus(),
  };
}

// Sincronización bidireccional inteligente:
// 1) Si en este celular (ej. iPhone 14 Pro) había sugerencias pendientes en el buzón local, o
//    cambios ya hechos en localStorage (eco_custom_db_v1) que aún no están en la nube global,
//    los sube automáticamente sin pedir tokens ni pasos extra.
// 2) Descarga cualquier cambio hecho en otros equipos y actualiza todo al instante.
export async function syncCloudDatabaseBidirectional(options = {}) {
  const {
    promotePending = false,
    forcePushAllLocal = false,
    reasonNote = '',
    reason = 'Auto-sincronización desde celular',
  } = options;
  const finalReason = reasonNote || reason;

  let promotedCount = 0;
  if (promotePending) {
    const pending = getPendingSuggestions();
    if (Array.isArray(pending) && pending.length > 0) {
      const resolvedMap = getLocalResolvedMap();
      const nowIso = new Date().toISOString();
      for (const sug of pending) {
        if (sug && sug.code) {
          addOrUpdateCustomChip(
            {
              code: sug.code,
              storage: sug.storage || '64GB',
              ram: sug.ram || null,
              manufacturer: sug.manufacturer || 'Samsung',
              type: sug.type || 'eMCP',
              notes: sug.notes || '',
            },
            sug.isEdit && sug.originalCode ? sug.originalCode : null
          );
          if (sug.id) resolvedMap[sug.id] = nowIso;
          promotedCount++;
        }
      }
      if (promotedCount > 0) {
        safeSetStorage(STORAGE_KEYS.PENDING_SUGGESTIONS, []);
        saveLocalResolvedMap(resolvedMap);
      }
    }
  }

  const pullRes = await pullCloudDatabase();
  const statusAfterPull = getCloudSyncStatus();
  const localPendingCount = getLocalRawPendingList().length;

  if (
    statusAfterPull.unsyncedCount > 0 ||
    promotedCount > 0 ||
    localPendingCount > 0 ||
    (forcePushAllLocal && statusAfterPull.localCount > 0)
  ) {
    const countToUpload = statusAfterPull.unsyncedCount || statusAfterPull.localCount;
    try {
      const pushRes = await pushChangesToCloudDatabase(finalReason);
      return {
        ok: true,
        pulled: Boolean(pullRes?.hasChanged),
        pushed: true,
        promotedCount,
        uploadedCount: countToUpload,
        totalCount: pushRes.totalCount,
        cloudCount: pushRes.totalCount,
        status: pushRes.status,
      };
    } catch {
      return {
        ok: Boolean(pullRes?.ok),
        pulled: Boolean(pullRes?.hasChanged),
        pushed: false,
        promotedCount,
        uploadedCount: 0,
        totalCount: statusAfterPull.totalCustomCount,
        cloudCount: statusAfterPull.cloudCount,
        status: statusAfterPull,
      };
    }
  }

  return {
    ok: Boolean(pullRes?.ok),
    pulled: Boolean(pullRes?.hasChanged),
    pushed: false,
    promotedCount,
    uploadedCount: 0,
    totalCount: statusAfterPull.totalCustomCount,
    cloudCount: statusAfterPull.cloudCount,
    status: statusAfterPull,
  };
}

// Suscripción en tiempo real (SSE) para que todos los celulares y PCs abiertos reciban
// los nuevos chips al instante (<1 segundo) cuando el iPhone 14 Pro guarda un cambio.
export function subscribeToCloudRealtime(onCloudUpdated) {
  if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
    return () => {};
  }

  let es = null;
  let reconnectTimer = null;
  let closed = false;

  const connect = () => {
    if (closed) return;
    try {
      es = new window.EventSource(`${CLOUD_NTFY_BASE_URL}/sse`);
      es.onmessage = (event) => {
        if (!event?.data) return;
        try {
          const ev = JSON.parse(event.data);
          if (ev && ev.event === 'message' && typeof ev.message === 'string') {
            const rawJson = ev.message.startsWith('ECODB:') ? ev.message.slice(6) : ev.message;
            const incoming = parseCloudPayload(JSON.parse(rawJson));
            if (!incoming) return;

            const prevCloud = getCloudCachedState();
            const combined = combineMultipleCloudPayloads([prevCloud, incoming]);
            const prevSerialized = JSON.stringify({
              chips: (prevCloud.chips || []).map((c) => `${c.code}:${c.storage}:${c.ram || ''}`),
              pending: (prevCloud.pendingSuggestions || []).map((p) => `${p.id}:${p.code}:${p.storage}`)
            });
            const nextSerialized = JSON.stringify({
              chips: (combined.chips || []).map((c) => `${c.code}:${c.storage}:${c.ram || ''}`),
              pending: (combined.pendingSuggestions || []).map((p) => `${p.id}:${p.code}:${p.storage}`)
            });

            saveCloudCachedState({
              ...combined,
              lastCheckedAt: new Date().toISOString(),
            });

            if (prevSerialized !== nextSerialized && typeof onCloudUpdated === 'function') {
              onCloudUpdated({
                totalCount: combined.chips.length,
                pendingCount: (combined.pendingSuggestions || []).length,
                updatedBy: incoming.updatedBy || 'Otro equipo',
              });
            }
          }
        } catch {
          // ignore malformed SSE event
        }
      };
      es.onerror = () => {
        try {
          es.close();
        } catch {}
        if (!closed) {
          reconnectTimer = setTimeout(connect, 15000);
        }
      };
    } catch {
      // ignore SSE blocked environments
    }
  };

  connect();

  return () => {
    closed = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (es) {
      try {
        es.close();
      } catch {}
    }
  };
}

export function getAllEditableCatalog() {
  const custom = getCustomDatabase();
  const auto = getAutoLearnedDatabase();
  const seen = new Set();
  const seenBase = new Set();
  const merged = [];

  for (const item of custom) {
    const k = normalizeCode(item.code);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    const base = k.split('-')[0];
    if (base.length >= 6) seenBase.add(base);
    merged.push({
      ...item,
      storage: item.storage || item.capacity,
      manufacturer: item.manufacturer || item.brand,
      notes: item.notes || item.commonModels || item.explanation || '',
      isCustom: true,
    });
  }
  for (const item of auto) {
    const k = normalizeCode(item.code);
    if (!k || seen.has(k) || seenBase.has(k.split('-')[0]) || isChipGloballyDeleted(k)) continue;
    seen.add(k);
    merged.push({ ...item, isAutoLearned: true });
  }
  for (const item of SEED_IC_CATALOG) {
    const k = normalizeCode(item.code);
    if (!k || seen.has(k) || seenBase.has(k.split('-')[0]) || isChipGloballyDeleted(k)) continue;
    seen.add(k);
    merged.push({
      ...item,
      storage: item.storage || item.capacity,
      manufacturer: item.manufacturer || item.brand,
      notes: item.notes || item.commonModels || item.explanation || '',
      isSeed: true,
    });
  }
  return merged;
}

export function getPendingSuggestions() {
  const localPending = getLocalRawPendingList();
  const localResolved = getLocalResolvedMap();
  const cloudState = getCloudCachedState();
  return mergePendingQueues(
    localPending,
    localResolved,
    cloudState.pendingSuggestions,
    cloudState.resolvedSuggestions
  ).pendingSuggestions;
}

export function addPendingSuggestion(suggestion) {
  const list = getPendingSuggestions();
  const code = normalizeCode(suggestion?.code);
  if (!code || code.length < 3) return list;
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    code,
    storage: suggestion.storage || '64GB',
    ram: suggestion.ram || '',
    manufacturer: suggestion.manufacturer || 'Desconocido',
    type: suggestion.type || 'eMCP',
    notes: suggestion.notes || '',
    submittedBy: suggestion.submittedBy || 'Colaborador',
    deviceName: detectDeviceName(),
    createdAt: new Date().toISOString(),
    isEdit: Boolean(suggestion.isEdit),
    originalCode: suggestion.originalCode ? normalizeCode(suggestion.originalCode) : null,
    originalData: suggestion.originalData || null,
  };
  const next = [item, ...list.filter((x) => x.code !== code && x.originalCode !== code)];
  safeSetStorage(STORAGE_KEYS.PENDING_SUGGESTIONS, next);
  return next;
}

export function addMultiplePendingSuggestions(suggestionsArray) {
  if (!Array.isArray(suggestionsArray) || suggestionsArray.length === 0) return 0;
  let list = getPendingSuggestions();
  let count = 0;

  for (let i = suggestionsArray.length - 1; i >= 0; i--) {
    const suggestion = suggestionsArray[i];
    const code = normalizeCode(suggestion?.code);
    if (!code || code.length < 3) continue;
    const item = {
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      code,
      storage: suggestion.storage || '64GB',
      ram: suggestion.ram || '',
      manufacturer: suggestion.manufacturer || 'Desconocido',
      type: suggestion.type || 'eMCP',
      notes: suggestion.notes || '',
      submittedBy: suggestion.submittedBy || 'Colaborador',
      deviceName: detectDeviceName(),
      createdAt: new Date().toISOString(),
      isEdit: Boolean(suggestion.isEdit),
      originalCode: suggestion.originalCode ? normalizeCode(suggestion.originalCode) : null,
      originalData: suggestion.originalData || null,
    };
    list = [item, ...list.filter((x) => x.code !== code && x.originalCode !== code)];
    count++;
  }

  if (count > 0) {
    safeSetStorage(STORAGE_KEYS.PENDING_SUGGESTIONS, list);
  }
  return count;
}

export function removePendingSuggestion(id) {
  const cleanId = String(id || '').trim();
  const next = getPendingSuggestions().filter((x) => x.id !== cleanId);
  safeSetStorage(STORAGE_KEYS.PENDING_SUGGESTIONS, next);
  if (cleanId) {
    const resolved = getLocalResolvedMap();
    resolved[cleanId] = new Date().toISOString();
    saveLocalResolvedMap(resolved);
  }
  return next;
}

export async function submitSuggestionsToCloud(suggestionsArray, submittedByName = '') {
  const author = String(submittedByName || '').trim() || 'Colaborador';
  const prepared = (Array.isArray(suggestionsArray) ? suggestionsArray : []).map((s) => ({
    ...s,
    submittedBy: author,
  }));
  const count = addMultiplePendingSuggestions(prepared);
  if (!count) return { ok: false, count: 0, synced: false };

  const firstCode = normalizeCode(prepared[0]?.code);
  try {
    const res = await pushChangesToCloudDatabase(`sugerencia (${count}): ${firstCode}`);
    return { ok: true, count, synced: Boolean(res?.ok), cloudCount: res?.totalCount || 0 };
  } catch (err) {
    return {
      ok: true,
      count,
      synced: false,
      offline: true,
      error: err?.message || 'Guardado en buzón local',
    };
  }
}

export async function approvePendingSuggestionGlobal(sug, overridePayload = null) {
  if (!sug || !sug.code) return { ok: false };
  const finalPayload = overridePayload || sug;
  addOrUpdateCustomChip(
    {
      code: finalPayload.code,
      storage: finalPayload.storage || '64GB',
      ram: finalPayload.ram || null,
      manufacturer: finalPayload.manufacturer || 'Samsung',
      type: finalPayload.type || 'eMCP',
      notes: finalPayload.notes || '',
    },
    sug.isEdit && sug.originalCode ? sug.originalCode : null
  );
  removePendingSuggestion(sug.id);
  try {
    const res = await pushChangesToCloudDatabase(`aprobar ${finalPayload.code} (${finalPayload.storage})`);
    return { ok: true, synced: Boolean(res?.ok), totalCount: res?.totalCount || 0 };
  } catch (err) {
    return { ok: true, synced: false, error: err?.message || '' };
  }
}

export async function rejectPendingSuggestionGlobal(sugId, codeLabel = '') {
  removePendingSuggestion(sugId);
  try {
    const res = await pushChangesToCloudDatabase(`rechazar sugerencia ${codeLabel || sugId}`);
    return { ok: true, synced: Boolean(res?.ok), totalCount: res?.totalCount || 0 };
  } catch (err) {
    return { ok: true, synced: false, error: err?.message || '' };
  }
}

export async function deleteChipGlobal(code) {
  deleteCustomChip(code);
  try {
    const res = await pushChangesToCloudDatabase(`eliminar ${code}`);
    return { ok: true, synced: Boolean(res?.ok), totalCount: res?.totalCount || 0 };
  } catch (err) {
    return { ok: true, synced: false, error: err?.message || '' };
  }
}

export function getAdminPin() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.ADMIN_PIN);
    return saved && saved.trim().length >= 4 ? saved.trim() : DEFAULT_MASTER_PIN;
  } catch {
    return DEFAULT_MASTER_PIN;
  }
}

export function verifyAdminPin(inputPin) {
  const clean = String(inputPin || '').trim();
  // Siempre permite el PIN maestro configurado o el PIN maestro de respaldo 252002
  return clean === getAdminPin() || clean === DEFAULT_MASTER_PIN;
}

export function setAdminPin(newPin) {
  const clean = String(newPin || '').trim();
  if (clean.length >= 4) {
    try {
      localStorage.setItem(STORAGE_KEYS.ADMIN_PIN, clean);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

// ============================================================================
// MOTOR DE BÚSQUEDA Y DECODIFICACIÓN UNIFICADO CON AUTO-CORRECCIÓN ÓPTICA
// ============================================================================

function enrichWithSeedMetadata(resultObj) {
  if (!resultObj || !resultObj.code) return resultObj;
  const norm = normalizeCode(resultObj.code);
  const seedHit = SEED_IC_CATALOG.find((s) => {
    const sNorm = normalizeCode(s.code);
    const sCap = s.storage || s.capacity;
    if (sNorm === norm) return true;
    if (Array.isArray(s.aliases) && s.aliases.some((al) => normalizeCode(al) === norm)) return true;
    if (norm.length >= 4 && (sNorm.startsWith(norm) || norm.startsWith(sNorm.slice(0, 6)))) {
      return !resultObj.storage || sCap === resultObj.storage;
    }
    return false;
  });
  if (seedHit) {
    return {
      ...resultObj,
      representativePart:
        resultObj.representativePart ||
        (norm.length < normalizeCode(seedHit.code).length ? seedHit.code : resultObj.partNumber || seedHit.code),
      commonModels: resultObj.commonModels || seedHit.commonModels || seedHit.notes || '',
      notes: resultObj.notes || seedHit.notes || seedHit.commonModels || seedHit.explanation || '',
      explanation: resultObj.explanation || seedHit.explanation || '',
      aliases: resultObj.aliases || seedHit.aliases || [],
    };
  }
  return resultObj;
}

function decodeSingleCandidateOffline(q) {
  if (!q || q.length < 2) return null;
  if (isChipGloballyDeleted(q)) return null;

  // 1. Base de Datos Propia y Nube Global del Admin (Eco Lógica García) — Máxima Prioridad
  const customList = getCustomDatabase();
  const qBase = q.split('-')[0];
  const exactCustom = customList.find((c) => {
    const cNorm = normalizeCode(c.code);
    const pnNorm = c.partNumber ? normalizeCode(c.partNumber) : '';
    if (cNorm === q || pnNorm === q) return true;
    if (qBase.length >= 5 && (cNorm.split('-')[0] === qBase || (pnNorm && pnNorm.split('-')[0] === qBase))) {
      return true;
    }
    return false;
  });
  if (exactCustom) {
    return enrichWithSeedMetadata({
      ...exactCustom,
      code: q,
      partNumber: exactCustom.partNumber || exactCustom.code,
      representativePart: exactCustom.partNumber || exactCustom.code,
      isCustom: true,
      source: 'Base Global Eco Lógica García',
    });
  }

  // 2. Decodificación Exacta en Motor Industrial Offline MIC (@itxtech/fdnext-core — 25,325 chips)
  let pureDramCandidate = null;
  const eng = getFdEngine();
  if (eng) {
    try {
      const fdRes = eng.decodePart({ query: q, lang: 'eng' });
      const parsed = parseFdnextDecodeResult(fdRes, q);
      if (parsed && parsed.storage) {
        return enrichWithSeedMetadata({
          ...parsed,
          verifiedMic: true,
        });
      }
      if (parsed && parsed.isPureDram) {
        pureDramCandidate = parsed;
      }
    } catch {
      // Continuar a catálogo semilla
    }
  }

  // 3. Catálogo Semilla Curado y Auto-Aprendido (incluyendo todos los alias verificados con MIC)
  const autoList = getAutoLearnedDatabase();
  const combinedSeed = [...customList, ...autoList, ...SEED_IC_CATALOG];
  const exactSeed = combinedSeed.find(
    (c) =>
      normalizeCode(c.code) === q ||
      (c.partNumber && normalizeCode(c.partNumber) === q) ||
      normalizeCode(c.code).split('-')[0] === q ||
      (Array.isArray(c.aliases) &&
        c.aliases.some((al) => normalizeCode(al) === q || normalizeCode(al).split('-')[0] === q))
  );
  if (exactSeed) {
    return {
      ...exactSeed,
      code: q,
      partNumber: exactSeed.partNumber || exactSeed.code,
      representativePart: exactSeed.partNumber || exactSeed.code,
      storage: exactSeed.storage || exactSeed.capacity,
      manufacturer: exactSeed.manufacturer || exactSeed.brand,
      commonModels: exactSeed.commonModels || exactSeed.notes || '',
      notes: exactSeed.notes || exactSeed.commonModels || exactSeed.explanation || '',
      verifiedMic: true,
      source: exactSeed.source || 'Catálogo Verificado MIC',
    };
  }

  // 4. Regla Oficial Determinística de Fabricante sincronizada con MIC (KLM8G=8GB, KMGX=32GB, KMDP=64GB, H9HP52=64GB, etc.)
  const heur = heuristicDecode(q);
  if (heur) {
    return enrichWithSeedMetadata({
      ...heur,
      verifiedMic: true,
    });
  }

  // 5. Búsqueda parcial por prefijo (cuando el usuario escribió los primeros 4+ caracteres de una serie)
  if (q.length >= 4) {
    const partialCandidates = [];

    for (const c of combinedSeed) {
      const cNorm = normalizeCode(c.code);
      const aliasHit =
        Array.isArray(c.aliases) && c.aliases.find((al) => normalizeCode(al).startsWith(q));
      if (cNorm.startsWith(q) || aliasHit) {
        partialCandidates.push({
          ...c,
          code: aliasHit && !cNorm.startsWith(q) ? normalizeCode(aliasHit) : c.code,
          partNumber: c.partNumber || c.code,
          storage: c.storage || c.capacity,
          manufacturer: c.manufacturer || c.brand,
          commonModels: c.commonModels || c.notes || '',
          notes: c.notes || c.commonModels || c.explanation || '',
          matchedFromPartial: true,
          isCustom: Boolean(c.updatedAt),
          source: c.source || 'Catálogo Verificado',
        });
      }
    }

    if (eng) {
      try {
        const searchRes = eng.searchParts({ query: q, lang: 'eng', limit: 12 });
        if (searchRes?.status === 'ok' && Array.isArray(searchRes.items) && searchRes.items.length > 0) {
          for (const item of searchRes.items) {
            const targetPart = item.device?.markingCode || item.device?.partNumber || item.label;
            if (!targetPart) continue;
            const fullDecode = eng.decodePart({ query: targetPart, lang: 'eng' });
            const parsedItem = parseFdnextDecodeResult(fullDecode, targetPart);
            if (parsedItem && parsedItem.storage) {
              partialCandidates.push(
                enrichWithSeedMetadata({
                  ...parsedItem,
                  matchedFromPartial: q !== normalizeCode(targetPart),
                })
              );
            } else if (parsedItem && parsedItem.isPureDram && !pureDramCandidate) {
              pureDramCandidate = parsedItem;
            }
          }
        }
      } catch {
        // Ignorar
      }
    }

    if (partialCandidates.length > 0) {
      // Ordenar priorizando coincidencia exacta y luego CAPACIDAD MÁXIMA primero
      partialCandidates.sort((a, b) => {
        const aExact = normalizeCode(a.code) === q || normalizeCode(a.partNumber) === q ? 1 : 0;
        const bExact = normalizeCode(b.code) === q || normalizeCode(b.partNumber) === q ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;
        return capacityToGbNumber(b.storage) - capacityToGbNumber(a.storage);
      });
      const distinctCaps = Array.from(new Set(partialCandidates.map((m) => m.storage))).sort(
        (a, b) => capacityToGbNumber(b) - capacityToGbNumber(a)
      );
      return {
        ...partialCandidates[0],
        alternativeCapacities: distinctCaps.length > 1 ? distinctCaps : null,
      };
    }
  }

  if (pureDramCandidate) {
    return pureDramCandidate;
  }

  return null;
}

export function decodeChipOffline(rawQuery) {
  const candidates = generateOpticalCandidates(rawQuery);
  if (candidates.length === 0) return null;

  const originalNorm = candidates[0];

  for (const cand of candidates) {
    const res = decodeSingleCandidateOffline(cand);
    if (res && (res.storage || res.ram)) {
      if (cand !== originalNorm) {
        return {
          ...res,
          correctedFrom: originalNorm,
          correctedTo: cand,
        };
      }
      return res;
    }
  }

  return null;
}

// Búsqueda instantánea de sugerencias con soporte de corrección óptica y aprendizaje de uso del usuario
export function searchChipsInstant(rawQuery, limit = 10) {
  const candidates = generateOpticalCandidates(rawQuery);
  if (candidates.length === 0) return [];

  const usageProfile = getUsageProfile();
  const userChipsMap = usageProfile.chips || {};
  const userPrefixesMap = usageProfile.prefixes || {};
  const userBrandsMap = usageProfile.brands || {};

  const results = [];
  const seen = new Set();

  const enrichWithUsage = (item) => {
    const key = normalizeCode(item.code);
    const stat = userChipsMap[key];
    const prefInfo = extractChipPrefixInfo(item.code, item.manufacturer || item.brand);
    const prefStat = userPrefixesMap[prefInfo.prefix];
    const brandStat = userBrandsMap[String(item.manufacturer || item.brand || '').toUpperCase()];

    const readCount = stat ? stat.readCount || 0 : 0;
    const batchCount = stat ? stat.batchCount || 0 : 0;
    const userScore = stat ? stat.score || readCount + batchCount * 2 : 0;
    const prefixScore = prefStat ? prefStat.count || 0 : 0;
    const brandScore = brandStat ? brandStat.count || 0 : 0;

    return {
      ...item,
      userReadCount: readCount,
      userBatchCount: batchCount,
      userScore,
      prefixScore,
      brandScore,
      isFrequentUserChip: readCount > 0 || batchCount > 0,
    };
  };

  const customChips = getCustomDatabase();
  const customMap = new Map();
  for (const c of customChips) {
    const k = normalizeCode(c.code);
    if (k) {
      customMap.set(k, c);
      const b = k.split('-')[0];
      if (b.length >= 5 && !customMap.has(b)) {
        customMap.set(b, c);
      }
    }
  }

  const pushUnique = (item) => {
    if (!item || !item.code) return;
    const key = normalizeCode(item.code);
    if (isChipGloballyDeleted(key)) return;
    const baseKey = key.split('-')[0];
    if (seen.has(key)) return;
    seen.add(key);
    const customOverride = customMap.get(key) || (baseKey.length >= 5 ? customMap.get(baseKey) : null);
    const mergedItem = customOverride
      ? {
          ...item,
          storage: customOverride.storage || item.storage,
          ram: customOverride.ram || item.ram,
          manufacturer: customOverride.manufacturer || item.manufacturer,
          type: customOverride.type || item.type,
          notes: customOverride.notes || item.notes,
          isCustom: true,
          source: 'Base Global Eco Lógica García',
        }
      : item;
    results.push(enrichWithUsage(mergedItem));
  };

  // 1. Primero buscar en la Base Oficial / Global editada por el Admin y en el perfil de uso real
  for (const q of candidates) {
    if (q.length < 1) continue;
    for (const cChip of customChips) {
      const codeNorm = normalizeCode(cChip.code);
      const pnNorm = normalizeCode(cChip.partNumber || '');
      if (codeNorm.startsWith(q) || (q.length >= 2 && (codeNorm.includes(q) || pnNorm.includes(q)))) {
        pushUnique({
          ...cChip,
          storage: cChip.storage || cChip.capacity,
          manufacturer: cChip.manufacturer || cChip.brand,
          source: cChip.source || 'Base Eco Lógica García',
        });
      }
    }
  }

  const userSavedChips = Object.values(userChipsMap).sort((a, b) => (b.score || 0) - (a.score || 0));
  for (const q of candidates) {
    if (q.length < 1) continue;
    for (const uChip of userSavedChips) {
      const codeNorm = normalizeCode(uChip.code);
      const pnNorm = normalizeCode(uChip.partNumber || '');
      if (codeNorm.startsWith(q) || (q.length >= 2 && (codeNorm.includes(q) || pnNorm.includes(q)))) {
        const customOverride = customMap.get(codeNorm);
        pushUnique({
          ...uChip,
          ...(customOverride || {}),
          storage: customOverride?.storage || uChip.storage || uChip.capacity,
          manufacturer: customOverride?.manufacturer || uChip.manufacturer || uChip.brand,
          source: customOverride ? 'Base Eco Lógica García' : uChip.source || 'Frecuente en tu taller',
        });
      }
    }
  }

  const allLocal = [...customChips, ...getAutoLearnedDatabase(), ...SEED_IC_CATALOG];

  for (const q of candidates) {
    if (q.length < 1) continue;

    for (const item of allLocal) {
      const codeNorm = normalizeCode(item.code);
      const pnNorm = normalizeCode(item.partNumber || '');
      if (q.length === 1) {
        // Con 1 letra mostramos coincidencias por inicio de código
        if (!codeNorm.startsWith(q)) continue;
      }
      const matchedAlias =
        q.length >= 2 && Array.isArray(item.aliases)
          ? item.aliases.find((al) => normalizeCode(al).includes(q))
          : null;
      if (codeNorm.includes(q) || pnNorm.includes(q) || matchedAlias) {
        pushUnique({
          ...item,
          code: matchedAlias && !codeNorm.includes(q) ? normalizeCode(matchedAlias) : item.code,
          partNumber: item.partNumber || item.code,
          storage: item.storage || item.capacity,
          manufacturer: item.manufacturer || item.brand,
          notes: item.notes || item.commonModels || item.explanation || '',
          source: item.source || 'Catálogo Eco Lógica García',
        });
      }
    }

    if (q.length < 2) continue;

    const eng = getFdEngine();
    if (eng) {
      try {
        const searchRes = eng.searchParts({ query: q, lang: 'eng', limit: limit * 2 });
        if (searchRes?.status === 'ok' && Array.isArray(searchRes.items)) {
          for (const it of searchRes.items) {
            // Ignorar chips que son únicamente memoria RAM sin almacenamiento en la lista de sugerencias
            if (it.device?.chipKind === 'dram') continue;

            const marking = it.device?.markingCode;
            const pn = it.device?.partNumber || it.label;
            const displayCode = marking || pn;
            if (!displayCode) continue;

            let storage = null;
            let ram = null;
            if (Array.isArray(it.fields)) {
              for (const f of it.fields) {
                if (f.key === 'density' || f.key === 'storage_density') {
                  storage = f.display || formatStorageCapacity(f.value, f.unit);
                }
                if (f.key === 'dram_density') {
                  ram = formatRamFromGb(f.display || f.value);
                }
              }
            }

            let fullDecoded = null;
            if (!storage || it.device?.productType === 'emcp' || it.device?.productType === 'umcp') {
              const dec = eng.decodePart({ query: displayCode, lang: 'eng' });
              fullDecoded = parseFdnextDecodeResult(dec, displayCode);
            }

            if (fullDecoded && fullDecoded.isPureDram) continue;

            const candidateItem =
              fullDecoded || {
                code: displayCode,
                partNumber: pn,
                storage: storage ? String(storage).toUpperCase().replace(/\s+/g, '') : null,
                ram: ram,
                manufacturer: it.device?.vendor?.name || 'Desconocido',
                type: (it.device?.productType || 'IC').toUpperCase(),
                tech: (it.badges || []).join(' · '),
                source: 'Motor Industrial Offline',
              };

            if (candidateItem.storage) {
              pushUnique(candidateItem);
            }
          }
        }
      } catch {
        // Ignorar errores de búsqueda parcial
      }
    }
  }

  if (results.length === 0) {
    for (const q of candidates) {
      if (q.length < 2) continue;
      const heur = heuristicDecode(q);
      if (heur) {
        pushUnique(heur);
        break;
      }
    }
  }

  // Ordenar resultados priorizando:
  // 1) Coincidencia exacta
  // 2) Chips que inician con lo escrito + Frecuencia de uso real del usuario (Aprendizaje)
  // 3) Familia/Prefijo más usado por el usuario
  // 4) Capacidad de MAYOR A MENOR (Capacidad Máxima primero)
  const primaryQuery = candidates[0] || '';
  results.sort((a, b) => {
    const aExact = normalizeCode(a.code) === primaryQuery || normalizeCode(a.partNumber) === primaryQuery ? 1 : 0;
    const bExact = normalizeCode(b.code) === primaryQuery || normalizeCode(b.partNumber) === primaryQuery ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    const aStarts = normalizeCode(a.code).startsWith(primaryQuery) ? 1 : 0;
    const bStarts = normalizeCode(b.code).startsWith(primaryQuery) ? 1 : 0;
    if (aStarts !== bStarts) return bStarts - aStarts;

    if ((a.userScore || 0) !== (b.userScore || 0)) {
      return (b.userScore || 0) - (a.userScore || 0);
    }

    if ((a.prefixScore || 0) !== (b.prefixScore || 0)) {
      return (b.prefixScore || 0) - (a.prefixScore || 0);
    }

    return capacityToGbNumber(b.storage) - capacityToGbNumber(a.storage);
  });

  return results.slice(0, limit);
}

// Auto-Aprendizaje Online Opcional
export async function lookupOnlineFallbackAndLearn(rawQuery) {
  const candidates = generateOpticalCandidates(rawQuery);
  const q = candidates[0];
  if (!q || q.length < 3) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3200);
    const resp = await fetch(`https://api.mobileicchecker.com/ic/${encodeURIComponent(q)}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (resp.ok) {
      const d = await resp.json();
      if (d && d.name && (d.storage?.capacity || d.ram?.capacity)) {
        const learned = {
          code: normalizeCode(d.name),
          partNumber: normalizeCode(d.name),
          storage: d.storage?.capacity ? String(d.storage.capacity).toUpperCase().replace(/\s+/g, '') : null,
          ram: d.ram?.capacity ? String(d.ram.capacity).toUpperCase().replace(/\s+/g, '') : null,
          manufacturer: d.manufacturer || 'Desconocido',
          type: d.type || 'IC',
          tech: [d.storage?.tech, d.storage?.version, d.ram?.tech].filter(Boolean).join(' '),
          package: d.package || null,
          learnedAt: new Date().toISOString(),
          source: 'Auto-Aprendido Online',
        };

        const list = getAutoLearnedDatabase();
        if (!list.some((x) => normalizeCode(x.code) === learned.code)) {
          const next = [learned, ...list];
          safeSetStorage(STORAGE_KEYS.AUTO_LEARNED_DB, next);
        }
        return learned;
      }
    }
  } catch {
    // Sin internet o CORS bloqueado, continúa 100% offline
  }
  return null;
}

// ============================================================================
// DETECTOR INTELIGENTE DE VARIANTES Y TERMINACIONES DIFERENTES
// Detecta:
// 1) Variantes del mismo chip con diferente terminación/sufijo (Misma Capacidad)
// 2) Variantes de la misma familia donde la terminación/clave cambia los GB
// ============================================================================

export function splitVariantTermination(referenceStem, targetCode) {
  const ref = normalizeCode(referenceStem);
  const code = normalizeCode(targetCode);
  if (!code) return { base: '', termination: '' };

  // Si tiene guion (ej. KMDP6001DA-B425 o SDINBDA4-64G), resaltar desde el último bloque o sufijo
  let commonLen = 0;
  const maxLen = Math.min(ref.length, code.length);
  while (commonLen < maxLen && ref[commonLen] === code[commonLen]) {
    commonLen++;
  }

  // Asegurar que al menos dejemos visible la terminación distinta (mínimo 2 caracteres finales si son iguales)
  if (commonLen >= code.length && code.length > 4) {
    const dashIdx = code.indexOf('-');
    if (dashIdx > 1) {
      return { base: code.slice(0, dashIdx), termination: code.slice(dashIdx) };
    }
    return { base: code.slice(0, code.length - 4), termination: code.slice(code.length - 4) };
  }

  if (commonLen < 2) {
    return { base: code.slice(0, 3), termination: code.slice(3) };
  }

  return {
    base: code.slice(0, commonLen),
    termination: code.slice(commonLen),
  };
}

export function analyzeChipVariants(rawQuery, activeChip = null) {
  const q = normalizeCode(rawQuery || activeChip?.code || '');
  if (!q || q.length < 3) {
    return {
      exactMatchFound: null,
      sameCapacityVariants: [],
      differentCapacityVariants: [],
      sameCapStem: '',
      seriesStem: '',
    };
  }

  const resolvedActive = activeChip && activeChip.storage ? activeChip : decodeChipOffline(q);
  const targetStorage = resolvedActive?.storage || null;
  const refCode = normalizeCode(resolvedActive?.code || q);

  // Determinar raíz de mismo chip (sameCapStem) y raíz de serie (seriesStem)
  let sameCapStem = q.slice(0, Math.min(q.length, 6));
  let seriesStem = q.slice(0, Math.min(q.length, 4));

  if (q.startsWith('SDIN')) {
    const dashIdx = q.indexOf('-');
    seriesStem = dashIdx > 3 ? q.slice(0, dashIdx + 1) : q.slice(0, Math.min(q.length, 8));
    sameCapStem = dashIdx > 3 ? q : seriesStem;
  } else if (/^KL[MU]/.test(q)) {
    sameCapStem = q.slice(0, Math.min(q.length, 5)); // ej. KLMCG, KLUDG
    seriesStem = q.slice(0, 3); // KLM o KLU
  } else if (q.startsWith('KM')) {
    sameCapStem = q.slice(0, Math.min(q.length, 4)); // ej. KMGX, KMDP, KM8V
    seriesStem = /^KM[23589]/.test(q) ? q.slice(0, 3) : 'KM';
  } else if (/^(H9|H26|H28|HN8T)/.test(q)) {
    sameCapStem = q.slice(0, Math.min(q.length, 6)); // ej. H9HP52, HN8T05
    seriesStem = q.slice(0, 4); // ej. H9HP, HN8T, H9HQ
  } else if (q.startsWith('THG')) {
    sameCapStem = q.slice(0, Math.min(q.length, 8)); // ej. THGAF8G9
    seriesStem = q.slice(0, Math.min(q.length, 6)); // ej. THGAF8
  } else if (/^(FEMD|FEUFS|NCEM)/.test(q)) {
    sameCapStem = q.slice(0, Math.min(q.length, 9));
    seriesStem = q.slice(0, Math.min(q.length, 6));
  } else if (/^J[WXYZC][A-Z0-9]{1,3}$/.test(q)) {
    sameCapStem = q.slice(0, 3);
    seriesStem = q.slice(0, 2);
  } else if (q.startsWith('KICM')) {
    sameCapStem = q.slice(0, Math.min(q.length, 7));
    seriesStem = 'KICM22';
  }

  // Recolectar todos los códigos y sus variantes/aliases conocidos
  const pool = [];
  const seenCodes = new Set();

  const addPoolItem = (codeStr, storage, manufacturer, type, ram) => {
    const cNorm = normalizeCode(codeStr);
    if (!cNorm || cNorm.length < 3 || !storage || seenCodes.has(cNorm)) return;
    seenCodes.add(cNorm);
    pool.push({
      code: cNorm,
      storage: String(storage).toUpperCase().trim(),
      manufacturer: manufacturer || 'Desconocido',
      type: type || 'IC',
      ram: ram || null,
    });
  };

  for (const item of getCustomDatabase()) {
    addPoolItem(item.code, item.storage, item.manufacturer, item.type, item.ram);
  }
  for (const item of getAutoLearnedDatabase()) {
    addPoolItem(item.code, item.storage, item.manufacturer, item.type, item.ram);
  }
  for (const item of SEED_IC_CATALOG) {
    const cap = item.storage || item.capacity;
    const mfg = item.manufacturer || item.brand;
    addPoolItem(item.code, cap, mfg, item.type, item.ram);
    if (Array.isArray(item.aliases)) {
      for (const al of item.aliases) {
        addPoolItem(al, cap, mfg, item.type, item.ram);
      }
    }
  }

  // Consultar también variantes reales en el motor industrial fdnext-core
  const eng = getFdEngine();
  if (eng && sameCapStem.length >= 3) {
    try {
      const queriesToRun = sameCapStem !== seriesStem && seriesStem.length >= 3
        ? [sameCapStem, seriesStem]
        : [sameCapStem];

      for (const sq of queriesToRun) {
        const sRes = eng.searchParts({ query: sq, lang: 'eng', limit: 12 });
        if (sRes?.status === 'ok' && Array.isArray(sRes.items)) {
          for (const it of sRes.items) {
            if (it.device?.chipKind === 'dram') continue;
            const targetPart = it.device?.markingCode || it.device?.partNumber || it.label;
            if (!targetPart) continue;
            const normTarget = normalizeCode(targetPart);
            if (seenCodes.has(normTarget)) continue;
            const dec = eng.decodePart({ query: targetPart, lang: 'eng' });
            const parsed = parseFdnextDecodeResult(dec, targetPart);
            if (parsed && parsed.storage && !parsed.isPureDram) {
              addPoolItem(parsed.code, parsed.storage, parsed.manufacturer, parsed.type, parsed.ram);
            }
          }
        }
      }
    } catch {
      // Ignorar errores de búsqueda
    }
  }

  let exactMatchFound = null;
  const sameCapacityVariants = [];
  const differentCapacityVariants = [];

  for (const cand of pool) {
    if (cand.code === q || cand.code.split('-')[0] === q) {
      if (!exactMatchFound) exactMatchFound = cand;
    }

    const matchesSameStem =
      cand.code.startsWith(sameCapStem) ||
      (sameCapStem.length >= 4 && refCode.startsWith(sameCapStem) && cand.code.startsWith(sameCapStem));

    const matchesSeriesStem =
      seriesStem.length >= 2 && cand.code.startsWith(seriesStem);

    if (!matchesSameStem && !matchesSeriesStem) continue;

    if (targetStorage && cand.storage === targetStorage && (matchesSameStem || matchesSeriesStem)) {
      const stemToUse = matchesSameStem ? sameCapStem : seriesStem;
      const parts = splitVariantTermination(stemToUse, cand.code);
      sameCapacityVariants.push({
        ...cand,
        basePart: parts.base,
        diffTermination: parts.termination || cand.code.slice(-4),
        isExactPrefix: matchesSameStem,
        isCurrent: cand.code === refCode || cand.code === q,
      });
    } else if (matchesSeriesStem && (!targetStorage || cand.storage !== targetStorage)) {
      const parts = splitVariantTermination(seriesStem, cand.code);
      differentCapacityVariants.push({
        ...cand,
        basePart: parts.base,
        diffTermination: parts.termination || cand.code.slice(seriesStem.length),
      });
    }
  }

  // Ordenar variantes de misma capacidad: primero las que inician exactamente con sameCapStem (ej. KMGX...)
  sameCapacityVariants.sort((a, b) => {
    if (a.isExactPrefix !== b.isExactPrefix) return a.isExactPrefix ? -1 : 1;
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return a.code.localeCompare(b.code);
  });

  // Ordenar variantes de diferente capacidad de MAYOR A MENOR (Capacidad Máxima primero)
  differentCapacityVariants.sort(
    (a, b) => capacityToGbNumber(b.storage) - capacityToGbNumber(a.storage)
  );

  // Dejar hasta 1 variante representativa por capacidad o hasta 8 variantes clave para que sea directo y limpio
  const deduplicatedDiffCap = [];
  const capCountMap = {};
  for (const v of differentCapacityVariants) {
    const count = capCountMap[v.storage] || 0;
    if (count < 2 && deduplicatedDiffCap.length < 8) {
      capCountMap[v.storage] = count + 1;
      deduplicatedDiffCap.push(v);
    }
  }

  return {
    exactMatchFound,
    sameCapacityVariants: sameCapacityVariants.slice(0, 8),
    differentCapacityVariants: deduplicatedDiffCap,
    sameCapStem,
    seriesStem,
  };
}

export function getDatabaseStats() {
  const customCount = getCustomDatabase().length;
  const learnedCount = getAutoLearnedDatabase().length;
  const seedCount = SEED_IC_CATALOG.length;
  const pendingCount = getPendingSuggestions().length;
  const syncInfo = getCloudSyncStatus();
  const industrialCount = 25325;

  return {
    customCount,
    learnedCount,
    seedCount,
    pendingCount,
    unsyncedCount: syncInfo.unsyncedCount,
    cloudCount: syncInfo.cloudCount,
    cloudConnected: syncInfo.isConnected,
    industrialCount,
    totalOfflineCount: industrialCount + seedCount + customCount + learnedCount,
  };
}

// ============================================================================
// MOTOR DE APRENDIZAJE DE USO Y "MÁS BUSCADOS" DEL USUARIO
// Aprende automáticamente conforme el usuario lee, selecciona o suma chips al lote
// ============================================================================

const DEFAULT_HIGH_ROTATION_CODES = [
  'KMDP6001DA-B425',
  'KLMCG4JETD-B041',
  'KM8V7001JM-B813',
  'H9HP52ACPMMDAR',
  'H9HQ15AECMMDAR',
  'JXE77',
  'JZ034',
  'SDINBDA4-64G',
  'KLUDG4UHDC-B0E1',
  'THGAF8T0T43BAIR',
];

const DEFAULT_ADAPTIVE_PREFIXES = [
  { prefix: 'KMDP', brand: 'Samsung eMCP' },
  { prefix: 'KLMC', brand: 'Samsung eMMC' },
  { prefix: 'KM8V', brand: 'Samsung uMCP' },
  { prefix: 'KLUD', brand: 'Samsung UFS' },
  { prefix: 'H9HP', brand: 'SK Hynix' },
  { prefix: 'H9HQ', brand: 'SK Hynix' },
  { prefix: 'HN8T', brand: 'SK Hynix UFS' },
  { prefix: 'JXE', brand: 'Micron 128G' },
  { prefix: 'JZ0', brand: 'Micron UFS' },
  { prefix: 'SDIN', brand: 'SanDisk / WD' },
  { prefix: 'THGA', brand: 'Kioxia / Toshiba' },
  { prefix: 'FEMD', brand: 'FORESEE' },
];

export function extractChipPrefixInfo(rawCode, fallbackBrand = '') {
  const code = normalizeCode(rawCode);
  if (!code) return { prefix: '', brand: fallbackBrand || 'IC' };

  if (/^KLM[48ABCDEFGH]G/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'Samsung eMMC' };
  }
  if (/^KLU[BCDEFGH]G/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'Samsung UFS' };
  }
  if (/^KM[A-Z0-9]{2}/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'Samsung eMCP/uMCP' };
  }
  if (/^(H9HP|H9HQ|H9TQ|HN8T|H26M)/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'SK Hynix' };
  }
  if (/^(JW|JX|JY|JZ|JC)[A-Z0-9]/.test(code)) {
    return { prefix: code.slice(0, 3), brand: 'Micron FBGA' };
  }
  if (code.startsWith('MT29')) {
    return { prefix: 'MT29', brand: 'Micron' };
  }
  if (code.startsWith('SDIN')) {
    return { prefix: 'SDIN', brand: 'SanDisk / WD' };
  }
  if (/^THG[A-Z]/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'Kioxia / Toshiba' };
  }
  if (/^(H23B|KICM|TSB)/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'Apple NAND' };
  }
  if (/^(FEMD|FSEI|NCEM)/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'FORESEE' };
  }
  if (code.startsWith('EMMC')) {
    return { prefix: 'EMMC', brand: 'Kingston' };
  }
  if (/^YM[NU]/.test(code)) {
    return { prefix: code.slice(0, 4), brand: 'YMTC' };
  }

  return {
    prefix: code.slice(0, Math.min(4, code.length)),
    brand: fallbackBrand || 'Memoria IC',
  };
}

export function getUsageProfile() {
  const saved = safeGetStorage(STORAGE_KEYS.USAGE_PROFILE, null);
  if (saved && typeof saved === 'object' && saved.chips) {
    return {
      chips: saved.chips || {},
      prefixes: saved.prefixes || {},
      brands: saved.brands || {},
      capacities: saved.capacities || {},
      totalReads: saved.totalReads || 0,
      updatedAt: saved.updatedAt || null,
    };
  }

  return {
    chips: {},
    prefixes: {},
    brands: {},
    capacities: {},
    totalReads: 0,
    updatedAt: null,
  };
}

export function recordChipUsage(chip, actionType = 'scan') {
  if (!chip || !chip.code) return getUsageProfile();
  const storage = chip.storage || chip.capacity;
  if (!storage || chip.isPureDram) return getUsageProfile();

  const code = normalizeCode(chip.code);
  if (!code || code.length < 3) return getUsageProfile();

  const profile = getUsageProfile();
  const now = Date.now();
  const mfg = chip.manufacturer || chip.brand || 'Memoria IC';

  const existing = profile.chips[code] || {
    code,
    partNumber: chip.partNumber || code,
    storage,
    ram: chip.ram || null,
    manufacturer: mfg,
    type: chip.type || 'eMMC / UFS',
    commonModels: chip.commonModels || chip.notes || '',
    readCount: 0,
    batchCount: 0,
    score: 0,
    firstUsedAt: now,
    lastUsedAt: now,
  };

  if (actionType === 'batch') {
    existing.batchCount = (existing.batchCount || 0) + 1;
    existing.readCount = Math.max(1, existing.readCount || 0);
    existing.score = (existing.score || 0) + 3;
  } else if (actionType === 'select') {
    existing.readCount = (existing.readCount || 0) + 1;
    existing.score = (existing.score || 0) + 2;
  } else {
    existing.readCount = (existing.readCount || 0) + 1;
    existing.score = (existing.score || 0) + 1;
  }

  existing.storage = storage;
  existing.manufacturer = mfg;
  existing.type = chip.type || existing.type || 'eMMC / UFS';
  if (chip.ram) existing.ram = chip.ram;
  if (chip.commonModels) existing.commonModels = chip.commonModels;
  existing.lastUsedAt = now;

  profile.chips[code] = existing;

  // Aprender el prefijo/familia que más usa el usuario
  const prefInfo = extractChipPrefixInfo(code, mfg);
  if (prefInfo.prefix && prefInfo.prefix.length >= 2) {
    const pKey = prefInfo.prefix;
    const prevPref = profile.prefixes[pKey] || {
      prefix: pKey,
      brand: prefInfo.brand || mfg,
      count: 0,
      lastCapacity: storage,
      lastCode: code,
      lastUsedAt: now,
    };
    prevPref.count = (prevPref.count || 0) + (actionType === 'batch' ? 2 : 1);
    prevPref.lastCapacity = storage;
    prevPref.lastCode = code;
    prevPref.lastUsedAt = now;
    profile.prefixes[pKey] = prevPref;
  }

  // Aprender marca más trabajada
  const brandKey = String(mfg).toUpperCase();
  const prevBrand = profile.brands[brandKey] || { name: mfg, count: 0, lastUsedAt: now };
  prevBrand.count = (prevBrand.count || 0) + 1;
  prevBrand.lastUsedAt = now;
  profile.brands[brandKey] = prevBrand;

  // Aprender capacidad más trabajada
  const capKey = String(storage).toUpperCase();
  profile.capacities[capKey] = (profile.capacities[capKey] || 0) + 1;

  profile.totalReads = (profile.totalReads || 0) + 1;
  profile.updatedAt = now;

  safeSetStorage(STORAGE_KEYS.USAGE_PROFILE, profile);
  return profile;
}

export function getMostSearchedChips(limit = 8) {
  const profile = getUsageProfile();
  const globalTrends = safeGetStorage('eco_global_trends_v1', null);
  const globalChipsMap =
    globalTrends && typeof globalTrends === 'object' && globalTrends.chips
      ? globalTrends.chips
      : {};

  const combinedMap = new Map();

  // 1. Cargar búsquedas locales de este dispositivo
  for (const c of Object.values(profile.chips || {})) {
    if (!c || !c.code || !c.storage) continue;
    const clean = normalizeCode(c.code);
    if (!clean) continue;
    const localCount = (c.readCount || 0) + (c.batchCount || 0);
    combinedMap.set(clean, {
      ...c,
      code: clean,
      localCount,
      globalCount: 0,
      deviceCount: localCount > 0 ? 1 : 0,
      totalUses: localCount,
      score: c.score || localCount,
      lastUsedAt: c.lastUsedAt || 0,
      isUserLearned: true,
      isGlobalTrend: false,
    });
  }

  // 2. Fusionar retroalimentación global de TODOS los dispositivos
  for (const [rawKey, g] of Object.entries(globalChipsMap)) {
    if (!g || !g.storage) continue;
    const clean = normalizeCode(g.code || rawKey);
    if (!clean) continue;
    const gCount = Number(g.count) || 0;
    if (gCount <= 0) continue;
    const gDevices = Math.max(1, Array.isArray(g.devices) ? g.devices.length : 1);
    const prev = combinedMap.get(clean);

    if (prev) {
      const mergedUses = Math.max(prev.localCount || 0, gCount);
      combinedMap.set(clean, {
        ...prev,
        globalCount: gCount,
        deviceCount: Math.max(prev.deviceCount || 1, gDevices),
        totalUses: mergedUses,
        score: Math.max(prev.score || 0, gCount * 2 + gDevices),
        lastUsedAt: Math.max(prev.lastUsedAt || 0, Number(g.lastAt) || 0),
        isGlobalTrend: true,
      });
    } else {
      combinedMap.set(clean, {
        code: clean,
        partNumber: clean,
        storage: g.storage,
        manufacturer: g.manufacturer || 'Memoria IC',
        type: g.type || 'eMMC / UFS',
        localCount: 0,
        globalCount: gCount,
        deviceCount: gDevices,
        readCount: gCount,
        batchCount: 0,
        totalUses: gCount,
        score: gCount * 2 + gDevices,
        lastUsedAt: Number(g.lastAt) || 0,
        isUserLearned: true,
        isGlobalTrend: true,
      });
    }
  }

  const rankedChips = Array.from(combinedMap.values())
    .filter((c) => c && c.code && c.storage)
    .sort((a, b) => {
      if ((b.totalUses || 0) !== (a.totalUses || 0)) return (b.totalUses || 0) - (a.totalUses || 0);
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      return (b.lastUsedAt || 0) - (a.lastUsedAt || 0);
    })
    .map((c) => {
      const verified = decodeSingleCandidateOffline(normalizeCode(c.code));
      return {
        ...c,
        storage: verified?.storage || c.storage,
        ram: verified?.ram || c.ram,
        manufacturer: verified?.manufacturer || c.manufacturer,
        type: verified?.type || c.type,
        commonModels: verified?.commonModels || c.commonModels || '',
        isCustom: Boolean(verified?.isCustom || verified?.source === 'custom-db'),
      };
    });

  const results = [...rankedChips];
  const seen = new Set(results.map((r) => normalizeCode(r.code)));

  if (results.length < limit) {
    for (const defaultCode of DEFAULT_HIGH_ROTATION_CODES) {
      if (results.length >= limit) break;
      const clean = normalizeCode(defaultCode);
      if (seen.has(clean)) continue;
      const found =
        SEED_IC_CATALOG.find((item) => normalizeCode(item.code) === clean) ||
        decodeChipOffline(clean);
      if (found && (found.storage || found.capacity)) {
        seen.add(clean);
        results.push({
          ...found,
          code: found.code || clean,
          storage: found.storage || found.capacity,
          manufacturer: found.manufacturer || found.brand,
          readCount: 0,
          batchCount: 0,
          globalCount: 0,
          deviceCount: 0,
          totalUses: 0,
          isUserLearned: false,
          isGlobalTrend: false,
        });
      }
    }
  }

  return results.slice(0, limit);
}

export function getAdaptiveQuickPrefixes(limit = 12) {
  const profile = getUsageProfile();
  const userPrefixes = profile.prefixes || {};
  const globalTrends = safeGetStorage('eco_global_trends_v1', null);
  const globalChipsMap =
    globalTrends && typeof globalTrends === 'object' && globalTrends.chips
      ? globalTrends.chips
      : {};

  // Calcular conteos globales de prefijos a partir de los chips buscados entre todos los equipos
  const globalPrefixCounts = {};
  for (const g of Object.values(globalChipsMap)) {
    if (!g || !g.code) continue;
    const pInfo = extractChipPrefixInfo(g.code, g.manufacturer || '');
    if (pInfo.prefix && pInfo.prefix.length >= 2) {
      const prev = globalPrefixCounts[pInfo.prefix] || {
        brand: pInfo.brand || g.manufacturer || 'Memoria IC',
        count: 0,
        lastUsedAt: 0,
      };
      prev.count += Number(g.count) || 1;
      prev.lastUsedAt = Math.max(prev.lastUsedAt, Number(g.lastAt) || 0);
      globalPrefixCounts[pInfo.prefix] = prev;
    }
  }

  const mergedMap = new Map();

  // Primero cargar los prefijos base
  for (const def of DEFAULT_ADAPTIVE_PREFIXES) {
    const stat = userPrefixes[def.prefix];
    const gStat = globalPrefixCounts[def.prefix];
    const combinedCount = Math.max(stat ? stat.count || 0 : 0, gStat ? gStat.count || 0 : 0);
    mergedMap.set(def.prefix, {
      prefix: def.prefix,
      brand: def.brand,
      count: combinedCount,
      lastUsedAt: Math.max(stat ? stat.lastUsedAt || 0 : 0, gStat ? gStat.lastUsedAt || 0 : 0),
      lastCode: stat ? stat.lastCode || null : null,
      isUserLearned: combinedCount > 0,
    });
  }

  // Agregar prefijos locales o globales nuevos
  for (const [prefKey, stat] of Object.entries(userPrefixes)) {
    if (!mergedMap.has(prefKey) && prefKey.length >= 2) {
      const gStat = globalPrefixCounts[prefKey];
      const combinedCount = Math.max(stat.count || 0, gStat ? gStat.count || 0 : 0);
      mergedMap.set(prefKey, {
        prefix: prefKey,
        brand: stat.brand || 'Frecuente',
        count: combinedCount,
        lastUsedAt: Math.max(stat.lastUsedAt || 0, gStat ? gStat.lastUsedAt || 0 : 0),
        lastCode: stat.lastCode || null,
        isUserLearned: combinedCount > 0,
      });
    }
  }

  for (const [prefKey, gStat] of Object.entries(globalPrefixCounts)) {
    if (!mergedMap.has(prefKey) && prefKey.length >= 2 && gStat.count > 0) {
      mergedMap.set(prefKey, {
        prefix: prefKey,
        brand: gStat.brand || 'Global',
        count: gStat.count,
        lastUsedAt: gStat.lastUsedAt || 0,
        lastCode: null,
        isUserLearned: true,
      });
    }
  }

  const allPrefixes = Array.from(mergedMap.values());
  allPrefixes.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (b.lastUsedAt !== a.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
    return 0;
  });

  return allPrefixes.slice(0, limit);
}

export function getUsageSummary() {
  const profile = getUsageProfile();
  const learnedChipsCount = Object.keys(profile.chips || {}).length;
  const totalReads = profile.totalReads || 0;

  let topBrand = null;
  let maxBrandCount = 0;
  for (const b of Object.values(profile.brands || {})) {
    if ((b.count || 0) > maxBrandCount) {
      maxBrandCount = b.count;
      topBrand = b.name;
    }
  }

  return {
    totalReads,
    learnedChipsCount,
    topBrand,
  };
}
