import { describe, expect, it } from 'vitest';
import type { SoundProfile } from '../types/workout';
import {
  buildSilentWavBytes,
  synthesizeClipWav,
  wavBytesToDataUrl,
  type SynthEvent,
} from './wavSynth';

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + len));
}

function getPeakAmplitude(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let peak = 0;
  for (let i = 44; i + 1 < bytes.length; i += 2) {
    const val = Math.abs(view.getInt16(i, true)) / 32767;
    if (val > peak) peak = val;
  }
  return peak;
}

describe('Stereo WAV Anime Sound Synthesizer', () => {
  it('builds a valid RIFF/WAVE PCM silent blessing buffer', () => {
    const bytes = buildSilentWavBytes();
    expect(readAscii(bytes, 0, 4)).toBe('RIFF');
    expect(readAscii(bytes, 8, 4)).toBe('WAVE');
    expect(readAscii(bytes, 12, 4)).toBe('fmt ');
    expect(readAscii(bytes, 36, 4)).toBe('data');
    expect(getPeakAmplitude(bytes)).toBe(0);
    expect(wavBytesToDataUrl(bytes)).toMatch(/^data:audio\/wav;base64,/);
  });

  it('synthesizes loud, normalized stereo PCM WAV clips for all 3 profiles × 5 events', () => {
    const profiles: SoundProfile[] = ['dojo', 'studio', 'tactical'];
    const events: SynthEvent[] = ['timerEnd', 'tick', 'tickFinal', 'validate', 'sessionComplete'];

    for (const profile of profiles) {
      for (const event of events) {
        const bytes = synthesizeClipWav(profile, event);
        expect(readAscii(bytes, 0, 4)).toBe('RIFF');
        expect(readAscii(bytes, 8, 4)).toBe('WAVE');
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const channels = view.getUint16(22, true);
        const sampleRate = view.getUint32(24, true);
        expect(channels).toBe(2);
        expect(sampleRate).toBe(22050);
        expect(bytes.length).toBeGreaterThan(44 + 4000);
        expect(getPeakAmplitude(bytes)).toBeGreaterThanOrEqual(0.68);
        expect(getPeakAmplitude(bytes)).toBeLessThanOrEqual(0.95);
      }
    }
  });
});
