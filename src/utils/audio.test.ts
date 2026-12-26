import { describe, expect, it } from 'vitest';
import {
  clearCustomAudioSlot,
  hasCustomAudioSlot,
  hydrateCustomAudio,
  playCountdownTick,
  playSessionCompleteSound,
  playTimerFinishedChime,
  playTimerFinishedSound,
  playValidationSound,
  previewCustomAudio,
  previewSoundProfile,
  shouldEmitCountdownTick,
  stopActiveAudio,
  triggerHapticTap,
  unlockAudio,
} from './audio';
import {
  getNotificationStatus,
  requestNotificationPermission,
  sendTimerFinishedNotification,
} from './notifications';
import { isWakeLockSupported } from './wakeLock';

describe('Audio, Countdown, Custom OST, Notifications & Wake Lock Guards', () => {
  it('emits 3-2-1 countdown ticks once per second only inside [1..3]', () => {
    expect(shouldEmitCountdownTick(4, null)).toBe(false);
    expect(shouldEmitCountdownTick(3, null)).toBe(true);
    expect(shouldEmitCountdownTick(3, 3)).toBe(false);
    expect(shouldEmitCountdownTick(2, 3)).toBe(true);
    expect(shouldEmitCountdownTick(2, 2)).toBe(false);
    expect(shouldEmitCountdownTick(1, 2)).toBe(true);
    expect(shouldEmitCountdownTick(1, 1)).toBe(false);
    expect(shouldEmitCountdownTick(0, 1)).toBe(false);
    expect(shouldEmitCountdownTick(-1, null)).toBe(false);
  });

  it('degrades gracefully without throwing when browser audio / IndexedDB APIs are absent', async () => {
    await expect(hydrateCustomAudio()).resolves.toBeUndefined();
    expect(hasCustomAudioSlot('timerEnd')).toBe(false);
    expect(previewCustomAudio('timerEnd', 0, 10)).toBe(false);
    expect(() => clearCustomAudioSlot('timerEnd')).not.toThrow();
    expect(() => stopActiveAudio()).not.toThrow();
    expect(() => unlockAudio()).not.toThrow();
    expect(() => triggerHapticTap()).not.toThrow();
    expect(() => playTimerFinishedChime()).not.toThrow();

    (['dojo', 'studio', 'tactical'] as const).forEach((profile) => {
      expect(() => previewSoundProfile(profile)).not.toThrow();
      expect(() =>
        playTimerFinishedSound({
          soundEnabled: true,
          soundProfile: profile,
          customTimerStartSec: 0,
          customTimerDurationSec: 10,
        })
      ).not.toThrow();
      expect(() =>
        playTimerFinishedSound({
          soundEnabled: false,
          soundProfile: profile,
          customTimerStartSec: 0,
          customTimerDurationSec: 10,
        })
      ).not.toThrow();
      expect(() =>
        playCountdownTick({ soundEnabled: true, soundProfile: profile, countdownTicks: true }, 2)
      ).not.toThrow();
      expect(() =>
        playValidationSound({ soundEnabled: true, soundProfile: profile, actionSounds: true })
      ).not.toThrow();
      expect(() =>
        playSessionCompleteSound({
          soundEnabled: true,
          soundProfile: profile,
          actionSounds: true,
          customTimerStartSec: 0,
          customTimerDurationSec: 10,
        })
      ).not.toThrow();
    });
  });

  it('returns unsupported statuses cleanly for Notifications and Wake Lock outside browser', async () => {
    expect(getNotificationStatus()).toBe('unsupported');
    await expect(requestNotificationPermission()).resolves.toBe('unsupported');
    await expect(sendTimerFinishedNotification('Test', true)).resolves.toBe(false);
    await expect(sendTimerFinishedNotification('Test', false)).resolves.toBe(false);
    expect(isWakeLockSupported()).toBe(false);
  });
});
