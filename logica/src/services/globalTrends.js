// Motor de Retroalimentación Global entre Todos los Dispositivos (Android, iPhone y PC)
// - Sincroniza en tiempo real los chips más buscados por toda la red (sin login ni tokens).
// - Registra códigos válidos buscados que aún no existen en la base para poder agregarlos rápido.
// - Usa eventos append-only (cero conflictos entre dispositivos) + auto-respaldo de instantáneas.

import { safeGetStorage, safeSetStorage, normalizeCode } from './icEngine';

const TRENDS_TOPIC = 'ecologica_garcia_ic_trends_v1';
const TRENDS_BASE_URL = `https://ntfy.sh/${TRENDS_TOPIC}`;
const STORAGE_TRENDS_KEY = 'eco_global_trends_v1';
const STORAGE_PENDING_KEY = 'eco_global_trends_pending_v1';
const STORAGE_DEVICE_ID_KEY = 'eco_anon_device_id_v1';

const HIT_COOLDOWN_MS = 90 * 1000; // Máx. 1 reporte del mismo chip cada 90s por dispositivo
const MISS_COOLDOWN_MS = 3 * 60 * 1000; // Máx. 1 reporte del mismo código faltante cada 3 min
const SNAPSHOT_REFRESH_MS = 3 * 60 * 60 * 1000; // Refresca instantánea en la nube cada 3h
const MAX_SEEN_IDS = 500;
const MAX_STORED_CHIPS = 80;
const MAX_STORED_MISSING = 50;

const lastReportedMap = new Map();
let lastRemoteSnapAtMs = 0;
let lastSnapPublishMs = 0;

function getAnonDeviceId() {
  try {
    const existing = localStorage.getItem(STORAGE_DEVICE_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `d_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
    localStorage.setItem(STORAGE_DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `d_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function createEmptyTrendsState() {
  return {
    version: 1,
    updatedAt: null,
    chips: {}, // { CODE: { code, storage, manufacturer, type, count, devices: [id], lastAt } }
    missing: {}, // { CODE: { code, count, devices: [id], lastAt } }
    seenIds: [],
  };
}

export function getGlobalTrendsState() {
  const raw = safeGetStorage(STORAGE_TRENDS_KEY, null);
  if (!raw || typeof raw !== 'object') return createEmptyTrendsState();
  return {
    version: 1,
    updatedAt: raw.updatedAt || null,
    chips: raw.chips && typeof raw.chips === 'object' ? raw.chips : {},
    missing: raw.missing && typeof raw.missing === 'object' ? raw.missing : {},
    seenIds: Array.isArray(raw.seenIds) ? raw.seenIds.slice(-MAX_SEEN_IDS) : [],
  };
}

function pruneMapByCount(obj, limit) {
  const entries = Object.entries(obj || {}).filter(([k, v]) => k && v && (v.count || 0) > 0);
  if (entries.length <= limit) return Object.fromEntries(entries);
  entries.sort((a, b) => {
    const cDiff = (b[1].count || 0) - (a[1].count || 0);
    if (cDiff !== 0) return cDiff;
    return (b[1].lastAt || 0) - (a[1].lastAt || 0);
  });
  return Object.fromEntries(entries.slice(0, limit));
}

function saveGlobalTrendsState(state) {
  const compact = {
    version: 1,
    updatedAt: state.updatedAt || new Date().toISOString(),
    chips: pruneMapByCount(state.chips, MAX_STORED_CHIPS),
    missing: pruneMapByCount(state.missing, MAX_STORED_MISSING),
    seenIds: Array.isArray(state.seenIds) ? state.seenIds.slice(-MAX_SEEN_IDS) : [],
  };
  safeSetStorage(STORAGE_TRENDS_KEY, compact);
  return compact;
}

function mergeDeviceList(a, b) {
  const set = new Set();
  if (Array.isArray(a)) a.forEach((x) => x && set.add(String(x)));
  if (Array.isArray(b)) b.forEach((x) => x && set.add(String(x)));
  return Array.from(set).slice(-40);
}

// Valida que un código faltante parezca un chip IC real (evita ruido como "HOLA" o "1234")
export function isValidMissingChipCandidate(rawCode) {
  const code = normalizeCode(rawCode);
  if (!code || code.length < 4 || code.length > 24) return false;
  if (!/^[A-Z0-9-]+$/.test(code)) return false;
  const hasLetter = /[A-Z]/.test(code);
  const hasDigit = /[0-9]/.test(code);
  if (!hasLetter || !hasDigit) return false;
  // Evitar palabras repetitivas (ej. AAAA1)
  if (/^(.)\1{3,}/.test(code)) return false;
  return true;
}

function applySingleEventToState(state, ev) {
  if (!ev || typeof ev !== 'object' || !ev.id || !ev.c) return false;
  if (state.seenIds.includes(ev.id)) return false;

  const code = normalizeCode(ev.c);
  if (!code || code.length < 3) return false;

  const ts = Number(ev.ts) || Date.now();
  const dev = ev.d ? String(ev.d).slice(0, 16) : '';

  if (ev.t === 'h' && ev.s) {
    const prev = state.chips[code] || {
      code,
      storage: String(ev.s).toUpperCase().trim(),
      manufacturer: ev.m || 'Memoria IC',
      type: ev.y || 'IC',
      count: 0,
      devices: [],
      lastAt: ts,
    };
    state.chips[code] = {
      ...prev,
      storage: String(ev.s).toUpperCase().trim() || prev.storage,
      manufacturer: ev.m || prev.manufacturer,
      type: ev.y || prev.type,
      count: (prev.count || 0) + 1,
      devices: mergeDeviceList(prev.devices, dev ? [dev] : []),
      lastAt: Math.max(prev.lastAt || 0, ts),
    };
    state.seenIds.push(ev.id);
    state.updatedAt = new Date().toISOString();
    return true;
  }

  if (ev.t === 'm' && isValidMissingChipCandidate(code)) {
    const prev = state.missing[code] || {
      code,
      count: 0,
      devices: [],
      lastAt: ts,
    };
    state.missing[code] = {
      ...prev,
      count: (prev.count || 0) + 1,
      devices: mergeDeviceList(prev.devices, dev ? [dev] : []),
      lastAt: Math.max(prev.lastAt || 0, ts),
    };
    state.seenIds.push(ev.id);
    state.updatedAt = new Date().toISOString();
    return true;
  }

  return false;
}

function mergeSnapshotIntoState(state, snap) {
  if (!snap || typeof snap !== 'object') return false;
  let changed = false;

  if (snap.chips && typeof snap.chips === 'object') {
    for (const [rawKey, remote] of Object.entries(snap.chips)) {
      const code = normalizeCode(remote?.code || rawKey);
      if (!code || !remote?.storage) continue;
      const local = state.chips[code];
      const remoteCount = Number(remote.count) || 0;
      const localCount = Number(local?.count) || 0;
      const mergedDevices = mergeDeviceList(local?.devices, remote.devices);
      const nextCount = Math.max(localCount, remoteCount);

      if (!local || nextCount > localCount || mergedDevices.length > (local.devices?.length || 0)) {
        state.chips[code] = {
          code,
          storage: remote.storage || local?.storage || '64GB',
          manufacturer: remote.manufacturer || local?.manufacturer || 'Memoria IC',
          type: remote.type || local?.type || 'IC',
          count: nextCount,
          devices: mergedDevices,
          lastAt: Math.max(Number(local?.lastAt) || 0, Number(remote.lastAt) || 0),
        };
        changed = true;
      }
    }
  }

  if (snap.missing && typeof snap.missing === 'object') {
    for (const [rawKey, remote] of Object.entries(snap.missing)) {
      const code = normalizeCode(remote?.code || rawKey);
      if (!isValidMissingChipCandidate(code)) continue;
      const local = state.missing[code];
      const remoteCount = Number(remote.count) || 0;
      const localCount = Number(local?.count) || 0;
      const mergedDevices = mergeDeviceList(local?.devices, remote.devices);
      const nextCount = Math.max(localCount, remoteCount);

      if (!local || nextCount > localCount || mergedDevices.length > (local.devices?.length || 0)) {
        state.missing[code] = {
          code,
          count: nextCount,
          devices: mergedDevices,
          lastAt: Math.max(Number(local?.lastAt) || 0, Number(remote.lastAt) || 0),
        };
        changed = true;
      }
    }
  }

  if (Array.isArray(snap.seenIds)) {
    const seenSet = new Set(state.seenIds);
    for (const id of snap.seenIds) {
      if (id && !seenSet.has(id)) {
        seenSet.add(id);
        state.seenIds.push(id);
      }
    }
  }

  if (changed) {
    state.updatedAt = new Date().toISOString();
  }
  return changed;
}

function getPendingEvents() {
  const list = safeGetStorage(STORAGE_PENDING_KEY, []);
  return Array.isArray(list) ? list : [];
}

function savePendingEvents(list) {
  safeSetStorage(STORAGE_PENDING_KEY, Array.isArray(list) ? list.slice(-40) : []);
}

async function postRawToTrendsChannel(bodyText) {
  if (typeof fetch !== 'function') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;
  try {
    const res = await fetch(TRENDS_BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: bodyText,
      signal: controller ? controller.signal : undefined,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function flushPendingTrendEvents() {
  const queue = getPendingEvents();
  if (queue.length === 0) return 0;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;

  const remaining = [];
  let sent = 0;
  for (const ev of queue) {
    const ok = await postRawToTrendsChannel(`EV:${JSON.stringify(ev)}`);
    if (ok) {
      sent++;
    } else {
      remaining.push(ev);
      break; // Si falló red, reintentar después
    }
  }
  const unsentTail = queue.slice(sent + remaining.length);
  savePendingEvents([...remaining, ...unsentTail]);
  return sent;
}

function buildCompactSnapshotForNetwork(state) {
  const topChips = pruneMapByCount(state.chips, 45);
  const topMissing = pruneMapByCount(state.missing, 30);
  return {
    v: 1,
    ts: Date.now(),
    chips: Object.fromEntries(
      Object.entries(topChips).map(([k, v]) => [
        k,
        {
          code: v.code,
          storage: v.storage,
          manufacturer: v.manufacturer,
          type: v.type,
          count: v.count,
          devices: (v.devices || []).slice(-12),
          lastAt: v.lastAt,
        },
      ])
    ),
    missing: Object.fromEntries(
      Object.entries(topMissing).map(([k, v]) => [
        k,
        {
          code: v.code,
          count: v.count,
          devices: (v.devices || []).slice(-12),
          lastAt: v.lastAt,
        },
      ])
    ),
    seenIds: (state.seenIds || []).slice(-120),
  };
}

// Reporta una búsqueda exitosa de chip conocido a toda la red
export async function reportGlobalChipHit(chip) {
  if (!chip || !chip.code || !chip.storage || chip.isPureDram) return false;
  const code = normalizeCode(chip.code);
  if (!code || code.length < 3) return false;

  const coolKey = `h:${code}`;
  const now = Date.now();
  if (now - (lastReportedMap.get(coolKey) || 0) < HIT_COOLDOWN_MS) {
    return false;
  }
  lastReportedMap.set(coolKey, now);

  const devId = getAnonDeviceId();
  const ev = {
    id: `${devId}_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    t: 'h',
    c: code,
    s: String(chip.storage).toUpperCase().trim(),
    m: String(chip.manufacturer || chip.brand || 'Memoria IC').slice(0, 28),
    y: String(chip.type || 'IC').slice(0, 16),
    d: devId,
    ts: now,
  };

  // Actualizar estado local inmediatamente
  const state = getGlobalTrendsState();
  applySingleEventToState(state, ev);
  saveGlobalTrendsState(state);

  const ok = await postRawToTrendsChannel(`EV:${JSON.stringify(ev)}`);
  if (!ok) {
    const pending = getPendingEvents();
    pending.push(ev);
    savePendingEvents(pending);
  }
  return true;
}

// Reporta un código válido buscado que NO existe aún en la base
export async function reportGlobalMissingCode(rawCode) {
  const code = normalizeCode(rawCode);
  if (!isValidMissingChipCandidate(code)) return false;

  const coolKey = `m:${code}`;
  const now = Date.now();
  if (now - (lastReportedMap.get(coolKey) || 0) < MISS_COOLDOWN_MS) {
    return false;
  }
  lastReportedMap.set(coolKey, now);

  const devId = getAnonDeviceId();
  const ev = {
    id: `${devId}_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    t: 'm',
    c: code,
    d: devId,
    ts: now,
  };

  const state = getGlobalTrendsState();
  applySingleEventToState(state, ev);
  saveGlobalTrendsState(state);

  const ok = await postRawToTrendsChannel(`EV:${JSON.stringify(ev)}`);
  if (!ok) {
    const pending = getPendingEvents();
    pending.push(ev);
    savePendingEvents(pending);
  }
  return true;
}

// Descarga y fusiona las búsquedas globales de todos los dispositivos
export async function pullGlobalTrends() {
  if (typeof fetch !== 'function') return { ok: false, changed: false };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, offline: true, changed: false };
  }

  // Intentar enviar primero cualquier evento pendiente offline
  await flushPendingTrendEvents().catch(() => {});

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 7000) : null;

  try {
    const res = await fetch(`${TRENDS_BASE_URL}/json?poll=1&since=all`, {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) return { ok: false, changed: false };

    const text = await res.text();
    const state = getGlobalTrendsState();
    let changed = false;
    let newestRemoteSnapTs = 0;

    if (text && text.trim()) {
      const lines = text.trim().split(/\r?\n/).filter(Boolean);
      const pendingEvents = [];

      for (const line of lines) {
        try {
          const envelope = JSON.parse(line);
          if (!envelope || envelope.event !== 'message' || typeof envelope.message !== 'string') {
            continue;
          }
          const msg = envelope.message;
          if (msg.startsWith('SNAP:')) {
            const snap = JSON.parse(msg.slice(5));
            if (snap && Number(snap.ts) > newestRemoteSnapTs) {
              newestRemoteSnapTs = Number(snap.ts);
            }
            if (mergeSnapshotIntoState(state, snap)) changed = true;
          } else if (msg.startsWith('EV:')) {
            pendingEvents.push(JSON.parse(msg.slice(3)));
          }
        } catch {
          // ignorar línea inválida
        }
      }

      // Aplicar eventos individuales después de las instantáneas (deduplicados por seenIds)
      for (const ev of pendingEvents) {
        if (applySingleEventToState(state, ev)) changed = true;
      }
    }

    lastRemoteSnapAtMs = Math.max(lastRemoteSnapAtMs, newestRemoteSnapTs);
    const saved = saveGlobalTrendsState(state);

    // Auto-refrescar instantánea acumulada si la última en la nube tiene > 3 horas y hay datos
    const hasData =
      Object.keys(saved.chips || {}).length > 0 || Object.keys(saved.missing || {}).length > 0;
    const now = Date.now();
    if (
      hasData &&
      now - lastRemoteSnapAtMs > SNAPSHOT_REFRESH_MS &&
      now - lastSnapPublishMs > 10 * 60 * 1000
    ) {
      lastSnapPublishMs = now;
      const compactSnap = buildCompactSnapshotForNetwork(saved);
      postRawToTrendsChannel(`SNAP:${JSON.stringify(compactSnap)}`).catch(() => {});
    }

    return {
      ok: true,
      changed,
      totalChipsTracked: Object.keys(saved.chips || {}).length,
      totalMissingTracked: Object.keys(saved.missing || {}).length,
    };
  } catch {
    return { ok: false, changed: false };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Suscripción en vivo (SSE) a búsquedas de otros equipos
export function subscribeToGlobalTrendsRealtime(onTrendsUpdated) {
  if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
    return () => {};
  }

  let es = null;
  let reconnectTimer = null;
  let closed = false;

  function connect() {
    if (closed) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      es = new EventSource(`${TRENDS_BASE_URL}/sse`);
      es.onmessage = (event) => {
        try {
          const envelope = JSON.parse(event.data);
          if (!envelope || envelope.event !== 'message' || typeof envelope.message !== 'string') {
            return;
          }
          const msg = envelope.message;
          const state = getGlobalTrendsState();
          let changed = false;
          if (msg.startsWith('SNAP:')) {
            const snap = JSON.parse(msg.slice(5));
            if (snap?.ts) lastRemoteSnapAtMs = Math.max(lastRemoteSnapAtMs, Number(snap.ts));
            changed = mergeSnapshotIntoState(state, snap);
          } else if (msg.startsWith('EV:')) {
            changed = applySingleEventToState(state, JSON.parse(msg.slice(3)));
          }
          if (changed) {
            saveGlobalTrendsState(state);
            onTrendsUpdated?.();
          }
        } catch {
          // ignore
        }
      };
      es.onerror = () => {
        if (es) {
          try {
            es.close();
          } catch {}
          es = null;
        }
        if (!closed) {
          reconnectTimer = setTimeout(connect, 18000);
        }
      };
    } catch {
      // ignore
    }
  }

  connect();

  return () => {
    closed = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (es) {
      try {
        es.close();
      } catch {}
      es = null;
    }
  };
}

// Retorna los códigos más buscados globalmente que AÚN NO están registrados en la base
export function getGlobalMissingDemandedCodes(decodeCheckFn, limit = 12) {
  const state = getGlobalTrendsState();
  const list = Object.values(state.missing || {})
    .filter((item) => {
      if (!item || !item.code || (item.count || 0) <= 0) return false;
      if (!isValidMissingChipCandidate(item.code)) return false;
      // Si ya fue agregado a la base, desaparece automáticamente de la lista de faltantes
      if (typeof decodeCheckFn === 'function') {
        try {
          const decoded = decodeCheckFn(item.code);
          if (decoded && decoded.storage) return false;
        } catch {
          // ignore
        }
      }
      return true;
    })
    .map((item) => ({
      code: item.code,
      count: Number(item.count) || 1,
      deviceCount: Math.max(1, Array.isArray(item.devices) ? item.devices.length : 1),
      lastAt: Number(item.lastAt) || 0,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (b.deviceCount !== a.deviceCount) return b.deviceCount - a.deviceCount;
      return b.lastAt - a.lastAt;
    });

  return list.slice(0, limit);
}

// Retorna mapa rápido de conteos globales para fusionar en getMostSearchedChips y prefijos
export function getGlobalChipCountsMap() {
  const state = getGlobalTrendsState();
  return state.chips || {};
}
