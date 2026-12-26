import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { PROTOCOL_CARDS, WEEKS_META } from '../data/program';
import { getDailyReflectionQuote, PILLAR_LABELS } from '../data/quotes';
import type { AppPreferences, BiometricEntry, ExerciseLog, WeekId } from '../types/workout';
import { triggerHapticTap } from '../utils/audio';
import { computeGlobalStats, computeMuscleVolumeForWeek } from '../utils/calculations';
import { Lift1RMChart, TonnageChart } from './Charts';

interface OverviewViewProps {
  selectedWeekId: WeekId;
  logs: Record<string, ExerciseLog>;
  biometrics: BiometricEntry[];
  preferences: AppPreferences;
  onOpenWeek: (weekId: WeekId) => void;
}

export function OverviewView({
  selectedWeekId,
  logs,
  biometrics,
  preferences,
  onOpenWeek,
}: OverviewViewProps) {
  const [volumeWeek, setVolumeWeek] = useState<WeekId>(selectedWeekId);
  const [openProtocolId, setOpenProtocolId] = useState<string | null>(null);
  const [dailyOffset, setDailyOffset] = useState(0);
  const stats = computeGlobalStats(logs, biometrics);
  const muscleVolume = computeMuscleVolumeForWeek(volumeWeek, logs);

  const [todayKey] = useState(() => new Date().toISOString().slice(0, 10));
  const dailyQuote = getDailyReflectionQuote(todayKey, dailyOffset);

  return (
    <div className="editorial-flow">
      {/* Page Title */}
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
          Bilan Phase 3
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
          Phase 3 · S17–S24 · Progression, volume et protocoles
        </p>

        {/* Editorial Hairline Metric Strip (No 2x2 Bento Cards) */}
        <div className="metric-strip">
          <div className="metric-cell">
            <div className="metric-label">Complétion</div>
            <div className="metric-val" style={{ color: 'var(--accent-bronze-bright)' }}>
              {stats.globalCompletionPct.toFixed(1)}%
            </div>
            <div className="metric-sub">
              {stats.completedExercises}/{stats.totalExercises} exercices
            </div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Séries</div>
            <div className="metric-val" style={{ color: 'var(--accent-jade-bright)' }}>
              {stats.totalSetsCompleted}
            </div>
            <div className="metric-sub">sur {stats.totalSetsPlanned} prévues</div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Tonnage</div>
            <div className="metric-val">
              {(stats.totalTonnage / 1000).toFixed(1)}t
            </div>
            <div className="metric-sub">{stats.totalTonnage.toLocaleString('fr-FR')} kg</div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Séances</div>
            <div className="metric-val">
              {stats.muscuSessionsCompleted}
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>/32</span>
            </div>
            <div className="metric-sub">
              {stats.abBlocksCompleted}/{stats.abBlocksPlanned} blocs abdo
            </div>
          </div>
        </div>

        {preferences.quotesEnabled && (
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              setDailyOffset((n) => n + 1);
            }}
            aria-label="Changer la pensée du jour"
            style={{
              width: '100%',
              marginTop: 18,
              padding: '6px 0 6px 12px',
              borderLeft: '2px solid var(--accent-bronze)',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--accent-bronze-bright)',
              }}
            >
              Pensée du jour · {PILLAR_LABELS[dailyQuote.pillar]}
            </span>
            <span
              style={{
                fontSize: 13,
                lineHeight: 1.45,
                color: 'var(--text-primary)',
                fontStyle: 'italic',
              }}
            >
              « {dailyQuote.text} »
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
              — {dailyQuote.character} · {dailyQuote.anime}
            </span>
          </button>
        )}
      </section>

      {/* Weekly Tonnage Chart */}
      <section className="editorial-section" style={{ borderTop: 'none' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <h3 className="section-heading">Volume hebdomadaire</h3>
          <span className="tag tag-jade">S24 Deload</span>
        </div>
        <TonnageChart weeklyStats={stats.weeklyStats} />
      </section>

      {/* 1RM Progression Chart */}
      <section className="editorial-section">
        <h3 className="section-heading" style={{ marginBottom: 12 }}>
          Force &amp; 1RM estimé (Epley)
        </h3>
        <Lift1RMChart logs={logs} />
      </section>

      {/* Effective Sets by Muscle */}
      <section className="editorial-section">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <h3 className="section-heading">Séries par groupe musculaire</h3>
          <select
            value={volumeWeek}
            onChange={(e) => setVolumeWeek(e.target.value as WeekId)}
            className="field-input"
            aria-label="Choisir la semaine pour le volume musculaire"
            style={{ width: 'auto', minHeight: 34, padding: '4px 10px', fontSize: 12, fontWeight: 600 }}
          >
            {WEEKS_META.map((w) => (
              <option key={w.id} value={w.id}>
                {w.tabLabel}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {muscleVolume.map((mv) => {
            const pct = mv.plannedSets > 0 ? Math.round((mv.completedSets / mv.plannedSets) * 100) : 0;
            return (
              <div key={mv.category}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 12.5,
                    marginBottom: 5,
                  }}
                >
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                    {mv.category}
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: 11.5,
                      color: pct === 100 ? 'var(--accent-jade-bright)' : 'var(--text-secondary)',
                    }}
                  >
                    {mv.completedSets}/{mv.plannedSets}
                  </span>
                </div>
                <div style={{ height: 2, background: 'var(--border-subtle)', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${pct}%`,
                      background:
                        pct === 100 ? 'var(--accent-jade)' : 'var(--accent-bronze)',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Progression Rows */}
      <section className="editorial-section">
        <h3 className="section-heading" style={{ marginBottom: 10 }}>
          Calendrier S17–S24
        </h3>
        <div className="accordion-list">
          {stats.weeklyStats.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                triggerHapticTap();
                onOpenWeek(w.id);
              }}
              className="accordion-item"
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '13px 0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {w.tabLabel}
                  </span>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    RPE {w.rpeTarget}
                  </span>
                  {w.isPeak && <span className="tag tag-bronze">Pic</span>}
                  {w.isDeload && <span className="tag tag-jade">Deload</span>}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                  {w.setsDone}/{w.setsTotal} séries · {w.tonnage.toLocaleString('fr-FR')} kg ·{' '}
                  {w.cardioPlan}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <div style={{ textAlign: 'right' }} className="mono">
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 700,
                      color:
                        w.completionPct === 100
                          ? 'var(--accent-jade-bright)'
                          : 'var(--text-primary)',
                    }}
                  >
                    {w.completionPct}%
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {w.muscuDone}/4
                  </div>
                </div>
                <ArrowRight size={15} color="var(--text-muted)" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Collapsible Protocols Accordion */}
      <section className="editorial-section">
        <h3 className="section-heading" style={{ marginBottom: 10 }}>
          Protocoles d’entraînement
        </h3>
        <div className="accordion-list">
          {PROTOCOL_CARDS.map((card) => {
            const isOpen = openProtocolId === card.id;
            return (
              <div key={card.id} className="accordion-item">
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticTap();
                    setOpenProtocolId(isOpen ? null : card.id);
                  }}
                  className="accordion-trigger"
                  aria-expanded={isOpen}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 600,
                        color: 'var(--text-muted)',
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                      }}
                    >
                      {card.badge}
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                      {card.title}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  ) : (
                    <ChevronDown size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  )}
                </button>
                {isOpen && (
                  <div className="accordion-body">
                    <p style={{ margin: '0 0 8px' }}>{card.summary}</p>
                    <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                      {card.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
