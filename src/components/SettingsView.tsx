import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  CloudDownload,
  CloudUpload,
  Copy,
  ExternalLink,
  Music,
  RefreshCw,
  ShieldAlert,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import appsScriptCode from '../../apps-script/Code.gs?raw';
import {
  deleteCustomAudioClip,
  loadAllCustomAudioMeta,
  saveCustomAudioClip,
  type CustomAudioMeta,
  type CustomAudioSlot,
} from '../services/customAudioStore';
import { pingSheetsBridge } from '../services/sheetsSync';
import { exportBackupJSON, exportWorkoutsCSV } from '../services/storage';
import type { AppPreferences, AppState, SoundProfile, SyncSettings } from '../types/workout';
import {
  clearCustomAudioSlot,
  previewCustomAudio,
  previewSoundProfile,
  setCustomAudioBlob,
  stopActiveAudio,
  triggerHapticTap,
  unlockAudio,
} from '../utils/audio';
import {
  getNotificationStatus,
  requestNotificationPermission,
  sendTimerFinishedNotification,
} from '../utils/notifications';
import { isWakeLockSupported } from '../utils/wakeLock';

interface SettingsViewProps {
  state: AppState;
  remoteDefaultPinWarn: boolean;
  onPinCheckResult: (isDefault: boolean) => void;
  onUpdateSyncSettings: (patch: Partial<SyncSettings>) => void;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onPullFromSheets: () => Promise<void>;
  onPushToSheets: () => Promise<void>;
  onLoadDemo: () => void;
  onResetAll: () => void;
  onImportJSON: (raw: string) => void;
  onNotify: (msg: string) => void;
}

const SOUND_OPTIONS: Array<{ id: SoundProfile; label: string; hint: string }> = [
  { id: 'dojo', label: 'Dojo', hint: 'Taiko & Gong · Baki / Vagabond' },
  { id: 'studio', label: 'Éveil', hint: 'Sombre & Épique · JJK / Solo Leveling' },
  { id: 'tactical', label: 'Shōnen', hint: 'Fanfare & Impact · Ippo / Bleach' },
];

export function SettingsView({
  state,
  remoteDefaultPinWarn,
  onPinCheckResult,
  onUpdateSyncSettings,
  onUpdatePreferences,
  onPullFromSheets,
  onPushToSheets,
  onLoadDemo,
  onResetAll,
  onImportJSON,
  onNotify,
}: SettingsViewProps) {
  const [testingPing, setTestingPing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [notifStatus, setNotifStatus] = useState(() => getNotificationStatus());
  const [customClips, setCustomClips] = useState<Partial<Record<CustomAudioSlot, CustomAudioMeta>>>({});

  useEffect(() => {
    let active = true;
    void loadAllCustomAudioMeta().then((meta) => {
      if (active) setCustomClips(meta);
    });
    return () => {
      active = false;
    };
  }, []);

  const { preferences } = state;
  const pinTrimmed = state.syncSettings.pin.trim();
  const isWeakOrDefaultPin =
    pinTrimmed === '2026' || pinTrimmed.length < 6 || remoteDefaultPinWarn;
  const wakeLockSupported = isWakeLockSupported();

  const handleImportCustomAudio = async (
    slot: CustomAudioSlot,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const meta = await saveCustomAudioClip(slot, file);
      setCustomAudioBlob(slot, file);
      setCustomClips((prev) => ({ ...prev, [slot]: meta }));
      onNotify(`OST enregistré localement : ${meta.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur import audio';
      onNotify(msg);
    }
  };

  const handleRemoveCustomAudio = async (slot: CustomAudioSlot) => {
    stopActiveAudio();
    triggerHapticTap();
    try {
      await deleteCustomAudioClip(slot);
      clearCustomAudioSlot(slot);
      setCustomClips((prev) => {
        const next = { ...prev };
        delete next[slot];
        return next;
      });
      onNotify('OST personnel retiré (son intégré actif).');
    } catch {
      onNotify('Impossible de retirer le fichier audio.');
    }
  };

  const handleToggleNotifications = async () => {
    unlockAudio();
    triggerHapticTap();

    if (preferences.notificationsEnabled) {
      onUpdatePreferences({ notificationsEnabled: false });
      onNotify('Notifications locales désactivées.');
      return;
    }

    const status = await requestNotificationPermission();
    setNotifStatus(status);

    if (status === 'granted') {
      onUpdatePreferences({ notificationsEnabled: true });
      await sendTimerFinishedNotification('Notifications de repos activées.', true);
      onNotify('Notifications locales activées.');
      return;
    }
    if (status === 'ios-needs-pwa') {
      onNotify('Sur iOS, ajoute d’abord l’app sur l’écran d’accueil.');
      return;
    }
    if (status === 'denied') {
      onNotify('Autorisation refusée dans les réglages du navigateur.');
      return;
    }
    onNotify('Notifications non supportées sur ce navigateur.');
  };

  const handleTestPing = async () => {
    triggerHapticTap();
    setTestingPing(true);
    try {
      const res = await pingSheetsBridge(state.syncSettings);
      if (res.status === 'ok') {
        if (typeof res.pinIsDefault === 'boolean') {
          onPinCheckResult(res.pinIsDefault);
        }
        onUpdateSyncSettings({
          sheetUrl: res.spreadsheetUrl ?? state.syncSettings.sheetUrl,
          lastSyncStatus: 'ok',
          lastSyncMessage: res.spreadsheetName
            ? `Connecté à « ${res.spreadsheetName} »`
            : res.message,
        });
        onNotify(`Connecté à ${res.spreadsheetName ?? 'Google Sheets'}.`);
      } else {
        onUpdateSyncSettings({ lastSyncStatus: 'error', lastSyncMessage: res.message });
        onNotify(`Erreur : ${res.message ?? 'Connexion refusée'}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur réseau';
      onUpdateSyncSettings({ lastSyncStatus: 'error', lastSyncMessage: msg });
      onNotify(`Échec test : ${msg}`);
    } finally {
      setTestingPing(false);
    }
  };

  const handleCopyCode = async () => {
    triggerHapticTap();
    try {
      await navigator.clipboard.writeText(appsScriptCode);
      setCopiedCode(true);
      onNotify('Code.gs copié dans le presse-papiers.');
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setShowCodeBox(true);
      onNotify('Sélectionne et copie le script ci-dessous.');
    }
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJSON(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="editorial-flow">
      <section style={{ paddingTop: 18 }}>
        <h2
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
          }}
        >
          Réglages
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
          Audio, chronomètre, synchronisation et sauvegardes locales
        </p>
      </section>

      {/* 1. Audio, Chrono, OST & Quotes */}
      <section className="editorial-section" style={{ borderTop: 'none', paddingTop: 18 }}>
        <h3 className="section-heading" style={{ marginBottom: 8 }}>
          Audio, OST &amp; ambiance
        </h3>

        <div className="setting-row">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              Sons du chronomètre
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
              Optimisé iPhone (lecture média active même en mode silencieux).
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.soundEnabled}
            aria-label="Activer les sons du chronomètre"
            className="setting-toggle"
            onClick={() => {
              unlockAudio();
              triggerHapticTap();
              if (preferences.soundEnabled) stopActiveAudio();
              onUpdatePreferences({ soundEnabled: !preferences.soundEnabled });
            }}
          />
        </div>

        <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Ambiance sonore intégrée
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                {SOUND_OPTIONS.find((o) => o.id === preferences.soundProfile)?.hint}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => {
                  previewSoundProfile(preferences.soundProfile);
                  onNotify(`Lecture « ${SOUND_OPTIONS.find((o) => o.id === preferences.soundProfile)?.label} »`);
                }}
                className="timer-chip"
              >
                <Volume2 size={12} /> Tester
              </button>
              <button
                type="button"
                onClick={() => {
                  stopActiveAudio();
                  triggerHapticTap();
                }}
                className="timer-chip"
                aria-label="Arrêter l’aperçu sonore"
              >
                <Square size={10} />
              </button>
            </div>
          </div>
          <div className="segmented-control" role="radiogroup" aria-label="Choix de l’ambiance sonore">
            {SOUND_OPTIONS.map((opt) => {
              const active = preferences.soundProfile === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`segmented-option ${active ? 'active' : ''}`}
                  onClick={() => {
                    onUpdatePreferences({ soundProfile: opt.id });
                    previewSoundProfile(opt.id);
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Local Personal Anime OST Importer (IndexedDB only, never pushed to GitHub) */}
        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Music size={13} color="var(--accent-bronze-bright)" /> OST d’animé personnel
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
              Importe un MP3 / M4A / WAV depuis ton téléphone. Stocké uniquement en local (IndexedDB), jamais envoyé sur GitHub.
            </div>
          </div>

          {(['timerEnd', 'sessionComplete'] as const).map((slot) => {
            const clip = customClips[slot];
            const isTimer = slot === 'timerEnd';
            return (
              <div
                key={slot}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  paddingLeft: 10,
                  borderLeft: `2px solid ${clip ? 'var(--accent-jade)' : 'var(--border-strong)'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {isTimer ? 'Fin de chrono (00:00)' : 'Fin de séance (7/7)'}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: clip ? 'var(--accent-jade-bright)' : 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {clip ? clip.name : 'Ambiance intégrée active'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <label className="timer-chip" style={{ cursor: 'pointer' }}>
                      <Upload size={11} /> {clip ? 'Remplacer' : 'Importer OST'}
                      <input
                        type="file"
                        accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg"
                        onChange={(e) => void handleImportCustomAudio(slot, e)}
                        style={{ display: 'none' }}
                      />
                    </label>
                    {clip && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const ok = previewCustomAudio(
                              slot,
                              preferences.customTimerStartSec,
                              preferences.customTimerDurationSec
                            );
                            if (!ok) onNotify('Recharge la page puis réessaie.');
                          }}
                          className="timer-chip"
                        >
                          <Volume2 size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveCustomAudio(slot)}
                          className="timer-chip"
                          aria-label={`Retirer OST ${isTimer ? 'fin de chrono' : 'fin de séance'}`}
                          style={{ color: 'var(--accent-crimson-bright)' }}
                        >
                          <Trash2 size={11} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {(customClips.timerEnd || customClips.sessionComplete) && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 2 }}>
              <div>
                <label style={{ display: 'block', fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
                  Départ drop chrono (sec)
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={preferences.customTimerStartSec}
                  onChange={(e) =>
                    onUpdatePreferences({
                      customTimerStartSec: Math.max(0, Math.min(600, Math.round(Number(e.target.value) || 0))),
                    })
                  }
                  className="field-input mono"
                  style={{ minHeight: 38, fontSize: 13 }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
                  Durée max (sec)
                </label>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={preferences.customTimerDurationSec}
                  onChange={(e) =>
                    onUpdatePreferences({
                      customTimerDurationSec: Math.max(2, Math.min(30, Math.round(Number(e.target.value) || 10))),
                    })
                  }
                  className="field-input mono"
                  style={{ minHeight: 38, fontSize: 13 }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="setting-row">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              Citations d’animé
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Corps · Mental · Esprit (Vinland Saga, Parasyte, Vagabond…)
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.quotesEnabled}
            aria-label="Afficher les citations d’animé"
            className="setting-toggle"
            onClick={() => {
              triggerHapticTap();
              onUpdatePreferences({ quotesEnabled: !preferences.quotesEnabled });
            }}
          />
        </div>

        <div className="setting-row">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              Décompte 3–2–1
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Trois repères percussifs avant la fin du repos
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.countdownTicks}
            aria-label="Activer le décompte 3-2-1"
            className="setting-toggle"
            onClick={() => {
              unlockAudio();
              triggerHapticTap();
              onUpdatePreferences({ countdownTicks: !preferences.countdownTicks });
            }}
          />
        </div>

        <div className="setting-row">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              Sons de validation
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Retour court lorsqu’un exercice ou une séance est validé
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.actionSounds}
            aria-label="Activer les sons de validation"
            className="setting-toggle"
            onClick={() => {
              unlockAudio();
              triggerHapticTap();
              onUpdatePreferences({ actionSounds: !preferences.actionSounds });
            }}
          />
        </div>

        <div className="setting-row">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Bell size={13} color="var(--text-secondary)" /> Notifications locales
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
              {notifStatus === 'ios-needs-pwa'
                ? 'Sur iOS, installe l’app via Partager → Sur l’écran d’accueil pour activer les notifications.'
                : notifStatus === 'denied'
                ? 'Bloquées dans les réglages du navigateur.'
                : notifStatus === 'unsupported'
                ? 'Non disponibles sur ce navigateur.'
                : 'Alerte système à 00:00 si l’app est en arrière-plan.'}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.notificationsEnabled && notifStatus === 'granted'}
            aria-label="Activer les notifications locales"
            className="setting-toggle"
            onClick={handleToggleNotifications}
          />
        </div>

        <div className="setting-row">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              Garder l’écran allumé
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              {wakeLockSupported
                ? 'Actif uniquement pendant un chronomètre ou une routine'
                : 'Non supporté sur ce navigateur'}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.wakeLockEnabled}
            aria-label="Garder l’écran allumé pendant les chronos"
            className="setting-toggle"
            onClick={() => {
              triggerHapticTap();
              onUpdatePreferences({ wakeLockEnabled: !preferences.wakeLockEnabled });
            }}
          />
        </div>
      </section>

      {/* 2. Google Sheets Sync */}
      <section className="editorial-section" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <h3 className="section-heading">Synchronisation Google Sheets</h3>
          {state.pendingQueue.length > 0 && (
            <span className="tag tag-amber mono">{state.pendingQueue.length} en attente</span>
          )}
        </div>

        {state.syncSettings.sheetUrl && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              paddingBottom: 10,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Feuille privée liée localement
            </span>
            <a
              href={state.syncSettings.sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost-link"
              style={{ color: 'var(--accent-jade-bright)', textDecoration: 'none' }}
            >
              Ouvrir le Sheet <ExternalLink size={13} />
            </a>
          </div>
        )}

        {isWeakOrDefaultPin && (
          <div
            style={{
              padding: '10px 12px',
              borderLeft: '2px solid var(--accent-amber)',
              background: 'var(--accent-amber-dim)',
              display: 'flex',
              gap: 9,
              alignItems: 'flex-start',
              fontSize: 12,
              color: 'var(--text-secondary)',
              lineHeight: 1.45,
            }}
          >
            <ShieldAlert size={16} color="var(--accent-amber-bright)" style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong style={{ color: 'var(--accent-amber-bright)' }}>Sécurité PIN :</strong>{' '}
              {pinTrimmed === '2026' || remoteDefaultPinWarn
                ? 'Tu utilises encore « 2026 ». Définis WINTER_ARC_PIN (6+ caractères) dans Apps Script → Propriétés du script.'
                : 'Utilise un code d’au moins 6 caractères.'}
            </div>
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
            URL Google Apps Script (HTTPS)
          </label>
          <input
            type="url"
            placeholder="https://script.google.com/macros/s/.../exec"
            value={state.syncSettings.scriptUrl}
            onChange={(e) => onUpdateSyncSettings({ scriptUrl: e.target.value })}
            className="field-input mono"
            style={{ fontSize: 12.5 }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Code PIN
            </label>
            <input
              type="password"
              autoComplete="off"
              value={state.syncSettings.pin}
              onChange={(e) => onUpdateSyncSettings({ pin: e.target.value })}
              className="field-input mono"
            />
          </div>

          <button
            type="button"
            onClick={() => onUpdateSyncSettings({ autoSync: !state.syncSettings.autoSync })}
            className="btn-secondary"
            style={{
              background: state.syncSettings.autoSync ? 'var(--accent-jade-dim)' : 'transparent',
              borderColor: state.syncSettings.autoSync
                ? 'rgba(74, 155, 127, 0.45)'
                : 'var(--border-strong)',
              color: state.syncSettings.autoSync
                ? 'var(--accent-jade-bright)'
                : 'var(--text-secondary)',
            }}
          >
            Auto-sync : {state.syncSettings.autoSync ? 'ON' : 'OFF'}
          </button>
        </div>

        {state.syncSettings.lastSyncMessage && (
          <div
            style={{
              padding: '8px 12px',
              borderLeft: `2px solid ${
                state.syncSettings.lastSyncStatus === 'error'
                  ? 'var(--accent-crimson)'
                  : 'var(--accent-jade)'
              }`,
              background:
                state.syncSettings.lastSyncStatus === 'error'
                  ? 'var(--accent-crimson-dim)'
                  : 'var(--bg-surface)',
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            {state.syncSettings.lastSyncMessage}
            {state.syncSettings.lastSyncedAt && (
              <span style={{ color: 'var(--text-muted)' }}>
                {' '}
                · {new Date(state.syncSettings.lastSyncedAt).toLocaleString('fr-FR')}
              </span>
            )}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
          <button
            type="button"
            onClick={handleTestPing}
            disabled={testingPing}
            className="btn-secondary"
          >
            <RefreshCw size={14} className={testingPing ? 'spin' : ''} />
            {testingPing ? 'Test...' : 'Tester'}
          </button>

          <button type="button" onClick={onPullFromSheets} className="btn-primary" style={{ minHeight: 42 }}>
            <CloudDownload size={15} />
            Importer (Sheet → App)
          </button>

          <button type="button" onClick={onPushToSheets} className="btn-secondary">
            <CloudUpload size={14} />
            Envoyer (App → Sheet)
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.45 }}>
          Après réinstallation ou sur un nouveau navigateur, clique d’abord sur <strong>Importer (Sheet → App)</strong> pour récupérer ton historique sans écraser le Sheet.
        </p>

        {/* Collapsible Code.gs Setup Guide */}
        <div className="accordion-list" style={{ marginTop: 4 }}>
          <div className="accordion-item" style={{ borderBottom: 'none' }}>
            <button
              type="button"
              onClick={() => setShowSetupGuide((s) => !s)}
              className="accordion-trigger"
              aria-expanded={showSetupGuide}
            >
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Guide d’installation Code.gs (v2 sécurisée)
              </span>
              {showSetupGuide ? (
                <ChevronUp size={16} color="var(--text-muted)" />
              ) : (
                <ChevronDown size={16} color="var(--text-muted)" />
              )}
            </button>
            {showSetupGuide && (
              <div className="accordion-body">
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="timer-chip"
                    style={{ minHeight: 32, padding: '0 10px' }}
                  >
                    {copiedCode ? <Check size={13} color="var(--accent-jade-bright)" /> : <Copy size={13} />}
                    {copiedCode ? 'Copié' : 'Copier Code.gs'}
                  </button>
                </div>
                <ol style={{ margin: 0, paddingLeft: 18, lineHeight: 1.65, color: 'var(--text-secondary)' }}>
                  <li>Ouvre ton Google Sheet puis <strong>Extensions → Apps Script</strong>.</li>
                  <li>Remplace le contenu par <strong>Code.gs</strong> et enregistre (<code className="mono">Ctrl+S</code>).</li>
                  <li>Dans <strong>Paramètres du projet → Propriétés du script</strong>, ajoute <code className="mono">WINTER_ARC_PIN</code>.</li>
                  <li>Clique sur <strong>Déployer → Gérer les déploiements → Modifier → Nouvelle version → Déployer</strong>.</li>
                </ol>

                <button
                  type="button"
                  onClick={() => setShowCodeBox((s) => !s)}
                  className="btn-ghost-link"
                  style={{ marginTop: 8 }}
                >
                  {showCodeBox ? 'Masquer le code' : 'Afficher Code.gs'}
                </button>

                {showCodeBox && (
                  <textarea
                    readOnly
                    value={appsScriptCode}
                    rows={8}
                    className="field-input mono"
                    style={{ marginTop: 6, fontSize: 11, lineHeight: 1.4 }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Data & Backups */}
      <section className="editorial-section" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 className="section-heading" style={{ marginBottom: 2 }}>
          Données &amp; sauvegardes
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              downloadFile(
                exportWorkoutsCSV(state.logs),
                `kai_phase3_${new Date().toISOString().slice(0, 10)}.csv`,
                'text/csv;charset=utf-8'
              );
              onNotify('Export CSV téléchargé.');
            }}
            className="btn-secondary"
          >
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              downloadFile(
                exportBackupJSON(state),
                `kai_backup_${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              );
              onNotify('Sauvegarde JSON téléchargée.');
            }}
            className="btn-secondary"
          >
            Sauvegarde JSON
          </button>

          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            Restaurer JSON
            <input type="file" accept=".json" onChange={handleImportFile} style={{ display: 'none' }} />
          </label>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            paddingTop: 12,
            marginTop: 4,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onLoadDemo();
            }}
            className="btn-secondary"
          >
            Démo S17–S18
          </button>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Réinitialiser toutes les saisies locales à zéro ? (Votre Google Sheet reste intact)'
                )
              ) {
                onResetAll();
              }
            }}
            className="btn-secondary"
            style={{
              borderColor: 'rgba(201, 83, 94, 0.38)',
              color: 'var(--accent-crimson-bright)',
            }}
          >
            <Trash2 size={14} /> Réinitialiser
          </button>
        </div>
      </section>
    </div>
  );
}
