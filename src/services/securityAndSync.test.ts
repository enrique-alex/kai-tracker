import { afterEach, describe, expect, it } from 'vitest';
import { validateAppsScriptUrl } from './sheetsSync';
import {
  DEFAULT_PREFERENCES,
  escapeCSVCell,
  exportWorkoutsCSV,
  getDefaultAppState,
  hasAnyLocalWorkoutOrBioData,
  loadAppState,
  sanitizePreferences,
  validateAndSanitizeBackupJSON,
} from './storage';

describe('Security, CSV/JSON Sanitization & Sync URL Guards', () => {
  const originalStorage = globalThis.localStorage;

  afterEach(() => {
    if (originalStorage) {
      Object.defineProperty(globalThis, 'localStorage', {
        value: originalStorage,
        configurable: true,
      });
    } else {
      Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });

  it('enforces strict HTTPS Google Apps Script domains only', () => {
    expect(validateAppsScriptUrl('')).not.toBeNull();
    expect(validateAppsScriptUrl('http://script.google.com/macros/s/abc/exec')).toContain('HTTPS');
    expect(validateAppsScriptUrl('https://evil.example.com/exec')).toContain('script.google.com');
    expect(validateAppsScriptUrl('javascript:alert(1)')).not.toBeNull();
    expect(
      validateAppsScriptUrl('https://script.google.com/macros/s/AKfycbxTestDeploymentId/exec')
    ).toBeNull();
  });

  it('neutralizes formula injection payloads in CSV cells and exports', () => {
    expect(escapeCSVCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCSVCell('+1+1')).toBe('"\'+1+1"');
    expect(escapeCSVCell('-2+3')).toBe('"\'-2+3"');
    expect(escapeCSVCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(escapeCSVCell('Séries: 26×10')).toBe('"Séries: 26×10"');

    const base = getDefaultAppState();
    base.logs['S17_0_0'].sheetNote = '=HYPERLINK("https://evil.example","click")';
    const csv = exportWorkoutsCSV(base.logs);
    expect(csv).toContain('"\'=HYPERLINK(""https://evil.example"",""click"")"');
  });

  it('sanitizes untrusted JSON backup imports and blocks prototype pollution', () => {
    const base = getDefaultAppState();
    const maliciousBackup = JSON.stringify({
      logs: {
        S17_0_0: {
          actualWeight: '10',
          actualReps: '8',
          actualRpe: 'Fri May 08 2026 00:00:00 GMT+0200',
          status: 'FAIT',
          done: true,
        },
        UNKNOWN_KEY: {
          actualWeight: '999',
        },
        __proto__: { polluted: true },
      },
      biometrics: [
        {
          weight: '83.5',
          kneePain: 1,
          creatineWater: 'invalid_bool',
        },
      ],
      sessionKneeCheck: {
        S17_1: 99,
        BAD_KEY: 5,
      },
    });

    const sanitized = validateAndSanitizeBackupJSON(
      maliciousBackup,
      base.logs,
      base.biometrics,
      base.sessionKneeCheck
    );

    expect(Object.keys(sanitized.logs)).toHaveLength(224);
    expect(sanitized.logs['S17_0_0'].actualRpe).toBe('8.5');
    expect(sanitized.biometrics[0].weight).toBe('83.5');
    expect(sanitized.biometrics[0].creatineWater).toBe(true); // preserved fallback boolean
    expect(sanitized.sessionKneeCheck['S17_1']).toBe(10); // clamped 0..10
    expect(sanitized.sessionKneeCheck['BAD_KEY']).toBeUndefined();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('heals corrupted Date-string RPE values when loading from localStorage', () => {
    const base = getDefaultAppState();
    const stored = {
      ...base,
      logs: {
        S17_0_0: {
          ...base.logs['S17_0_0'],
          actualWeight: '1',
          actualReps: '7.5',
          actualRpe: 'Fri May 08 2026 00:00:00 GMT+0200',
          status: 'FAIT',
          done: true,
        },
      },
    };

    const store = new Map<string, string>([
      ['winter_arc_phase3_pwa_v1', JSON.stringify(stored)],
    ]);
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
      configurable: true,
    });

    const loaded = loadAppState();
    expect(loaded.logs['S17_0_0'].actualRpe).toBe('8.5');
    expect(loaded.logs['S17_0_0'].done).toBe(true);
  });

  it('preserves 100% of legacy v1 data when preferences field is absent', () => {
    const base = getDefaultAppState();
    const legacy = {
      activeTab: 'biometrics',
      selectedWeekId: 'S19',
      selectedWorkoutIdx: 2,
      logs: {
        ...base.logs,
        S18_0_1: {
          ...base.logs['S18_0_1'],
          actualWeight: '28',
          actualReps: '10',
          actualRpe: '8',
          status: 'FAIT',
          done: true,
        },
      },
      biometrics: base.biometrics.map((b, i) => (i === 1 ? { ...b, weight: '82.9', waist: '84.8' } : b)),
      sessionKneeCheck: { S18_1: 2 },
      syncSettings: {
        scriptUrl: 'https://script.google.com/macros/s/TestId/exec',
        sheetUrl: 'https://docs.google.com/spreadsheets/d/test/edit',
        pin: '654321',
        autoSync: false,
        lastSyncStatus: 'ok',
      },
      pendingQueue: [{ id: 'op1', type: 'logs', timestamp: '2026-12-01T10:00:00Z', keys: ['S18_0_1'] }],
    };

    const store = new Map<string, string>([
      ['winter_arc_phase3_pwa_v1', JSON.stringify(legacy)],
    ]);
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
      configurable: true,
    });

    const loaded = loadAppState();
    expect(Object.keys(loaded.logs)).toHaveLength(224);
    expect(loaded.logs['S18_0_1'].actualWeight).toBe('28');
    expect(loaded.logs['S18_0_1'].done).toBe(true);
    expect(loaded.biometrics[1].weight).toBe('82.9');
    expect(loaded.biometrics[1].waist).toBe('84.8');
    expect(loaded.sessionKneeCheck['S18_1']).toBe(2);
    expect(loaded.syncSettings.pin).toBe('654321');
    expect(loaded.syncSettings.autoSync).toBe(false);
    expect(loaded.pendingQueue).toHaveLength(1);
    expect(loaded.activeTab).toBe('biometrics');
    expect(loaded.selectedWeekId).toBe('S19');
    expect(loaded.selectedWorkoutIdx).toBe(2);
    expect(loaded.preferences).toEqual(DEFAULT_PREFERENCES);
    expect(loaded.preferences.quotePillar).toBe('all');
  });

  it('sanitizes invalid preference shapes and values cleanly', () => {
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences('bad')).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences([])).toEqual(DEFAULT_PREFERENCES);
    expect(
      sanitizePreferences({
        soundEnabled: false,
        soundProfile: 'invalid_timbre',
        countdownTicks: 'yes',
        actionSounds: false,
        notificationsEnabled: true,
        wakeLockEnabled: 123,
        quotesEnabled: false,
        quotePillar: 'invalid_pillar',
        customTimerStartSec: 9999,
        customTimerDurationSec: 1,
      })
    ).toEqual({
      soundEnabled: false,
      soundProfile: 'dojo',
      countdownTicks: true,
      actionSounds: false,
      notificationsEnabled: true,
      wakeLockEnabled: true,
      quotesEnabled: false,
      quotePillar: 'all',
      customTimerStartSec: 600,
      customTimerDurationSec: 2,
    });

    for (const pillar of ['corps', 'mental', 'esprit', 'all'] as const) {
      expect(sanitizePreferences({ quotePillar: pillar }).quotePillar).toBe(pillar);
    }
  });

  it('detects empty vs populated local workout/biometric state to guard against accidental Sheet wipes', () => {
    const empty = getDefaultAppState();
    expect(hasAnyLocalWorkoutOrBioData(empty.logs, empty.biometrics)).toBe(false);

    const withLog = getDefaultAppState();
    withLog.logs['S17_0_0'].done = true;
    expect(hasAnyLocalWorkoutOrBioData(withLog.logs, withLog.biometrics)).toBe(true);

    const withBio = getDefaultAppState();
    withBio.biometrics[0].weight = '82.5';
    expect(hasAnyLocalWorkoutOrBioData(withBio.logs, withBio.biometrics)).toBe(true);
  });
});
