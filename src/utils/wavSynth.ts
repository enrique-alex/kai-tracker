import type { SoundProfile } from '../types/workout';

export type SynthEvent = 'timerEnd' | 'tick' | 'tickFinal' | 'validate' | 'sessionComplete';

const SAMPLE_RATE = 22050;
const TWO_PI = Math.PI * 2;

function createPrng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function encodeStereoWav(left: Float32Array, right: Float32Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const numSamples = left.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM linear
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, Math.round(l * 32767), true);
    view.setInt16(offset + 2, Math.round(r * 32767), true);
    offset += 4;
  }

  return new Uint8Array(buffer);
}

function normalizeStereo(left: Float32Array, right: Float32Array, targetPeak = 0.88): void {
  let peak = 0;
  for (let i = 0; i < left.length; i++) {
    const al = Math.abs(left[i]);
    const ar = Math.abs(right[i]);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
  }
  if (peak <= 0.0001) return;
  const gain = targetPeak / peak;
  for (let i = 0; i < left.length; i++) {
    left[i] *= gain;
    right[i] *= gain;
  }
}

function softSat(x: number, drive = 1.4): number {
  return Math.tanh(x * drive) / Math.tanh(drive);
}

function addStereo(
  left: Float32Array,
  right: Float32Array,
  idx: number,
  sample: number,
  pan = 0
): void {
  if (idx < 0 || idx >= left.length) return;
  const p = Math.max(-1, Math.min(1, pan));
  const gl = Math.cos(((p + 1) * Math.PI) / 4);
  const gr = Math.sin(((p + 1) * Math.PI) / 4);
  left[idx] += sample * gl;
  right[idx] += sample * gr;
}

function addTaikoHit(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  durationSec: number,
  startFreq: number,
  endFreq: number,
  amp: number,
  pan = 0,
  seed = 101
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durationSec * SAMPLE_RATE);
  const rand = createPrng(seed);
  let phase = 0;
  let noiseLP = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const sweepEnv = Math.exp(-t * 14);
    const freq = endFreq + (startFreq - endFreq) * sweepEnv;
    phase += (TWO_PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase) + 0.35 * Math.sin(phase * 1.61) * Math.exp(-t * 10);
    const bodyEnv = Math.min(1, t / 0.004) * Math.exp(-t * 4.2);

    const rawNoise = rand() * 2 - 1;
    noiseLP = noiseLP * 0.72 + rawNoise * 0.28;
    const hitNoise = noiseLP * Math.exp(-t * 48) * 0.85;

    const sample = softSat((body * bodyEnv + hitNoise) * amp, 1.55);
    addStereo(left, right, start + i, sample, pan);
  }
}

function addHyoshigi(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  baseFreq: number,
  amp: number,
  pan = 0,
  seed = 202
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.11 * SAMPLE_RATE);
  const rand = createPrng(seed);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.0018) * Math.exp(-t * 52);
    const wood =
      Math.sin(TWO_PI * baseFreq * t) * 0.7 +
      Math.sin(TWO_PI * baseFreq * 1.54 * t) * 0.45 +
      Math.sin(TWO_PI * baseFreq * 2.31 * t) * 0.25 +
      (rand() * 2 - 1) * 0.22 * Math.exp(-t * 120);
    addStereo(left, right, start + i, wood * env * amp, pan);
  }
}

function addGongTone(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  durationSec: number,
  baseFreq: number,
  amp: number
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durationSec * SAMPLE_RATE);
  const partials: Array<[number, number, number]> = [
    [1.0, 1.0, 1.6],
    [1.5, 0.55, 2.0],
    [2.0, 0.48, 2.4],
    [2.63, 0.34, 3.1],
    [3.77, 0.2, 4.0],
  ];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.025);
    const shimmer = 1 + 0.08 * Math.sin(TWO_PI * 5.2 * t);
    let sampleL = 0;
    let sampleR = 0;
    for (let p = 0; p < partials.length; p++) {
      const [ratio, gain, decay] = partials[p];
      const env = Math.exp(-t * decay);
      const detune = (p % 2 === 0 ? 1 : -1) * 0.75;
      sampleL += Math.sin(TWO_PI * (baseFreq * ratio + detune) * t) * gain * env;
      sampleR += Math.sin(TWO_PI * (baseFreq * ratio - detune) * t) * gain * env;
    }
    const idx = start + i;
    if (idx < left.length) {
      left[idx] += sampleL * attack * shimmer * amp;
      right[idx] += sampleR * attack * shimmer * amp;
    }
  }
}

function addBrassVoice(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  durationSec: number,
  freq: number,
  amp: number,
  pan = 0,
  brightness = 6
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durationSec * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const normT = t / durationSec;
    const env =
      Math.min(1, t / 0.045) *
      (normT > 0.72 ? Math.max(0, 1 - (normT - 0.72) / 0.28) : 1) *
      Math.exp(-t * 0.75);
    const vib = 1 + 0.0025 * Math.sin(TWO_PI * 5.5 * t) * Math.min(1, t / 0.25);
    let sum = 0;
    const harmonics = Math.max(2, brightness);
    for (let h = 1; h <= harmonics; h++) {
      const cutoff = 1 / Math.pow(h, 0.92 + Math.min(1.1, t * 1.1));
      sum += Math.sin(TWO_PI * freq * h * vib * t) * cutoff;
    }
    const sample = softSat(sum * env * amp * 0.55, 1.35);
    addStereo(left, right, start + i, sample, pan);
  }
}

function addBellTone(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  durationSec: number,
  freq: number,
  amp: number,
  pan = 0
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durationSec * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 3.4);
    const s =
      Math.sin(TWO_PI * freq * t) * 0.75 +
      Math.sin(TWO_PI * freq * 2.0 * t) * 0.28 * Math.exp(-t * 2.5) +
      Math.sin(TWO_PI * freq * 3.01 * t) * 0.14 * Math.exp(-t * 5.0);
    addStereo(left, right, start + i, s * env * amp, pan);
  }
}

function addBassDrop(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  durationSec: number,
  startFreq: number,
  endFreq: number,
  amp: number
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durationSec * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = endFreq + (startFreq - endFreq) * Math.exp(-t * 6.5);
    phase += (TWO_PI * freq) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 2.8);
    const sample = softSat((Math.sin(phase) + 0.28 * Math.sin(phase * 2)) * env * amp, 1.45);
    addStereo(left, right, start + i, sample, 0);
  }
}

function addCrispClick(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  amp: number,
  freq = 3200,
  seed = 777
): void {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.055 * SAMPLE_RATE);
  const rand = createPrng(seed);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 95);
    const s = (Math.sin(TWO_PI * freq * t) * 0.55 + (rand() * 2 - 1) * 0.45) * env * amp;
    addStereo(left, right, start + i, s, 0);
  }
}

function allocStereo(durationSec: number): [Float32Array, Float32Array] {
  const len = Math.floor(durationSec * SAMPLE_RATE);
  return [new Float32Array(len), new Float32Array(len)];
}

export function buildSilentWavBytes(): Uint8Array {
  const [l, r] = allocStereo(0.03);
  return encodeStereoWav(l, r);
}

export function synthesizeClipWav(profile: SoundProfile, event: SynthEvent): Uint8Array {
  // DOJO (Baki / Vagabond — Taiko, Hyōshigi & bronze temple gong)
  if (profile === 'dojo') {
    if (event === 'timerEnd') {
      const [l, r] = allocStereo(2.05);
      addHyoshigi(l, r, 0.0, 1420, 0.65, -0.35, 11);
      addHyoshigi(l, r, 0.14, 1680, 0.72, 0.35, 12);
      addTaikoHit(l, r, 0.24, 1.15, 108, 46, 0.95, 0, 13);
      addGongTone(l, r, 0.24, 1.78, 146.83, 0.42); // D3 dark bronze gong
      addBellTone(l, r, 0.24, 1.2, 587.33, 0.22, 0.1);
      normalizeStereo(l, r, 0.88);
      return encodeStereoWav(l, r);
    }
    if (event === 'tick' || event === 'tickFinal') {
      const [l, r] = allocStereo(0.15);
      const isFinal = event === 'tickFinal';
      addHyoshigi(l, r, 0, isFinal ? 1520 : 1180, isFinal ? 0.9 : 0.72, 0, isFinal ? 22 : 21);
      addTaikoHit(l, r, 0, 0.14, isFinal ? 140 : 115, 58, isFinal ? 0.45 : 0.3, 0, 23);
      normalizeStereo(l, r, isFinal ? 0.86 : 0.72);
      return encodeStereoWav(l, r);
    }
    if (event === 'validate') {
      const [l, r] = allocStereo(0.32);
      addCrispClick(l, r, 0, 0.45, 2900, 31);
      addBellTone(l, r, 0.01, 0.29, 293.66, 0.55, -0.15);
      addBellTone(l, r, 0.055, 0.25, 440, 0.48, 0.15);
      normalizeStereo(l, r, 0.8);
      return encodeStereoWav(l, r);
    }
    // sessionComplete: Hirajōshi / Yo ascending motif over Taiko & gong
    const [l, r] = allocStereo(2.4);
    addTaikoHit(l, r, 0, 1.2, 102, 44, 0.85, 0, 41);
    addGongTone(l, r, 0.38, 1.95, 146.83, 0.32);
    const notes: Array<[number, number, number]> = [
      [0.0, 293.66, -0.25], // D4
      [0.18, 329.63, 0.1], // E4
      [0.36, 440.0, -0.15], // A4
      [0.56, 587.33, 0.2], // D5
    ];
    notes.forEach(([t, f, pan]) => addBellTone(l, r, t, 1.5, f, 0.48, pan));
    normalizeStereo(l, r, 0.88);
    return encodeStereoWav(l, r);
  }

  // STUDIO / ÉVEIL (Dark Seinen — JJK / Bleach / Solo Leveling vibe)
  if (profile === 'studio') {
    if (event === 'timerEnd') {
      const [l, r] = allocStereo(2.15);
      addBassDrop(l, r, 0, 1.35, 122, 41, 0.95);
      addBrassVoice(l, r, 0.02, 1.6, 110.0, 0.72, -0.35, 7); // A2
      addBrassVoice(l, r, 0.02, 1.6, 164.81, 0.62, 0.35, 6); // E3
      addBrassVoice(l, r, 0.12, 1.55, 220.0, 0.52, 0.0, 7); // A3
      addBellTone(l, r, 0.16, 1.85, 880.0, 0.26, -0.2); // A5
      addBellTone(l, r, 0.24, 1.8, 1318.51, 0.24, 0.22); // E6
      normalizeStereo(l, r, 0.88);
      return encodeStereoWav(l, r);
    }
    if (event === 'tick' || event === 'tickFinal') {
      const [l, r] = allocStereo(0.15);
      const isFinal = event === 'tickFinal';
      addBassDrop(l, r, 0, 0.13, isFinal ? 190 : 140, 56, 0.65);
      addBellTone(l, r, 0, 0.14, isFinal ? 784 : 523.25, 0.65, 0);
      normalizeStereo(l, r, isFinal ? 0.86 : 0.7);
      return encodeStereoWav(l, r);
    }
    if (event === 'validate') {
      const [l, r] = allocStereo(0.28);
      addBrassVoice(l, r, 0, 0.22, 220, 0.55, -0.2, 4);
      addBellTone(l, r, 0.02, 0.25, 659.25, 0.55, 0.2);
      normalizeStereo(l, r, 0.8);
      return encodeStereoWav(l, r);
    }
    // sessionComplete: dramatic minor-to-fifth awakening chord rise
    const [l, r] = allocStereo(2.4);
    addBassDrop(l, r, 0, 1.5, 118, 41, 0.8);
    addBrassVoice(l, r, 0.0, 0.8, 220.0, 0.48, -0.3, 6);
    addBrassVoice(l, r, 0.22, 0.85, 261.63, 0.48, 0.25, 6);
    addBrassVoice(l, r, 0.44, 1.0, 329.63, 0.52, -0.2, 6);
    addBrassVoice(l, r, 0.66, 1.65, 440.0, 0.62, 0.0, 8);
    addBellTone(l, r, 0.66, 1.65, 880.0, 0.34, 0.2);
    normalizeStereo(l, r, 0.88);
    return encodeStereoWav(l, r);
  }

  // TACTICAL / SHŌNEN (Hajime no Ippo / Haikyuu / DBZ energy)
  if (event === 'timerEnd') {
    const [l, r] = allocStereo(1.9);
    addTaikoHit(l, r, 0, 0.65, 130, 52, 0.82, 0, 91);
    addBrassVoice(l, r, 0.0, 0.45, 329.63, 0.68, -0.25, 7); // E4
    addBrassVoice(l, r, 0.0, 0.45, 493.88, 0.55, 0.25, 7); // B4
    addBrassVoice(l, r, 0.22, 0.6, 415.3, 0.62, -0.2, 7); // G#4
    addBrassVoice(l, r, 0.42, 1.35, 659.25, 0.72, 0.0, 8); // E5 power resolve
    addBellTone(l, r, 0.42, 1.35, 987.77, 0.32, 0.25); // B5
    addTaikoHit(l, r, 0.42, 0.85, 120, 48, 0.7, 0, 92);
    normalizeStereo(l, r, 0.88);
    return encodeStereoWav(l, r);
  }
  if (event === 'tick' || event === 'tickFinal') {
    const [l, r] = allocStereo(0.14);
    const isFinal = event === 'tickFinal';
    addCrispClick(l, r, 0, 0.5, isFinal ? 3600 : 2800, 95);
    addBellTone(l, r, 0, 0.13, isFinal ? 1318.51 : 880, 0.75, 0);
    normalizeStereo(l, r, isFinal ? 0.88 : 0.72);
    return encodeStereoWav(l, r);
  }
  if (event === 'validate') {
    const [l, r] = allocStereo(0.24);
    addBellTone(l, r, 0, 0.18, 659.25, 0.58, -0.2);
    addBellTone(l, r, 0.055, 0.18, 987.77, 0.65, 0.2);
    normalizeStereo(l, r, 0.82);
    return encodeStereoWav(l, r);
  }
  // sessionComplete: triumphant 4-note brass fanfare
  const [l, r] = allocStereo(2.2);
  addTaikoHit(l, r, 0, 0.65, 128, 52, 0.72, 0, 99);
  addBrassVoice(l, r, 0.0, 0.4, 329.63, 0.58, -0.25, 7);
  addBrassVoice(l, r, 0.18, 0.4, 415.3, 0.58, 0.2, 7);
  addBrassVoice(l, r, 0.36, 0.45, 493.88, 0.62, -0.15, 7);
  addBrassVoice(l, r, 0.56, 1.55, 659.25, 0.75, 0.0, 8);
  addBellTone(l, r, 0.56, 1.55, 1318.51, 0.28, 0.2);
  addTaikoHit(l, r, 0.56, 0.9, 120, 46, 0.75, 0, 100);
  normalizeStereo(l, r, 0.88);
  return encodeStereoWav(l, r);
}

export function wavBytesToDataUrl(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

const urlCache = new Map<string, string>();
let silentUrlCache: string | null = null;

export function getSilentWavUrl(): string {
  if (silentUrlCache) return silentUrlCache;
  const bytes = buildSilentWavBytes();
  silentUrlCache = bytesToPlayableUrl(bytes);
  return silentUrlCache;
}

function bytesToPlayableUrl(bytes: Uint8Array): string {
  if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    return URL.createObjectURL(new Blob([ab], { type: 'audio/wav' }));
  }
  return wavBytesToDataUrl(bytes);
}

export function getSynthClipUrl(profile: SoundProfile, event: SynthEvent): string {
  const key = `${profile}:${event}`;
  const cached = urlCache.get(key);
  if (cached) return cached;
  const bytes = synthesizeClipWav(profile, event);
  const url = bytesToPlayableUrl(bytes);
  urlCache.set(key, url);
  return url;
}
