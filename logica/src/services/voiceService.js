// Servicio de Voz en Español (TTS) y Sonido de Confirmación para Eco Lógica García
// Optimizado para iOS Safari/PWA, Android Chrome/PWA y Escritorio.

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

function formatCapacityForSpeech(cap) {
  if (!cap) return '';
  const s = String(cap).toUpperCase().trim();
  if (s.endsWith('TB')) {
    const n = s.replace('TB', '').trim();
    return n === '1' ? '1 Terabyte' : `${n} Terabytes`;
  }
  if (s.endsWith('GB')) {
    const n = s.replace('GB', '').trim();
    return `${n} Gigas`;
  }
  if (s.endsWith('MB')) {
    const n = s.replace('MB', '').trim();
    return `${n} Megabytes`;
  }
  return s;
}

function formatChipTypeForSpeech(rawType) {
  if (!rawType) return '';
  const t = String(rawType).toUpperCase().trim();
  if (t.includes('UMCP')) return 'tipo U M C P';
  if (t.includes('EMCP')) return 'tipo E M C P';
  if (t.includes('EMMC')) return 'tipo E M M C';
  if (t.includes('UFS')) return 'tipo U F S';
  if (t.includes('NVME') || t.includes('NAND')) return 'tipo NAND';
  if (t.includes('LPDDR') || t.includes('DRAM')) return 'solo RAM';
  return `tipo ${rawType}`;
}

function resolveBoxTierSpeech(chip) {
  const typeStr = String(chip?.type || '').toUpperCase();
  const techStr = String(chip?.tech || '').toUpperCase();
  const mfg = String(chip?.manufacturer || chip?.brand || '').toUpperCase();
  if (mfg.includes('APPLE') || mfg.includes('IPHONE') || typeStr.includes('NVME') || techStr.includes('PCIE')) {
    return 'caja iPhone';
  }
  if (typeStr.includes('UMCP') || typeStr.includes('UFS') || techStr.includes('UFS') || techStr.includes('UMCP')) {
    return 'caja UFS';
  }
  return 'caja eMMC';
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakChipResult(chip, enabled = true) {
  if (!enabled || !chip || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    const synth = window.speechSynthesis;
    if (synth.paused) {
      synth.resume();
    }
    synth.cancel();

    const storageText = formatCapacityForSpeech(chip.storage || chip.capacity);
    const typeText = formatChipTypeForSpeech(chip.type);

    // Dicta únicamente almacenamiento y tipo de chip (sin mencionar RAM)
    const phrase = [storageText, typeText].filter(Boolean).join(', ');
    if (!phrase) return;

    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = 'es-MX';
    utter.rate = 1.1;
    utter.pitch = 1.0;

    const voices = loadVoicesSafe();
    const esVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase().includes('es-mx')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es'));
    if (esVoice) {
      utter.voice = esVoice;
    }

    synth.speak(utter);
  } catch (e) {
    console.warn('[Detector IC] Error en síntesis de voz:', e);
  }
}
