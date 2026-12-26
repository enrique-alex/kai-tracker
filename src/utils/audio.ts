import { loadCustomAudioClip, type CustomAudioSlot } from '../services/customAudioStore';
import type { AppPreferences, SoundProfile } from '../types/workout';
import { getSilentWavUrl, getSynthClipUrl, type SynthEvent } from './wavSynth';

let mainAudioEl: HTMLAudioElement | null = null;
let fxAudioEl: HTMLAudioElement | null = null;
const blessedElements = new WeakSet<HTMLAudioElement>();

const customUrls: Partial<Record<CustomAudioSlot, string>> = {};
let activeStopTimer: number | null = null;
let activeFadeInterval: number | null = null;
let hydrated = false;

interface NavigatorWithAudioSession extends Navigator {
  audioSession?: { type: string };
}

function configureIOSAudioSession(): void {
  try {
    if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
      const nav = navigator as NavigatorWithAudioSession;
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    }
  } catch {
    // Ignore unsupported audioSession APIs
  }
}

function getOrCreateChannel(kind: 'main' | 'fx'): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (kind === 'main') {
    if (!mainAudioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      el.setAttribute('webkit-playsinline', 'true');
      mainAudioEl = el;
    }
    return mainAudioEl;
  }
  if (!fxAudioEl) {
    const el = new Audio();
    el.preload = 'auto';
    el.setAttribute('playsinline', 'true');
    el.setAttribute('webkit-playsinline', 'true');
    fxAudioEl = el;
  }
  return fxAudioEl;
}

function clearPlaybackTimers(): void {
  if (activeStopTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeStopTimer);
    activeStopTimer = null;
  }
  if (activeFadeInterval !== null && typeof window !== 'undefined') {
    window.clearInterval(activeFadeInterval);
    activeFadeInterval = null;
  }
}

function blessElement(el: HTMLAudioElement): void {
  if (blessedElements.has(el)) return;
  try {
    el.muted = true;
    el.src = getSilentWavUrl();
    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        el.pause();
        el.currentTime = 0;
        el.muted = false;
        blessedElements.add(el);
      }).catch(() => {
        el.muted = false;
      });
    } else {
      el.muted = false;
      blessedElements.add(el);
    }
  } catch {
    el.muted = false;
  }
}

/**
 * Unlocks HTMLAudioElement channels on iOS Safari / standalone PWA (including Silent Mode via
 * audioSession="playback" + media playback category). Always call synchronously inside a tap handler.
 */
export function unlockAudio(): void {
  configureIOSAudioSession();
  const mainEl = getOrCreateChannel('main');
  const fxEl = getOrCreateChannel('fx');
  if (mainEl) blessElement(mainEl);
  if (fxEl) blessElement(fxEl);
  // Pre-generate silent URL and warm up current synth lazily without blocking gesture
  try {
    getSilentWavUrl();
  } catch {
    // ignore
  }
}

export async function hydrateCustomAudio(): Promise<void> {
  if (hydrated) return;
  hydrated = true;
  const slots: CustomAudioSlot[] = ['timerEnd', 'sessionComplete'];
  for (const slot of slots) {
    const record = await loadCustomAudioClip(slot);
    if (record?.blob) {
      setCustomAudioBlob(slot, record.blob);
    }
  }
}

export function setCustomAudioBlob(slot: CustomAudioSlot, blob: Blob): void {
  const prev = customUrls[slot];
  if (prev && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function' && prev.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(prev);
    } catch {
      // ignore
    }
  }
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    customUrls[slot] = URL.createObjectURL(blob);
  }
}

export function clearCustomAudioSlot(slot: CustomAudioSlot): void {
  const prev = customUrls[slot];
  if (prev && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function' && prev.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(prev);
    } catch {
      // ignore
    }
  }
  delete customUrls[slot];
}

export function hasCustomAudioSlot(slot: CustomAudioSlot): boolean {
  return Boolean(customUrls[slot]);
}

export function stopActiveAudio(): void {
  clearPlaybackTimers();
  try {
    if (mainAudioEl) {
      mainAudioEl.pause();
      mainAudioEl.currentTime = 0;
      mainAudioEl.volume = 1;
    }
  } catch {
    // ignore
  }
}

function playClipOnElement(
  el: HTMLAudioElement,
  url: string,
  options?: { startSec?: number; maxDurationSec?: number; volume?: number; isMain?: boolean }
): void {
  configureIOSAudioSession();
  const isMain = Boolean(options?.isMain);
  if (isMain) clearPlaybackTimers();

  try {
    el.pause();
    el.muted = false;
    const baseVolume = Math.max(0, Math.min(1, options?.volume ?? 1));
    el.volume = baseVolume;

    const startSec = Math.max(0, options?.startSec ?? 0);
    const sameSrc = el.getAttribute('data-clip-url') === url;
    if (!sameSrc) {
      el.setAttribute('data-clip-url', url);
      el.src = url;
    }

    const seekStart = () => {
      try {
        if (startSec > 0) {
          const maxSafe =
            Number.isFinite(el.duration) && el.duration > 1 ? Math.max(0, el.duration - 0.5) : startSec;
          el.currentTime = Math.min(startSec, maxSafe);
        } else {
          el.currentTime = 0;
        }
      } catch {
        // ignore seek before metadata
      }
    };

    if (startSec > 0 && el.readyState < 1) {
      el.addEventListener('loadedmetadata', seekStart, { once: true });
    } else {
      seekStart();
    }

    // Call play() directly and synchronously inside the user gesture / active channel
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          blessedElements.add(el);
        })
        .catch(() => {
          // Audio playback blocked (e.g. autoplay policy in headless / background)
        });
    } else {
      blessedElements.add(el);
    }

    if (isMain && options?.maxDurationSec && options.maxDurationSec > 0 && typeof window !== 'undefined') {
      const maxMs = options.maxDurationSec * 1000;
      const fadeLeadMs = Math.min(600, maxMs * 0.25);
      const fadeStartMs = Math.max(0, maxMs - fadeLeadMs);

      activeStopTimer = window.setTimeout(() => {
        const startFade = Date.now();
        activeFadeInterval = window.setInterval(() => {
          const progress = Math.min(1, (Date.now() - startFade) / Math.max(1, fadeLeadMs));
          try {
            el.volume = Math.max(0, baseVolume * (1 - progress));
          } catch {
            // ignore
          }
          if (progress >= 1) {
            stopActiveAudio();
          }
        }, 50);
      }, fadeStartMs);
    }
  } catch {
    // ignore media errors
  }
}

function playSynth(kind: 'main' | 'fx', profile: SoundProfile, event: SynthEvent, volume = 1): void {
  const el = getOrCreateChannel(kind);
  if (!el) return;
  try {
    const url = getSynthClipUrl(profile, event);
    playClipOnElement(el, url, { volume, isMain: kind === 'main' });
  } catch {
    // ignore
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
    // ignore vibration errors
  }
}

export function playTimerFinishedSound(
  prefs: Pick<
    AppPreferences,
    'soundEnabled' | 'soundProfile' | 'customTimerStartSec' | 'customTimerDurationSec'
  >
): void {
  vibrate([160, 80, 160, 80, 260]);
  if (!prefs.soundEnabled) return;

  const customUrl = customUrls.timerEnd;
  if (customUrl) {
    const el = getOrCreateChannel('main');
    if (el) {
      playClipOnElement(el, customUrl, {
        startSec: prefs.customTimerStartSec ?? 0,
        maxDurationSec: prefs.customTimerDurationSec ?? 10,
        volume: 1,
        isMain: true,
      });
      return;
    }
  }

  playSynth('main', prefs.soundProfile, 'timerEnd', 1);
}

export function playTimerFinishedChime(): void {
  playTimerFinishedSound({
    soundEnabled: true,
    soundProfile: 'dojo',
    customTimerStartSec: 0,
    customTimerDurationSec: 10,
  });
}

export function playCountdownTick(
  prefs: Pick<AppPreferences, 'soundEnabled' | 'soundProfile' | 'countdownTicks'>,
  secondsLeft: number
): void {
  if (!prefs.soundEnabled || !prefs.countdownTicks) return;
  if (secondsLeft < 1 || secondsLeft > 3) return;
  vibrate(18);
  playSynth('fx', prefs.soundProfile, secondsLeft === 1 ? 'tickFinal' : 'tick', 0.85);
}

export function playValidationSound(
  prefs: Pick<AppPreferences, 'soundEnabled' | 'soundProfile' | 'actionSounds'>
): void {
  if (!prefs.soundEnabled || !prefs.actionSounds) return;
  playSynth('fx', prefs.soundProfile, 'validate', 0.85);
}

export function playSessionCompleteSound(
  prefs: Pick<
    AppPreferences,
    'soundEnabled' | 'soundProfile' | 'actionSounds' | 'customTimerStartSec' | 'customTimerDurationSec'
  >
): void {
  vibrate([120, 60, 180]);
  if (!prefs.soundEnabled || !prefs.actionSounds) return;

  const customUrl = customUrls.sessionComplete;
  if (customUrl) {
    const el = getOrCreateChannel('main');
    if (el) {
      playClipOnElement(el, customUrl, {
        startSec: 0,
        maxDurationSec: prefs.customTimerDurationSec ?? 10,
        volume: 1,
        isMain: true,
      });
      return;
    }
  }

  playSynth('main', prefs.soundProfile, 'sessionComplete', 1);
}

export function previewSoundProfile(profile: SoundProfile): void {
  vibrate(40);
  playSynth('main', profile, 'timerEnd', 1);
}

export function previewCustomAudio(
  slot: CustomAudioSlot,
  startSec = 0,
  durationSec = 10
): boolean {
  const url = customUrls[slot];
  if (!url) return false;
  const el = getOrCreateChannel('main');
  if (!el) return false;
  vibrate(35);
  playClipOnElement(el, url, {
    startSec: slot === 'timerEnd' ? startSec : 0,
    maxDurationSec: durationSec,
    volume: 1,
    isMain: true,
  });
  return true;
}

export function triggerHapticTap(): void {
  vibrate(20);
}
