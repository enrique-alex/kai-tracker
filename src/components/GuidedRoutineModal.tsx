import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { AppPreferences } from '../types/workout';
import {
  playCountdownTick,
  playSessionCompleteSound,
  playTimerFinishedSound,
  shouldEmitCountdownTick,
  triggerHapticTap,
  unlockAudio,
} from '../utils/audio';
import { sendTimerFinishedNotification } from '../utils/notifications';

interface RoutineStep {
  title: string;
  detail: string;
  durationSeconds: number;
}

const KNEE_WARMUP_STEPS: RoutineStep[] = [
  {
    title: 'Chaise au mur 60° — Série 1/3',
    detail: 'Dos plaqué au mur, angle genoux à ~60°, tibias verticaux. Effet analgésique sur le tendon rotulien.',
    durationSeconds: 40,
  },
  {
    title: 'Repos court — Relâchement',
    detail: 'Marche 20 secondes et détends les quadriceps.',
    durationSeconds: 20,
  },
  {
    title: 'Chaise au mur 60° — Série 2/3',
    detail: 'Maintien statique fluide, respiration abdominale calme.',
    durationSeconds: 40,
  },
  {
    title: 'Repos court — Relâchement',
    detail: 'Prépare la dernière isométrie.',
    durationSeconds: 20,
  },
  {
    title: 'Chaise au mur 60° — Série 3/3',
    detail: 'Dernier bloc analgésique : le genou doit se sentir chaud et lubrifié.',
    durationSeconds: 40,
  },
  {
    title: 'Élévations tibiales au mur (2×20)',
    detail: 'Fesses contre le mur, lève les pointes de pieds vers les tibias pour activer le tibial antérieur.',
    durationSeconds: 60,
  },
  {
    title: 'Mobilité cheville au mur (2×10/côté)',
    detail: 'Genou vers le mur en gardant le talon collé au sol.',
    durationSeconds: 60,
  },
];

const POSTURE_ROUTINE_STEPS: RoutineStep[] = [
  {
    title: 'Étirement actif Psoas — Côté gauche',
    detail: 'Fente au sol, fessier contracté + rétroversion du bassin pour libérer le psoas.',
    durationSeconds: 30,
  },
  {
    title: 'Étirement actif Psoas — Côté droit',
    detail: 'Fessier contracté et buste droit, sans cambrer les lombaires.',
    durationSeconds: 30,
  },
  {
    title: 'Étirement Psoas — 2e passage (G + D)',
    detail: '30s par côté : respire profondément par le nez.',
    durationSeconds: 60,
  },
  {
    title: 'Dead Bug / Bird-Dog contrôlé (2×12)',
    detail: 'Bas du dos plaqué au sol en permanence, mouvement lent des membres opposés.',
    durationSeconds: 90,
  },
  {
    title: 'Pont fessier / Planche active',
    detail: 'Active les fessiers et verrouille le gainage profond en fin de séance Haut.',
    durationSeconds: 90,
  },
];

interface GuidedRoutineModalProps {
  routineType: 'knee' | 'posture';
  preferences: AppPreferences;
  onClose: () => void;
}

export function GuidedRoutineModal({ routineType, preferences, onClose }: GuidedRoutineModalProps) {
  const steps = routineType === 'knee' ? KNEE_WARMUP_STEPS : POSTURE_ROUTINE_STEPS;
  const [stepIdx, setStepIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(steps[0].durationSeconds);
  const [running, setRunning] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [targetEndMs, setTargetEndMs] = useState<number | null>(
    () => Date.now() + steps[0].durationSeconds * 1000
  );

  const prefsRef = useRef(preferences);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    prefsRef.current = preferences;
  }, [preferences]);

  const currentStep = steps[stepIdx];

  useEffect(() => {
    unlockAudio();
  }, []);

  useEffect(() => {
    if (!running || completed || !targetEndMs) return;
    const syncTick = () => {
      const left = Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000));
      if (shouldEmitCountdownTick(left, lastTickRef.current)) {
        lastTickRef.current = left;
        playCountdownTick(prefsRef.current, left);
      }
      if (left <= 0) {
        lastTickRef.current = null;
        if (stepIdx < steps.length - 1) {
          playTimerFinishedSound(prefsRef.current);
          const next = stepIdx + 1;
          const nextDur = steps[next].durationSeconds;
          setStepIdx(next);
          setSecondsLeft(nextDur);
          setTargetEndMs(Date.now() + nextDur * 1000);
        } else {
          playSessionCompleteSound(prefsRef.current);
          const doneLabel =
            routineType === 'knee'
              ? 'Échauffement genou (6 min) terminé.'
              : 'Routine posturale (8 min) terminée.';
          void sendTimerFinishedNotification(doneLabel, prefsRef.current.notificationsEnabled);
          setSecondsLeft(0);
          setCompleted(true);
          setRunning(false);
          setTargetEndMs(null);
        }
      } else {
        setSecondsLeft(left);
      }
    };
    const id = window.setInterval(syncTick, 300);
    window.addEventListener('visibilitychange', syncTick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('visibilitychange', syncTick);
    };
  }, [running, completed, stepIdx, steps, targetEndMs, routineType]);

  const handleToggleRun = () => {
    unlockAudio();
    triggerHapticTap();
    if (running) {
      setRunning(false);
      setTargetEndMs(null);
    } else {
      setRunning(true);
      setTargetEndMs(Date.now() + secondsLeft * 1000);
    }
  };

  const handleNext = () => {
    unlockAudio();
    triggerHapticTap();
    lastTickRef.current = null;
    if (stepIdx < steps.length - 1) {
      const next = stepIdx + 1;
      const nextDur = steps[next].durationSeconds;
      setStepIdx(next);
      setSecondsLeft(nextDur);
      setTargetEndMs(running ? Date.now() + nextDur * 1000 : null);
    } else {
      playSessionCompleteSound(prefsRef.current);
      setCompleted(true);
      setRunning(false);
      setTargetEndMs(null);
    }
  };

  const stepProgressPct =
    currentStep.durationSeconds > 0
      ? Math.max(0, Math.min(100, (secondsLeft / currentStep.durationSeconds) * 100))
      : 0;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Routine guidée">
      <div className="modal-sheet">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              {routineType === 'knee' ? 'Protocole genou · 6 min' : 'Posture & gainage · 8 min'}
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
              {routineType === 'knee' ? 'Échauffement Osgood' : 'Routine posturale'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid var(--border-subtle)',
              background: 'transparent',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Hairline Step Segments */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 18 }}>
          {steps.map((_, idx) => (
            <div
              key={idx}
              style={{
                flex: 1,
                height: 2,
                background:
                  idx < stepIdx || completed
                    ? 'var(--accent-jade)'
                    : idx === stepIdx
                    ? 'var(--accent-vermilion)'
                    : 'var(--border-strong)',
              }}
            />
          ))}
        </div>

        {completed ? (
          <div style={{ textAlign: 'center', padding: '14px 4px 4px' }}>
            <CheckCircle2 size={38} color="var(--accent-jade-bright)" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
              Routine terminée
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '6px 0 18px', lineHeight: 1.5 }}>
              {routineType === 'knee'
                ? 'Tendon rotulien prêt. Respecte le seuil douleur pendant tes séries.'
                : 'Colonne décompressée et psoas relâché. Bonne récupération.'}
            </p>
            <button type="button" onClick={onClose} className="btn-primary" style={{ width: '100%' }}>
              Retour à la séance
            </button>
          </div>
        ) : (
          <div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--accent-vermilion-bright)', fontWeight: 600, marginBottom: 6 }}>
              {String(stepIdx + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
            </div>
            <div style={{ fontSize: 16.5, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
              {currentStep.title}
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55, margin: '6px 0 18px' }}>
              {currentStep.detail}
            </p>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                borderBottom: '1px solid var(--border-subtle)',
                padding: '18px 0 16px',
                textAlign: 'center',
                marginBottom: 18,
              }}
            >
              <div className="mono" style={{ fontSize: 44, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
                {secondsLeft}s
              </div>
              <div
                style={{
                  height: 2,
                  width: '100%',
                  background: 'var(--border-subtle)',
                  marginTop: 12,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${stepProgressPct}%`,
                    background: 'var(--accent-vermilion)',
                    transition: 'width 0.3s linear',
                  }}
                />
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                {running ? 'Décompte actif' : 'En pause'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" onClick={handleToggleRun} className="btn-secondary">
                {running ? <Pause size={15} /> : <Play size={15} />}
                {running ? 'Pause' : 'Reprendre'}
              </button>
              <button type="button" onClick={handleNext} className="btn-primary">
                Suivante <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
