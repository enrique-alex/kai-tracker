import type { AppPreferences, SoundProfile } from '../types/workout';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

/**
 * Unlocks Web Audio on iOS Safari / mobile browsers inside a synchronous user gesture.
 */
export function unlockAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
    const silentBuffer = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
    const source = ctx.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore audio restrictions in headless/unsupported contexts
  }
}

export function shouldEmitCountdownTick(
  remainingSeconds: number,
  lastTickedSecond: number | null
): boolean {
  return remainingSeconds >= 1 && remainingSeconds <= 3 && remainingSeconds !== lastTickedSecond;
}

function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration errors
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  attack = 0.012
): void {
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.03);
}

function playFinishedByProfile(profile: SoundProfile): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (profile === 'dojo') {
      // Resonant zen temple bell / singing bowl (528 Hz + natural harmonics)
      scheduleTone(ctx, 528, 0, 1.35, 0.2, 'sine', 0.01);
      scheduleTone(ctx, 1056, 0, 0.9, 0.085, 'sine', 0.008);
      scheduleTone(ctx, 792, 0.01, 1.05, 0.055, 'sine', 0.01);
      scheduleTone(ctx, 1584, 0, 0.42, 0.03, 'triangle', 0.006);
      return;
    }

    if (profile === 'studio') {
      // Warm ascending major triad chime (A5 -> C#6 -> E6)
      scheduleTone(ctx, 880, 0, 0.42, 0.16, 'sine', 0.012);
      scheduleTone(ctx, 1108.73, 0.12, 0.48, 0.16, 'sine', 0.012);
      scheduleTone(ctx, 1318.51, 0.24, 0.62, 0.18, 'sine', 0.014);
      return;
    }

    // tactical: crisp athletic double-pulse + confirmation high tone
    scheduleTone(ctx, 1046.5, 0, 0.11, 0.14, 'triangle', 0.005);
    scheduleTone(ctx, 1046.5, 0.14, 0.11, 0.14, 'triangle', 0.005);
    scheduleTone(ctx, 1396.91, 0.28, 0.24, 0.17, 'triangle', 0.005);
  } catch {
    // Ignore audio playback errors
  }
}

export function playTimerFinishedSound(
  prefs: Pick<AppPreferences, 'soundEnabled' | 'soundProfile'>
): void {
  vibrate([140, 80, 140, 80, 220]);
  if (!prefs.soundEnabled) return;
  playFinishedByProfile(prefs.soundProfile);
}

export function playTimerFinishedChime(): void {
  playTimerFinishedSound({ soundEnabled: true, soundProfile: 'dojo' });
}

export function playCountdownTick(
  prefs: Pick<AppPreferences, 'soundEnabled' | 'soundProfile' | 'countdownTicks'>,
  secondsLeft: number
): void {
  if (!prefs.soundEnabled || !prefs.countdownTicks) return;
  if (secondsLeft < 1 || secondsLeft > 3) return;
  vibrate(18);
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const isFinal = secondsLeft === 1;

    if (prefs.soundProfile === 'dojo') {
      // Soft dry wooden hyōshigi percussion clack
      const freq = isFinal ? 1480 : 1180;
      scheduleTone(ctx, freq, 0, 0.065, isFinal ? 0.13 : 0.09, 'triangle', 0.003);
      scheduleTone(ctx, freq * 1.48, 0, 0.04, 0.045, 'sine', 0.002);
      return;
    }

    if (prefs.soundProfile === 'studio') {
      scheduleTone(ctx, isFinal ? 880 : 740, 0, 0.08, isFinal ? 0.12 : 0.085, 'sine', 0.005);
      return;
    }

    scheduleTone(ctx, isFinal ? 1568 : 1320, 0, 0.055, isFinal ? 0.12 : 0.09, 'triangle', 0.003);
  } catch {
    // Ignore audio restriction
  }
}

export function playValidationSound(
  prefs: Pick<AppPreferences, 'soundEnabled' | 'soundProfile' | 'actionSounds'>
): void {
  if (!prefs.soundEnabled || !prefs.actionSounds) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (prefs.soundProfile === 'dojo') {
      scheduleTone(ctx, 440, 0, 0.11, 0.08, 'sine', 0.005);
      scheduleTone(ctx, 660, 0.04, 0.12, 0.06, 'sine', 0.005);
      return;
    }
    if (prefs.soundProfile === 'studio') {
      scheduleTone(ctx, 587.33, 0, 0.1, 0.08, 'sine', 0.006);
      scheduleTone(ctx, 880, 0.045, 0.14, 0.08, 'sine', 0.006);
      return;
    }
    scheduleTone(ctx, 784, 0, 0.06, 0.08, 'triangle', 0.003);
    scheduleTone(ctx, 1046.5, 0.05, 0.09, 0.08, 'triangle', 0.003);
  } catch {
    // Ignore audio restriction
  }
}

export function playSessionCompleteSound(
  prefs: Pick<AppPreferences, 'soundEnabled' | 'soundProfile' | 'actionSounds'>
): void {
  vibrate([100, 60, 140]);
  if (!prefs.soundEnabled || !prefs.actionSounds) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (prefs.soundProfile === 'dojo') {
      scheduleTone(ctx, 396, 0, 0.65, 0.12, 'sine', 0.01);
      scheduleTone(ctx, 528, 0.14, 0.85, 0.14, 'sine', 0.01);
      scheduleTone(ctx, 792, 0.28, 1.15, 0.15, 'sine', 0.012);
      return;
    }
    if (prefs.soundProfile === 'studio') {
      scheduleTone(ctx, 659.25, 0, 0.35, 0.12, 'sine', 0.01);
      scheduleTone(ctx, 880, 0.12, 0.42, 0.13, 'sine', 0.01);
      scheduleTone(ctx, 1318.51, 0.24, 0.6, 0.14, 'sine', 0.012);
      return;
    }
    scheduleTone(ctx, 880, 0, 0.12, 0.12, 'triangle', 0.004);
    scheduleTone(ctx, 1174.66, 0.1, 0.12, 0.12, 'triangle', 0.004);
    scheduleTone(ctx, 1567.98, 0.2, 0.32, 0.15, 'triangle', 0.005);
  } catch {
    // Ignore audio restriction
  }
}

export function previewSoundProfile(profile: SoundProfile): void {
  unlockAudio();
  vibrate(45);
  playFinishedByProfile(profile);
}

export function triggerHapticTap(): void {
  vibrate(20);
}
