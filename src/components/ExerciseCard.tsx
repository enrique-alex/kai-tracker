import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Timer,
} from 'lucide-react';
import type { AppPreferences, ExerciseLog, ExerciseTemplate, SetEntry, WeekId } from '../types/workout';
import { playValidationSound, triggerHapticTap, unlockAudio } from '../utils/audio';
import {
  aggregateHybridSets,
  applyOsgoodKneeRule,
  buildDefaultSetLogs,
  computeEpley1RM,
  computeExerciseTonnage,
  computeProgressiveOverloadSuggestion,
  parseRepsRange,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  toNumeric,
} from '../utils/calculations';

interface ExerciseCardProps {
  weekId: WeekId;
  workoutIdx: number;
  exerciseIdx: number;
  exercise: ExerciseTemplate;
  log: ExerciseLog;
  allLogs: Record<string, ExerciseLog>;
  kneeScore: number;
  preferences: AppPreferences;
  onUpdateLog: (next: ExerciseLog) => void;
  onExerciseValidated: (exerciseIdx: number, restSeconds: number, label: string) => void;
  onStartRestTimer: (seconds: number, label: string) => void;
}

const RPE_OPTIONS = ['7', '7.5', '8', '8.5', '9', '9.5', '10'];

export function ExerciseCard({
  weekId,
  workoutIdx,
  exerciseIdx,
  exercise,
  log,
  allLogs,
  kneeScore,
  preferences,
  onUpdateLog,
  onExerciseValidated,
  onStartRestTimer,
}: ExerciseCardProps) {
  const [showNotes, setShowNotes] = useState(false);
  const [expandOverride, setExpandOverride] = useState<{
    forDone: boolean;
    expanded: boolean;
  } | null>(null);

  // Derive expansion from completion status (Progressive Focus Mode) without cascading effects
  const isExpanded =
    expandOverride && expandOverride.forDone === log.done ? expandOverride.expanded : !log.done;
  const setIsExpanded = (expanded: boolean) =>
    setExpandOverride({ forDone: log.done, expanded });

  const parsedReps = parseRepsRange(exercise.reps);
  const overload = computeProgressiveOverloadSuggestion(weekId, workoutIdx, exerciseIdx, exercise, allLogs);
  const osgood = exercise.isKneeSensitive ? applyOsgoodKneeRule(kneeScore) : null;

  const effectiveTargetWeight =
    osgood && osgood.weightFactor > 0 && log.targetWeight > 0
      ? Math.round(log.targetWeight * osgood.weightFactor * 2) / 2
      : log.targetWeight;

  const weightStep = exercise.weightStep > 0 ? exercise.weightStep : 2.5;
  const tonnage = computeExerciseTonnage(log);
  const currentWeightNum = toNumeric(log.actualWeight);
  const currentRepsNum = toNumeric(log.actualReps);
  const estimated1RM =
    !parsedReps.isTimed && currentWeightNum > 0 && currentRepsNum > 0
      ? computeEpley1RM(currentWeightNum, currentRepsNum)
      : 0;

  const numLabel = String(exerciseIdx + 1).padStart(2, '0');

  const adjustWeight = (delta: number) => {
    triggerHapticTap();
    const base = log.actualWeight !== '' ? toNumeric(log.actualWeight) : effectiveTargetWeight;
    const next = Math.max(0, Math.round((base + delta) * 4) / 4);
    onUpdateLog({
      ...log,
      actualWeight: String(next),
      status: log.done ? 'FAIT' : 'EN COURS',
      sheetNote: undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const adjustReps = (delta: number) => {
    triggerHapticTap();
    const base = log.actualReps !== '' ? toNumeric(log.actualReps) : parsedReps.max;
    const next = Math.max(1, Math.round(base + delta));
    onUpdateLog({
      ...log,
      actualReps: String(next),
      status: log.done ? 'FAIT' : 'EN COURS',
      sheetNote: undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleDone = () => {
    unlockAudio();
    triggerHapticTap();
    const nextDone = !log.done;

    const fallbackWeight =
      log.actualWeight !== ''
        ? log.actualWeight
        : effectiveTargetWeight > 0
        ? String(effectiveTargetWeight)
        : '';
    const fallbackReps = log.actualReps !== '' ? log.actualReps : String(parsedReps.max);

    let nextSetLogs: SetEntry[];
    if (!log.usePerSet) {
      nextSetLogs = buildDefaultSetLogs(
        log.sets,
        fallbackWeight,
        nextDone ? fallbackReps : log.actualReps
      ).map((s) => ({
        ...s,
        done: nextDone,
      }));
    } else {
      nextSetLogs = log.setLogs.map((s) => ({
        ...s,
        weight: s.weight !== '' ? s.weight : fallbackWeight,
        reps: s.reps !== '' ? s.reps : fallbackReps,
        done: nextDone,
      }));
    }

    let nextActualWeight = fallbackWeight;
    let nextActualReps = fallbackReps;
    let nextSheetNote = log.sheetNote;

    if (log.usePerSet) {
      let best1RM = 0;
      nextSetLogs.forEach((s) => {
        const rm = computeEpley1RM(toNumeric(s.weight), toNumeric(s.reps));
        if (rm > best1RM) best1RM = rm;
      });
      const agg = aggregateHybridSets(nextSetLogs, log.sets, best1RM);
      if (agg.actualWeight !== '') nextActualWeight = agg.actualWeight;
      if (agg.actualReps !== '') nextActualReps = agg.actualReps;
      nextSheetNote = agg.sheetNote;
    }

    onUpdateLog({
      ...log,
      actualWeight: nextActualWeight,
      actualReps: nextActualReps,
      done: nextDone,
      status: nextDone ? 'FAIT' : 'À FAIRE',
      setLogs: nextSetLogs,
      sheetNote: nextSheetNote,
      updatedAt: new Date().toISOString(),
    });

    if (nextDone) {
      onExerciseValidated(exerciseIdx, exercise.restSeconds, `${exercise.name} (${exercise.rest})`);
    }
  };

  const togglePerSetMode = () => {
    triggerHapticTap();
    const nextPerSet = !log.usePerSet;
    const rapidWeight =
      log.actualWeight !== ''
        ? log.actualWeight
        : effectiveTargetWeight > 0
        ? String(effectiveTargetWeight)
        : '';
    const rapidReps = log.actualReps !== '' ? log.actualReps : String(parsedReps.max);

    let nextSets = log.setLogs;
    if (!nextSets || nextSets.length !== log.sets) {
      nextSets = buildDefaultSetLogs(log.sets, rapidWeight, rapidReps);
    } else if (nextPerSet) {
      const hasCustomSets = nextSets.some((s) => s.done || toNumeric(s.reps) > 0);
      nextSets = nextSets.map((s) =>
        hasCustomSets
          ? {
              ...s,
              weight: s.weight !== '' ? s.weight : rapidWeight,
              reps: s.reps !== '' ? s.reps : rapidReps,
            }
          : {
              ...s,
              weight: rapidWeight,
              reps: rapidReps,
            }
      );
    }
    onUpdateLog({
      ...log,
      usePerSet: nextPerSet,
      setLogs: nextSets,
    });
  };

  const updateSingleSet = (
    idx: number,
    patch: Partial<{ weight: string; reps: string; done: boolean }>
  ) => {
    const nextSets = log.setLogs.map((s, i) => {
      if (i !== idx) return s;
      const updated = { ...s, ...patch };
      if (patch.done === true && updated.reps === '') {
        updated.reps = log.actualReps || String(parsedReps.max);
      }
      if (
        patch.done === true &&
        updated.weight === '' &&
        (log.actualWeight !== '' || effectiveTargetWeight > 0)
      ) {
        updated.weight = log.actualWeight !== '' ? log.actualWeight : String(effectiveTargetWeight);
      }
      return updated;
    });
    const allSetsDone = nextSets.every((s) => s.done);
    const anySetDone = nextSets.some((s) => s.done);

    const active = nextSets.filter((s) => s.done || toNumeric(s.reps) > 0);
    let nextW = log.actualWeight;
    let nextR = log.actualReps;
    let nextNote = log.sheetNote;

    if (active.length > 0) {
      const totReps = active.reduce((a, s) => a + toNumeric(s.reps), 0);
      const totTon = active.reduce((a, s) => a + toNumeric(s.weight) * toNumeric(s.reps), 0);
      const hasExplicitZeroWeight = active.some((s) => s.weight === '0');
      if (totReps > 0) {
        nextR = String(Math.round((totReps / log.sets) * 10) / 10);
        if (totTon > 0) {
          nextW = String(Math.round((totTon / totReps) * 10) / 10);
        } else if (hasExplicitZeroWeight) {
          nextW = '0';
        }
      }
      let best1RM = 0;
      nextSets.forEach((s) => {
        const rm = computeEpley1RM(toNumeric(s.weight), toNumeric(s.reps));
        if (rm > best1RM) best1RM = rm;
      });
      nextNote = aggregateHybridSets(nextSets, log.sets, best1RM).sheetNote;
    } else {
      nextW = '';
      nextR = '';
      nextNote = '';
    }

    onUpdateLog({
      ...log,
      setLogs: nextSets,
      actualWeight: nextW,
      actualReps: nextR,
      done: allSetsDone,
      status: allSetsDone ? 'FAIT' : anySetDone || active.length > 0 ? 'EN COURS' : 'À FAIRE',
      sheetNote: nextNote,
      updatedAt: new Date().toISOString(),
    });

    if (patch.done === true) {
      unlockAudio();
      triggerHapticTap();
      if (allSetsDone && !log.done) {
        onExerciseValidated(exerciseIdx, exercise.restSeconds, `${exercise.name} (${exercise.rest})`);
      } else {
        playValidationSound(preferences);
        onStartRestTimer(exercise.restSeconds, `${exercise.name} · Série ${idx + 1}/${log.sets}`);
      }
    }
  };

  // Collapsed 1-line summary for completed exercises (Progressive Focus Mode)
  if (log.done && !isExpanded) {
    const perfSummary =
      log.actualWeight !== '' && toNumeric(log.actualWeight) > 0
        ? `${log.actualWeight} kg × ${log.actualReps || parsedReps.max}`
        : `${log.actualReps || parsedReps.max} ${parsedReps.isTimed ? 's' : 'reps'}`;

    return (
      <button
        type="button"
        onClick={() => {
          triggerHapticTap();
          setIsExpanded(true);
        }}
        className="exercise-collapsed-row"
        aria-expanded={false}
        aria-label={`Modifier ${exercise.name}`}
      >
        <Check size={15} color="var(--accent-jade-bright)" strokeWidth={2.5} style={{ flexShrink: 0 }} />
        <span className="exercise-num done">{numLabel}</span>
        <span
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 13.5,
            fontWeight: 600,
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {exercise.name}
        </span>
        <span
          className="mono"
          style={{ fontSize: 11.5, color: 'var(--text-muted)', flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          {perfSummary}
          {log.actualRpe ? ` · ${log.actualRpe}` : ''}
        </span>
        <ChevronDown size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
      </button>
    );
  }

  return (
    <article
      className={`exercise-block ${exercise.isAbAddOn ? 'is-ab' : ''} ${
        osgood?.disableQuads ? 'is-knee-blocked' : ''
      }`}
    >
      {/* Top Meta Row: Index + Category + Rest Timer */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span className={`exercise-num ${log.done ? 'done' : ''}`}>{numLabel}</span>
          <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>
            {exercise.muscleCategory}
          </span>
          {exercise.isAbAddOn && <span className="tag tag-amber">Abdo</span>}
          {exercise.isKneeSensitive && <span className="tag tag-jade">Osgood</span>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {exercise.isIsometric && exercise.isometricSeconds && (
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                triggerHapticTap();
                onStartRestTimer(exercise.isometricSeconds!, `Isométrie ${exercise.name}`);
              }}
              className="timer-chip accent mono"
            >
              <Timer size={11} /> {exercise.isometricSeconds}s
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              unlockAudio();
              triggerHapticTap();
              onStartRestTimer(exercise.restSeconds, `Repos · ${exercise.name}`);
            }}
            className="timer-chip mono"
            title="Lancer le chronomètre de repos"
          >
            <Clock size={11} /> {exercise.rest}
          </button>
          {log.done && (
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              aria-label="Replier l’exercice"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronUp size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Exercise Title & Target Line */}
      <div style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <h3
            style={{
              margin: 0,
              fontSize: 16.5,
              fontWeight: 700,
              lineHeight: 1.28,
              letterSpacing: '-0.015em',
              color: 'var(--text-primary)',
            }}
          >
            {exercise.name}
          </h3>
          <button
            type="button"
            onClick={() => setShowNotes((s) => !s)}
            aria-label="Consignes coach"
            style={{
              width: 30,
              height: 30,
              borderRadius: 6,
              color: showNotes ? 'var(--accent-vermilion-bright)' : 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Info size={16} />
          </button>
        </div>

        <div
          style={{
            marginTop: 6,
            display: 'flex',
            alignItems: 'center',
            columnGap: 10,
            rowGap: 3,
            flexWrap: 'wrap',
            fontSize: 12,
            color: 'var(--text-secondary)',
          }}
        >
          <span className="mono" style={{ fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
            {log.sets} × {exercise.reps}
          </span>
          <span>{exercise.technique}</span>
          {effectiveTargetWeight > 0 && (
            <span className="mono" style={{ color: 'var(--accent-vermilion-bright)', fontWeight: 600, whiteSpace: 'nowrap' }}>
              Cible {effectiveTargetWeight} kg
            </span>
          )}
        </div>
      </div>

      {/* Coach Notes Disclosure */}
      {showNotes && (
        <div
          style={{
            marginTop: 10,
            padding: '10px 12px',
            borderLeft: '2px solid var(--accent-vermilion)',
            background: 'var(--bg-surface)',
            fontSize: 12.5,
            color: 'var(--text-secondary)',
            lineHeight: 1.5,
          }}
        >
          <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 2 }}>
            {exercise.muscle}
          </div>
          {exercise.notes}
        </div>
      )}

      {/* Osgood Safety Alert */}
      {osgood && osgood.level !== 'green' && (
        <div
          style={{
            marginTop: 10,
            padding: '8px 12px',
            borderLeft: `2px solid ${
              osgood.level === 'red' ? 'var(--accent-crimson)' : 'var(--accent-amber)'
            }`,
            background:
              osgood.level === 'red' ? 'var(--accent-crimson-dim)' : 'var(--accent-amber-dim)',
            fontSize: 12,
            color:
              osgood.level === 'red'
                ? 'var(--accent-crimson-bright)'
                : 'var(--accent-amber-bright)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            lineHeight: 1.4,
          }}
        >
          <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{osgood.action}</span>
        </div>
      )}

      {/* Inline Overload Whisper & Metrics */}
      <div
        style={{
          marginTop: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          fontSize: 11.5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
          <span
            style={{
              fontWeight: 600,
              color:
                overload.type === 'increase_weight'
                  ? 'var(--accent-jade-bright)'
                  : 'var(--text-primary)',
            }}
          >
            {overload.badgeText}
          </span>
          {overload.prevSummary && (
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              ({overload.prevSummary})
            </span>
          )}
        </div>

        {(estimated1RM > 0 || tonnage > 0) && (
          <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11 }}>
            {tonnage > 0 && (
              <span style={{ color: 'var(--text-secondary)' }}>
                {tonnage.toLocaleString('fr-FR')} kg
              </span>
            )}
            {estimated1RM > 0 && (
              <span style={{ color: 'var(--accent-jade-bright)' }}>1RM ~{estimated1RM} kg</span>
            )}
          </div>
        )}
      </div>

      {/* Mode Switch */}
      <div
        style={{
          marginTop: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)' }}>
          {log.usePerSet ? 'Saisie par série' : 'Saisie rapide'}
        </span>
        <button type="button" onClick={togglePerSetMode} className="btn-ghost-link">
          {log.usePerSet ? (
            <>
              Mode rapide <ChevronUp size={13} />
            </>
          ) : (
            <>
              Détail par série <ChevronDown size={13} />
            </>
          )}
        </button>
      </div>

      {/* Hybrid Logging UI */}
      {!log.usePerSet ? (
        <div className="stepper-grid" style={{ marginTop: 6 }}>
          <div className="stepper-box">
            <div className="stepper-label">
              <span>Charge (kg)</span>
              {effectiveTargetWeight > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticTap();
                    onUpdateLog({
                      ...log,
                      actualWeight: String(effectiveTargetWeight),
                      status: log.done ? 'FAIT' : 'EN COURS',
                      sheetNote: undefined,
                      updatedAt: new Date().toISOString(),
                    });
                  }}
                  className="mono"
                  style={{ fontSize: 10.5, color: 'var(--accent-vermilion-bright)', fontWeight: 600 }}
                >
                  Cible {effectiveTargetWeight}
                </button>
              )}
            </div>
            <div className="stepper-row">
              <button
                type="button"
                className="step-btn"
                onClick={() => adjustWeight(-weightStep)}
                aria-label={`Diminuer charge de ${weightStep} kg`}
              >
                −
              </button>
              <input
                type="text"
                inputMode="decimal"
                placeholder={effectiveTargetWeight > 0 ? String(effectiveTargetWeight) : '0'}
                value={log.actualWeight}
                onChange={(e) =>
                  onUpdateLog({
                    ...log,
                    actualWeight: sanitizeDecimalInput(e.target.value),
                    status: log.done ? 'FAIT' : 'EN COURS',
                    sheetNote: undefined,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="step-input"
              />
              <button
                type="button"
                className="step-btn"
                onClick={() => adjustWeight(weightStep)}
                aria-label={`Augmenter charge de ${weightStep} kg`}
              >
                +
              </button>
            </div>
          </div>

          <div className="stepper-box">
            <div className="stepper-label">
              <span>{parsedReps.isTimed ? 'Temps (sec)' : 'Reps / série'}</span>
              <button
                type="button"
                onClick={() => {
                  triggerHapticTap();
                  onUpdateLog({
                    ...log,
                    actualReps: String(parsedReps.max),
                    status: log.done ? 'FAIT' : 'EN COURS',
                    sheetNote: undefined,
                    updatedAt: new Date().toISOString(),
                  });
                }}
                className="mono"
                style={{ fontSize: 10.5, color: 'var(--text-secondary)', fontWeight: 600 }}
              >
                Max {parsedReps.max}
              </button>
            </div>
            <div className="stepper-row">
              <button
                type="button"
                className="step-btn"
                onClick={() => adjustReps(parsedReps.isTimed ? -5 : -1)}
                aria-label="Diminuer répétitions"
              >
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder={String(parsedReps.max)}
                value={log.actualReps}
                onChange={(e) =>
                  onUpdateLog({
                    ...log,
                    actualReps: sanitizeIntegerInput(e.target.value),
                    status: log.done ? 'FAIT' : 'EN COURS',
                    sheetNote: undefined,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="step-input"
              />
              <button
                type="button"
                className="step-btn"
                onClick={() => adjustReps(parsedReps.isTimed ? 5 : 1)}
                aria-label="Augmenter répétitions"
              >
                +
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="perset-panel">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '36px 1fr 1fr 44px',
              gap: 8,
              fontSize: 10.5,
              fontWeight: 600,
              color: 'var(--text-muted)',
              textAlign: 'center',
            }}
          >
            <span>#</span>
            <span>Charge (kg)</span>
            <span>{parsedReps.isTimed ? 'Sec' : 'Reps'}</span>
            <span>OK</span>
          </div>
          {log.setLogs.map((s, idx) => (
            <div key={s.setIndex} className="perset-row">
              <span className="mono" style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                S{s.setIndex}
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={s.weight}
                placeholder={effectiveTargetWeight > 0 ? String(effectiveTargetWeight) : '0'}
                onChange={(e) => updateSingleSet(idx, { weight: sanitizeDecimalInput(e.target.value) })}
                className="perset-input"
              />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={s.reps}
                placeholder={String(parsedReps.max)}
                onChange={(e) => updateSingleSet(idx, { reps: sanitizeIntegerInput(e.target.value) })}
                className="perset-input"
              />
              <button
                type="button"
                onClick={() => updateSingleSet(idx, { done: !s.done })}
                className={`perset-check ${s.done ? 'checked' : ''}`}
                aria-label={`Valider série ${s.setIndex}`}
              >
                <Check size={16} strokeWidth={2.75} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* RPE Selector */}
      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)' }}>
          Effort perçu (RPE)
        </div>
        <div className="rpe-row">
          {RPE_OPTIONS.map((rpe) => {
            const active = log.actualRpe === rpe;
            return (
              <button
                key={rpe}
                type="button"
                onClick={() => {
                  triggerHapticTap();
                  onUpdateLog({
                    ...log,
                    actualRpe: active ? '' : rpe,
                    updatedAt: new Date().toISOString(),
                  });
                }}
                className={`rpe-pill ${active ? 'active' : ''}`}
              >
                {rpe}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Validate Action */}
      <div style={{ marginTop: 14 }}>
        <button
          type="button"
          onClick={toggleDone}
          className={`btn-validate ${log.done ? 'done' : ''}`}
        >
          <Check size={16} strokeWidth={2.75} />
          {log.done ? 'Validé — marquer à faire' : `Valider · Repos ${exercise.rest}`}
        </button>
      </div>
    </article>
  );
}
