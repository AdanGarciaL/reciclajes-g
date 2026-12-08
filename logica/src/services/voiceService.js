// Servicio de Voz Multilingüe (TTS) y Sonido de Confirmación para Eco Lógica García
// Optimizado para iOS Safari/PWA, Android Chrome/PWA y Escritorio.
import { getLanguageMeta, resolveLangCode } from '../i18n/translations';

let audioCtx = null;
let cachedVoices = [];

function loadVoicesSafe() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (Array.isArray(list) && list.length > 0) {
      cachedVoices = list;
    }
  } catch {
    // ignore
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoicesSafe();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoicesSafe);
  } catch {
    // Safari antiguo usa onvoiceschanged
    try {
      window.speechSynthesis.onvoiceschanged = loadVoicesSafe;
    } catch {
      // ignore
    }
  }
}

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

// Emite un tono corto de confirmación al detectar un chip
export function playDetectionBeep(storageStr, enabled = true) {
  if (!enabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx || ctx.state === 'closed') return;

    const s = String(storageStr || '').toUpperCase().trim();
    const rawNum = parseInt(s.replace(/\D/g, ''), 10) || 32;
    const num = s.includes('TB') ? rawNum * 1024 : rawNum;
    const baseFreq = num >= 256 ? 880 : num >= 128 ? 740 : num >= 64 ? 660 : 520;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, ctx.currentTime + 0.09);

    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {
    // Ignorar si el navegador bloquea el audio antes de interacción
  }
}

const SPEECH_UNITS = {
  es: { tb1: '1 Terabyte', tbN: '{n} Terabytes', gb: '{n} Gigas', mb: '{n} Megabytes', typePrefix: 'tipo', ramOnly: 'solo RAM' },
  en: { tb1: '1 Terabyte', tbN: '{n} Terabytes', gb: '{n} Gigabytes', mb: '{n} Megabytes', typePrefix: 'type', ramOnly: 'RAM only' },
  hu: { tb1: '1 terabájt', tbN: '{n} terabájt', gb: '{n} gigabájt', mb: '{n} megabájt', typePrefix: 'típus', ramOnly: 'csak RAM' },
  zh: { tb1: '1 TB', tbN: '{n} TB', gb: '{n} G', mb: '{n} MB', typePrefix: '类型', ramOnly: '仅运行内存' },
  pt: { tb1: '1 Terabyte', tbN: '{n} Terabytes', gb: '{n} Gigas', mb: '{n} Megabytes', typePrefix: 'tipo', ramOnly: 'apenas RAM' },
  fr: { tb1: '1 Téraoctet', tbN: '{n} Téraoctets', gb: '{n} Gigas', mb: '{n} Mégaoctets', typePrefix: 'type', ramOnly: 'RAM uniquement' },
  de: { tb1: '1 Terabyte', tbN: '{n} Terabyte', gb: '{n} Gigabyte', mb: '{n} Megabyte', typePrefix: 'Typ', ramOnly: 'nur RAM' },
  it: { tb1: '1 Terabyte', tbN: '{n} Terabyte', gb: '{n} Giga', mb: '{n} Megabyte', typePrefix: 'tipo', ramOnly: 'solo RAM' },
  ru: { tb1: '1 терабайт', tbN: '{n} терабайт', gb: '{n} гигабайт', mb: '{n} мегабайт', typePrefix: 'тип', ramOnly: 'только RAM' },
  ja: { tb1: '1 テラバイト', tbN: '{n} テラバイト', gb: '{n} ギガバイト', mb: '{n} メガバイト', typePrefix: 'タイプ', ramOnly: 'RAMのみ' },
  ko: { tb1: '1 테라바이트', tbN: '{n} 테라바이트', gb: '{n} 기가바이트', mb: '{n} 메가바이트', typePrefix: '타입', ramOnly: 'RAM 전용' },
  pl: { tb1: '1 terabajt', tbN: '{n} terabajtów', gb: '{n} gigabajtów', mb: '{n} megabajtów', typePrefix: 'typ', ramOnly: 'tylko RAM' },
  tr: { tb1: '1 terabayt', tbN: '{n} terabayt', gb: '{n} gigabayt', mb: '{n} megabayt', typePrefix: 'tipi', ramOnly: 'sadece RAM' },
  vi: { tb1: '1 Terabyte', tbN: '{n} Terabyte', gb: '{n} Gigabyte', mb: '{n} Megabyte', typePrefix: 'loại', ramOnly: 'chỉ RAM' },
  hi: { tb1: '1 टेराबाइट', tbN: '{n} टेराबाइट', gb: '{n} गीगाबाइट', mb: '{n} मेगाबाइट', typePrefix: 'प्रकार', ramOnly: 'केवल RAM' },
};

function formatCapacityForSpeech(cap, lang = 'es') {
  if (!cap) return '';
  const u = SPEECH_UNITS[resolveLangCode(lang)] || SPEECH_UNITS.es;
  const s = String(cap).toUpperCase().trim();
  if (s.endsWith('TB')) {
    const n = s.replace('TB', '').trim();
    return n === '1' ? u.tb1 : u.tbN.replace('{n}', n);
  }
  if (s.endsWith('GB')) {
    const n = s.replace('GB', '').trim();
    return u.gb.replace('{n}', n);
  }
  if (s.endsWith('MB')) {
    const n = s.replace('MB', '').trim();
    return u.mb.replace('{n}', n);
  }
  return s;
}

function formatChipTypeForSpeech(rawType, lang = 'es') {
  if (!rawType) return '';
  const code = resolveLangCode(lang);
  const u = SPEECH_UNITS[code] || SPEECH_UNITS.es;
  const t = String(rawType).toUpperCase().trim();
  let label = rawType;
  if (t.includes('UMCP')) label = 'U M C P';
  else if (t.includes('EMCP')) label = 'E M C P';
  else if (t.includes('EMMC')) label = 'E M M C';
  else if (t.includes('UFS')) label = 'U F S';
  else if (t.includes('NVME') || t.includes('NAND')) label = 'NAND';
  else if (t.includes('LPDDR') || t.includes('DRAM')) return u.ramOnly;

  // Idiomas donde el orden natural es "<label> <sufijo>"
  if (['hu', 'tr', 'ja', 'ko', 'hi'].includes(code)) return `${label} ${u.typePrefix}`;
  return `${u.typePrefix} ${label}`;
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakChipResult(chip, enabled = true, lang = 'es') {
  if (!enabled || !chip || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    const synth = window.speechSynthesis;
    if (synth.paused) {
      synth.resume();
    }
    synth.cancel();

    const code = resolveLangCode(lang);
    const meta = getLanguageMeta(code);
    const storageText = formatCapacityForSpeech(chip.storage || chip.capacity, code);
    const typeText = formatChipTypeForSpeech(chip.type, code);

    // Dicta únicamente almacenamiento y tipo de chip (sin mencionar RAM)
    const phrase = [storageText, typeText].filter(Boolean).join(', ');
    if (!phrase) return;

    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = meta.speechLocale || 'es-MX';
    utter.rate = 1.08;
    utter.pitch = 1.0;

    const voices = loadVoicesSafe();
    const targetLocaleLower = utter.lang.toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase() === targetLocaleLower) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(`${code}-`)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(code));
    if (matchedVoice) {
      utter.voice = matchedVoice;
    }

    synth.speak(utter);
  } catch (e) {
    console.warn('[Detector IC] Error en síntesis de voz:', e);
  }
}
