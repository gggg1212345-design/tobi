import type { SoundPreset } from '../types/studio';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playAlertSound(preset: SoundPreset, volumePercent = 80, customSoundUrl?: string): void {
  const vol = Math.min(1, Math.max(0, volumePercent / 100));
  if (vol <= 0.01) return;

  if (preset === 'custom' && customSoundUrl) {
    try {
      const audio = new Audio(customSoundUrl);
      audio.volume = vol;
      audio.play().catch(() => playSynthPreset('chime', vol));
      return;
    } catch {
      playSynthPreset('chime', vol);
      return;
    }
  }

  playSynthPreset(preset === 'custom' ? 'chime' : preset, vol);
}

function playSynthPreset(preset: Exclude<SoundPreset, 'custom'>, volume: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq: number, start: number, duration: number, type: OscillatorType = 'sine', gainScale = 0.25) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, volume * gainScale), now + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.02);
  };

  switch (preset) {
    case 'chime':
      playTone(587.33, 0, 0.28, 'sine', 0.25);
      playTone(880.0, 0.1, 0.4, 'sine', 0.22);
      break;
    case 'pulse':
      playTone(329.63, 0, 0.18, 'triangle', 0.28);
      playTone(493.88, 0.12, 0.22, 'triangle', 0.24);
      playTone(659.25, 0.24, 0.35, 'sine', 0.2);
      break;
    case 'subdrop':
      playTone(130.81, 0, 0.45, 'sawtooth', 0.18);
      playTone(98.0, 0.15, 0.55, 'sine', 0.32);
      break;
    case 'victory':
      playTone(523.25, 0, 0.16, 'triangle', 0.24);
      playTone(659.25, 0.13, 0.16, 'triangle', 0.24);
      playTone(783.99, 0.26, 0.18, 'triangle', 0.26);
      playTone(1046.5, 0.4, 0.45, 'sine', 0.28);
      break;
    case 'ping':
      playTone(987.77, 0, 0.14, 'sine', 0.22);
      playTone(1318.51, 0.08, 0.28, 'sine', 0.2);
      break;
    case 'fanfare':
      playTone(440, 0, 0.15, 'triangle', 0.22);
      playTone(554.37, 0.12, 0.15, 'triangle', 0.22);
      playTone(659.25, 0.24, 0.18, 'triangle', 0.25);
      playTone(880, 0.38, 0.5, 'sine', 0.28);
      break;
  }
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}

export function speakTts(
  text: string,
  options: {
    voiceName?: string;
    volume?: number;
    rate?: number;
    ignoredWords?: string[];
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  let clean = text.trim();
  if (!clean) return;

  if (options.ignoredWords && options.ignoredWords.length > 0) {
    for (const w of options.ignoredWords) {
      const trimmed = w.trim();
      if (!trimmed) continue;
      const esc = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      clean = clean.replace(new RegExp(esc, 'gi'), '');
    }
  }
  clean = clean.trim();
  if (!clean) return;

  const utterance = new SpeechSynthesisUtterance(clean);
  const voices = window.speechSynthesis.getVoices();
  if (options.voiceName) {
    const found = voices.find((v) => v.name === options.voiceName);
    if (found) utterance.voice = found;
  } else {
    const ptVoice = voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (ptVoice) utterance.voice = ptVoice;
  }

  utterance.volume = Math.min(1, Math.max(0, (options.volume ?? 85) / 100));
  utterance.rate = Math.min(2, Math.max(0.5, options.rate ?? 1));
  utterance.lang = utterance.voice?.lang || 'pt-BR';

  window.speechSynthesis.speak(utterance);
}
