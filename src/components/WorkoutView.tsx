import { useEffect, useRef, useState } from 'react';
import {
  CheckCheck,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { BASE_WORKOUTS, WEEKS_META } from '../data/program';
import { getCompletionQuote, getSessionQuote, PILLAR_LABELS } from '../data/quotes';
import type { AppPreferences, ExerciseLog, QuoteFilter, WeekId } from '../types/workout';
import {
  playSessionCompleteSound,
  playValidationSound,
  triggerHapticTap,
  unlockAudio,
} from '../utils/audio';
import { applyOsgoodKneeRule, computeExerciseTonnage } from '../utils/calculations';
import { ExerciseCard } from './ExerciseCard';
import { GuidedRoutineModal } from './GuidedRoutineModal';

const QUOTE_FILTERS: QuoteFilter[] = ['all', 'corps', 'mental', 'esprit'];

interface WorkoutViewProps {
  selectedWeekId: WeekId;
  selectedWorkoutIdx: number;
  logs: Record<string, ExerciseLog>;
  sessionKneeCheck: Record<string, number>;
  hasSyncConfigured: boolean;
  preferences: AppPreferences;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onSelectWeek: (weekId: WeekId) => void;
  onSelectWorkout: (wIdx: number) => void;
  onUpdateLog: (key: string, next: ExerciseLog) => void;
  onUpdateKneeCheck: (sessionKey: string, score: number) => void;
  onToggleAllWorkout: (weekId: WeekId, wIdx: number, markDone: boolean) => void;
  onStartRestTimer: (seconds: number, label: string) => void;
  onSyncNow: () => void;
  onRoutineModalActiveChange: (active: boolean) => void;
}

export function WorkoutView({
  selectedWeekId,
  selectedWorkoutIdx,
  logs,
  sessionKneeCheck,
  hasSyncConfigured,
  preferences,
  onUpdatePreferences,
  onSelectWeek,
  onSelectWorkout,
  onUpdateLog,
  onUpdateKneeCheck,
  onToggleAllWorkout,
  onStartRestTimer,
  onSyncNow,
  onRoutineModalActiveChange,
}: WorkoutViewProps) {
  const [routineModal, setRoutineModal] = useState<'knee' | 'posture' | null>(null);
  const [showDirective, setShowDirective] = useState(false);
  const [quoteOffset, setQuoteOffset] = useState(0);

  const exerciseRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scrollTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    onRoutineModalActiveChange(routineModal !== null);
  }, [routineModal, onRoutineModalActiveChange]);

  useEffect(() => {
    return () => {
      onRoutineModalActiveChange(false);
      if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
    };
  }, [onRoutineModalActiveChange]);

  const weekMeta = WEEKS_META.find((w) => w.id === selectedWeekId) ?? WEEKS_META[0];
  const workout = BASE_WORKOUTS[selectedWorkoutIdx] ?? BASE_WORKOUTS[0];
  const sessionKey = `${selectedWeekId}_${selectedWorkoutIdx}`;
  const kneeScore = sessionKneeCheck[sessionKey] ?? 0;
  const osgood = applyOsgoodKneeRule(kneeScore);

  let sessionSetsDone = 0;
  let sessionSetsPlanned = 0;
  let sessionTonnage = 0;
  let sessionExDone = 0;

  workout.exercises.forEach((_, eIdx) => {
    const log = logs[`${selectedWeekId}_${selectedWorkoutIdx}_${eIdx}`];
    if (!log) return;
    sessionSetsPlanned += log.sets;
    if (log.done) {
      sessionExDone++;
      sessionSetsDone += log.sets;
    } else if (log.usePerSet) {
      sessionSetsDone += log.setLogs.filter((s) => s.done).length;
    }
    sessionTonnage += computeExerciseTonnage(log);
  });

  const allWorkoutDone = sessionExDone === workout.exercises.length;
  const sessionProgressPct =
    workout.exercises.length > 0 ? Math.round((sessionExDone / workout.exercises.length) * 100) : 0;

  const handleExerciseValidated = (
    exerciseIdx: number,
    restSeconds: number,
    label: string
  ) => {
    const willBeComplete = workout.exercises.every(
      (_, idx) => idx === exerciseIdx || logs[`${selectedWeekId}_${selectedWorkoutIdx}_${idx}`]?.done
    );

    if (willBeComplete) {
      playSessionCompleteSound(preferences);
    } else {
      playValidationSound(preferences);
    }

    onStartRestTimer(restSeconds, label);

    if (willBeComplete) return;

    // Find next uncompleted exercise (forward first, then wrap)
    let nextIdx = -1;
    for (let i = exerciseIdx + 1; i < workout.exercises.length; i++) {
      if (!logs[`${selectedWeekId}_${selectedWorkoutIdx}_${i}`]?.done) {
        nextIdx = i;
        break;
      }
    }
    if (nextIdx === -1) {
      for (let i = 0; i < exerciseIdx; i++) {
        if (!logs[`${selectedWeekId}_${selectedWorkoutIdx}_${i}`]?.done) {
          nextIdx = i;
          break;
        }
      }
    }

    if (nextIdx >= 0) {
      if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = window.setTimeout(() => {
        const el = exerciseRefs.current[nextIdx];
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 140);
    }
  };

  return (
    <div className="editorial-flow">
      {/* 2px Session Progress Hairline */}
      <div className="session-progress-track" aria-hidden="true">
        <div
          className={`session-progress-fill ${allWorkoutDone ? 'complete' : ''}`}
          style={{ width: `${sessionProgressPct}%` }}
        />
      </div>

      {/* Week Selector */}
      <div className="pill-scroller" role="tablist" aria-label="Semaines Phase 3">
        {WEEKS_META.map((w) => {
          const active = w.id === selectedWeekId;
          let doneCount = 0;
          BASE_WORKOUTS.forEach((wo, wIdx) => {
            wo.exercises.forEach((_, eIdx) => {
              if (logs[`${w.id}_${wIdx}_${eIdx}`]?.done) doneCount++;
            });
          });
          return (
            <button
              key={w.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                triggerHapticTap();
                onSelectWeek(w.id);
              }}
              className={`week-pill ${active ? 'active' : ''}`}
            >
              <span className="week-pill-label">
                {w.id}
                {w.isDeload ? ' · D' : w.isPeak ? ' · P' : ''}
              </span>
              <span className="week-pill-meta">{doneCount}/28</span>
            </button>
          );
        })}
      </div>

      {/* 4-Day Session Tab Strip */}
      <div className="session-tabs" role="tablist" aria-label="Séances de la semaine">
        {BASE_WORKOUTS.map((wo, idx) => {
          const active = idx === selectedWorkoutIdx;
          const exDone = wo.exercises.filter(
            (_, eIdx) => logs[`${selectedWeekId}_${idx}_${eIdx}`]?.done
          ).length;
          const isComplete = exDone === wo.exercises.length;
          const shortDay = wo.day.split(' : ')[0].slice(0, 3);
          const dayLabel = shortDay.charAt(0) + shortDay.slice(1).toLowerCase();
          const splitName = wo.id.includes('lun')
            ? 'Haut A'
            : wo.id.includes('mar')
            ? 'Bas A'
            : wo.id.includes('jeu')
            ? 'Haut B'
            : 'Bas B';

          return (
            <button
              key={wo.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                triggerHapticTap();
                onSelectWorkout(idx);
              }}
              className={`session-tab ${active ? 'active' : ''} ${isComplete ? 'completed' : ''}`}
            >
              <span className="session-tab-day">
                {isComplete && <span className="status-dot" aria-hidden="true" />}
                {dayLabel} · {splitName}
              </span>
              <span className="session-tab-sub">{exDone}/7</span>
            </button>
          );
        })}
      </div>

      {/* Compact Editorial Session Header */}
      <section style={{ padding: '10px 0 8px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)',
                lineHeight: 1.2,
              }}
            >
              {workout.day}
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: 12.5,
                color: 'var(--text-secondary)',
                lineHeight: 1.35,
              }}
            >
              {workout.subtitle}
            </p>
          </div>

          <div style={{ textAlign: 'right', flexShrink: 0 }} className="mono">
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {sessionTonnage.toLocaleString('fr-FR')} kg
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
              {sessionSetsDone}/{sessionSetsPlanned} · RPE {weekMeta.rpeTarget}
            </div>
          </div>
        </div>

        {/* Compact Directive Toggle + Direct Routine Launch */}
        <div
          style={{
            marginTop: 7,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() => setShowDirective((s) => !s)}
            className="btn-ghost-link"
            aria-expanded={showDirective}
          >
            Directive {weekMeta.id}
            {weekMeta.isDeload ? ' · Deload' : weekMeta.isPeak ? ' · Pic' : ''}
            {showDirective ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          <button
            type="button"
            onClick={() => {
              unlockAudio();
              triggerHapticTap();
              setRoutineModal(workout.routineType);
            }}
            className="timer-chip accent"
            style={{ minHeight: 32, padding: '0 10px' }}
          >
            <Play size={11} />
            {workout.routineType === 'knee' ? 'Échauff. genou · 6 min' : 'Posture · 8 min'}
          </button>
        </div>

        {preferences.quotesEnabled && !allWorkoutDone && (() => {
          const quote = getSessionQuote(
            selectedWeekId,
            selectedWorkoutIdx,
            weekMeta.isPeak,
            weekMeta.isDeload,
            preferences.quotePillar,
            quoteOffset
          );
          return (
            <div style={{ marginTop: 6 }}>
              <div className="pillar-tabs" role="tablist" aria-label="Filtrer les citations par pilier">
                {QUOTE_FILTERS.map((filter) => {
                  const active = preferences.quotePillar === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`pillar-tab ${active ? 'active' : ''}`}
                      onClick={() => {
                        triggerHapticTap();
                        setQuoteOffset(0);
                        onUpdatePreferences({ quotePillar: filter });
                      }}
                    >
                      {PILLAR_LABELS[filter]}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHapticTap();
                  setQuoteOffset((n) => n + 1);
                }}
                aria-label="Changer la citation de motivation"
                style={{
                  width: '100%',
                  padding: '3px 0 3px 10px',
                  borderLeft: '2px solid var(--accent-bronze)',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    lineHeight: 1.32,
                    color: 'var(--text-secondary)',
                    fontStyle: 'italic',
                  }}
                >
                  « {quote.text} »
                </span>
                <span
                  style={{
                    fontSize: 10.5,
                    color: 'var(--text-muted)',
                    fontWeight: 600,
                  }}
                >
                  — {quote.character} · {quote.anime} · {PILLAR_LABELS[quote.pillar]}
                </span>
              </button>
            </div>
          );
        })()}

        {showDirective && (
          <div
            style={{
              marginTop: 10,
              padding: '10px 12px',
              borderLeft: '2px solid var(--accent-bronze)',
              background: 'var(--bg-surface)',
              fontSize: 12.5,
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
            }}
          >
            <div>{weekMeta.directive}</div>
            <div style={{ marginTop: 6, fontSize: 11.5, color: 'var(--text-muted)' }}>
              {workout.routineNote}
            </div>
          </div>
        )}

        {/* Calm Inline Osgood Knee Check (Tuesday & Friday) */}
        {workout.routineType === 'knee' && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 12,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ShieldAlert
                  size={13}
                  color={
                    osgood.level === 'red'
                      ? 'var(--accent-crimson-bright)'
                      : osgood.level === 'amber'
                      ? 'var(--accent-amber-bright)'
                      : 'var(--accent-jade-bright)'
                  }
                />
                Douleur genou avant séance
              </span>
              <span
                className="mono"
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color:
                    osgood.level === 'red'
                      ? 'var(--accent-crimson-bright)'
                      : osgood.level === 'amber'
                      ? 'var(--accent-amber-bright)'
                      : 'var(--accent-jade-bright)',
                }}
              >
                {kneeScore}/10
              </span>
            </div>

            <div className="rpe-row" style={{ marginTop: 8 }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((score) => {
                const selected = kneeScore === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => {
                      triggerHapticTap();
                      onUpdateKneeCheck(sessionKey, score);
                    }}
                    className={`rpe-pill ${selected ? 'active' : ''}`}
                    style={
                      selected
                        ? {
                            background:
                              score >= 5
                                ? 'var(--accent-crimson)'
                                : score >= 3
                                ? 'var(--accent-amber)'
                                : 'var(--accent-jade)',
                            borderColor: 'transparent',
                            color: 'var(--bg-canvas)',
                          }
                        : undefined
                    }
                  >
                    {score}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                marginTop: 7,
                fontSize: 11.5,
                color:
                  osgood.level === 'red'
                    ? 'var(--accent-crimson-bright)'
                    : osgood.level === 'amber'
                    ? 'var(--accent-amber-bright)'
                    : 'var(--text-muted)',
                lineHeight: 1.4,
              }}
            >
              {osgood.level === 'green' ? osgood.title : `${osgood.title} — ${osgood.action}`}
            </div>
          </div>
        )}
      </section>

      {/* Exercises List */}
      <div className="exercise-list">
        {workout.exercises.map((ex, eIdx) => {
          const key = `${selectedWeekId}_${selectedWorkoutIdx}_${eIdx}`;
          const log = logs[key];
          if (!log) return null;
          return (
            <div
              key={key}
              ref={(el) => {
                exerciseRefs.current[eIdx] = el;
              }}
            >
              <ExerciseCard
                weekId={selectedWeekId}
                workoutIdx={selectedWorkoutIdx}
                exerciseIdx={eIdx}
                exercise={ex}
                log={log}
                allLogs={logs}
                kneeScore={workout.routineType === 'knee' ? kneeScore : 0}
                preferences={preferences}
                onUpdateLog={(next) => onUpdateLog(key, next)}
                onExerciseValidated={handleExerciseValidated}
                onStartRestTimer={onStartRestTimer}
              />
            </div>
          );
        })}
      </div>

      {/* Session Completed Anime Banner */}
      {allWorkoutDone && preferences.quotesEnabled && (() => {
        const doneQuote = getCompletionQuote(selectedWeekId, selectedWorkoutIdx);
        return (
          <div
            style={{
              marginTop: 18,
              padding: '12px 14px',
              borderLeft: '2px solid var(--accent-jade)',
              background: 'var(--accent-jade-dim)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-jade-bright)' }}>
                Séance accomplie · 7/7
              </span>
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-primary)', fontWeight: 600 }}>
                {sessionTonnage.toLocaleString('fr-FR')} kg
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.45, color: 'var(--text-primary)', fontStyle: 'italic' }}>
              « {doneQuote.text} »
            </p>
            <span style={{ fontSize: 10.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
              — {doneQuote.character} · {doneQuote.anime} · {PILLAR_LABELS[doneQuote.pillar]}
            </span>
          </div>
        );
      })()}

      {/* Bottom Session Actions */}
      <div
        style={{
          marginTop: 16,
          display: 'grid',
          gridTemplateColumns: hasSyncConfigured ? '1fr 1fr' : '1fr',
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            triggerHapticTap();
            onToggleAllWorkout(selectedWeekId, selectedWorkoutIdx, !allWorkoutDone);
          }}
          className={allWorkoutDone ? 'btn-secondary' : 'btn-primary'}
        >
          <CheckCheck size={16} />
          {allWorkoutDone ? 'Réinitialiser la séance' : 'Valider la séance (7/7)'}
        </button>

        {hasSyncConfigured && (
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onSyncNow();
            }}
            className="btn-secondary"
          >
            <CloudUpload size={16} />
            Envoyer au Sheet
          </button>
        )}
      </div>

      {routineModal && (
        <GuidedRoutineModal
          routineType={routineModal}
          preferences={preferences}
          onClose={() => setRoutineModal(null)}
        />
      )}
    </div>
  );
}
