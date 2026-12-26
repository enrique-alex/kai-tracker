import { useState } from 'react';
import { CloudUpload, Droplets } from 'lucide-react';
import type { BiometricEntry, WeekId } from '../types/workout';
import { triggerHapticTap } from '../utils/audio';
import { applyOsgoodKneeRule, sanitizeDecimalInput, toNumeric } from '../utils/calculations';
import { BiometricsTrendChart } from './Charts';

interface BiometricsViewProps {
  selectedWeekId: WeekId;
  biometrics: BiometricEntry[];
  hasSyncConfigured: boolean;
  onUpdateEntry: (idx: number, patch: Partial<BiometricEntry>) => void;
  onSyncNow: () => void;
}

export function BiometricsView({
  selectedWeekId,
  biometrics,
  hasSyncConfigured,
  onUpdateEntry,
  onSyncNow,
}: BiometricsViewProps) {
  const defaultIdx = Math.max(
    0,
    biometrics.findIndex((b) => b.weekId === selectedWeekId)
  );
  const [selectedOverride, setSelectedOverride] = useState<{
    baseWeek: WeekId;
    idx: number;
  } | null>(null);
  const selectedIdx =
    selectedOverride && selectedOverride.baseWeek === selectedWeekId
      ? selectedOverride.idx
      : defaultIdx;
  const setSelectedIdx = (idx: number) => setSelectedOverride({ baseWeek: selectedWeekId, idx });

  const weights = biometrics.map((b) => toNumeric(b.weight)).filter((n) => n > 0);
  const waists = biometrics.map((b) => toNumeric(b.waist)).filter((n) => n > 0);
  const arms = biometrics.map((b) => toNumeric(b.arm)).filter((n) => n > 0);
  const knees = biometrics
    .filter((b) => b.kneePain !== '' && !Number.isNaN(Number(String(b.kneePain).replace(',', '.'))))
    .map((b) => toNumeric(b.kneePain));

  const weightDelta =
    weights.length >= 2 ? Math.round((weights[weights.length - 1] - weights[0]) * 10) / 10 : 0;
  const waistDelta =
    waists.length >= 2 ? Math.round((waists[waists.length - 1] - waists[0]) * 10) / 10 : 0;
  const avgArm =
    arms.length > 0 ? Math.round((arms.reduce((a, b) => a + b, 0) / arms.length) * 10) / 10 : 0;
  const avgKnee =
    knees.length > 0 ? Math.round((knees.reduce((a, b) => a + b, 0) / knees.length) * 10) / 10 : 0;

  const current = biometrics[selectedIdx] ?? biometrics[0];
  const prevWeight = selectedIdx > 0 ? toNumeric(biometrics[selectedIdx - 1]?.weight) : 0;
  const currWeight = toNumeric(current.weight);
  const weeklyWeightDiff =
    prevWeight > 0 && currWeight > 0 ? Math.round((currWeight - prevWeight) * 10) / 10 : null;

  const kneeRule =
    current.kneePain !== '' ? applyOsgoodKneeRule(toNumeric(current.kneePain)) : null;

  return (
    <div className="editorial-flow">
      {/* Header + Hairline Metric Strip */}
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
          Suivi corporel
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
          Relevé hebdomadaire à jeun · Seuil Osgood ≤ 2/10
        </p>

        <div className="metric-strip">
          <div className="metric-cell">
            <div className="metric-label">Poids Δ</div>
            <div
              className="metric-val"
              style={{ color: weightDelta <= 0 ? 'var(--accent-jade-bright)' : 'var(--accent-amber-bright)' }}
            >
              {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
            </div>
            <div className="metric-sub">Cible −0,4 à −0,5/sem</div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Taille Δ</div>
            <div className="metric-val">
              {waistDelta > 0 ? `+${waistDelta}` : waistDelta} cm
            </div>
            <div className="metric-sub">Nombril à jeun</div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Bras</div>
            <div className="metric-val">{avgArm > 0 ? `${avgArm} cm` : '—'}</div>
            <div className="metric-sub">Moyenne contracté</div>
          </div>

          <div className="metric-cell">
            <div className="metric-label">Genou G</div>
            <div
              className="metric-val"
              style={{
                color:
                  avgKnee >= 5
                    ? 'var(--accent-crimson-bright)'
                    : avgKnee >= 3
                    ? 'var(--accent-amber-bright)'
                    : 'var(--accent-jade-bright)',
              }}
            >
              {knees.length > 0 ? `${avgKnee}/10` : '—'}
            </div>
            <div className="metric-sub">Moyenne déclarée</div>
          </div>
        </div>
      </section>

      {/* Trend Chart */}
      <section className="editorial-section" style={{ borderTop: 'none' }}>
        <h3 className="section-heading" style={{ marginBottom: 12 }}>
          Courbes poids &amp; taille
        </h3>
        <BiometricsTrendChart biometrics={biometrics} />
      </section>

      {/* Week Selector */}
      <div className="pill-scroller" role="tablist" aria-label="Semaine biométrie">
        {biometrics.map((b, idx) => {
          const active = idx === selectedIdx;
          const filled = b.weight !== '' || b.waist !== '' || b.kneePain !== '';
          return (
            <button
              key={b.weekId}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                triggerHapticTap();
                setSelectedIdx(idx);
              }}
              className={`week-pill ${active ? 'active' : ''}`}
            >
              <span className="week-pill-label">{b.weekId}</span>
              <span
                className="week-pill-meta"
                style={{ color: filled ? 'var(--accent-jade-bright)' : undefined }}
              >
                {b.weight ? `${b.weight} kg` : 'Vide'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Entry Form */}
      <section style={{ padding: '18px 0 8px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
              {current.weekLabel} — Bilan dimanche
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
              Protéines 160–170 g/j · Carb cycling
            </p>
          </div>
          {weeklyWeightDiff !== null && (
            <span className={`tag mono ${weeklyWeightDiff <= 0 ? 'tag-jade' : 'tag-amber'}`}>
              Δ {weeklyWeightDiff > 0 ? `+${weeklyWeightDiff}` : weeklyWeightDiff} kg
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Date
            </label>
            <input
              type="date"
              value={current.date}
              onChange={(e) => onUpdateEntry(selectedIdx, { date: e.target.value })}
              className="field-input mono"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--accent-vermilion-bright)', marginBottom: 4 }}>
              Poids à jeun (kg)
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="ex : 82.8"
              value={current.weight}
              onChange={(e) => onUpdateEntry(selectedIdx, { weight: sanitizeDecimalInput(e.target.value) })}
              className="field-input mono"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Tour de taille (cm)
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="ex : 84.5"
              value={current.waist}
              onChange={(e) => onUpdateEntry(selectedIdx, { waist: sanitizeDecimalInput(e.target.value) })}
              className="field-input mono"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
              Poitrine (cm)
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="104"
              value={current.chest}
              onChange={(e) => onUpdateEntry(selectedIdx, { chest: sanitizeDecimalInput(e.target.value) })}
              className="field-input mono"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
              Bras (cm)
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="39.2"
              value={current.arm}
              onChange={(e) => onUpdateEntry(selectedIdx, { arm: sanitizeDecimalInput(e.target.value) })}
              className="field-input mono"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
              Cuisse (cm)
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="59.5"
              value={current.thigh}
              onChange={(e) => onUpdateEntry(selectedIdx, { thigh: sanitizeDecimalInput(e.target.value) })}
              className="field-input mono"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Douleur genou G (/10)
            </label>
            <select
              value={current.kneePain}
              onChange={(e) => onUpdateEntry(selectedIdx, { kneePain: e.target.value })}
              className="field-input mono"
            >
              <option value="">—</option>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
                <option key={v} value={String(v)}>
                  {v} / 10
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Douleur lombaire (/10)
            </label>
            <select
              value={current.lumbarPain}
              onChange={(e) => onUpdateEntry(selectedIdx, { lumbarPain: e.target.value })}
              className="field-input mono"
            >
              <option value="">—</option>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
                <option key={v} value={String(v)}>
                  {v} / 10
                </option>
              ))}
            </select>
          </div>
        </div>

        {kneeRule && (
          <div
            style={{
              padding: '8px 12px',
              borderLeft: `2px solid ${
                kneeRule.level === 'red'
                  ? 'var(--accent-crimson)'
                  : kneeRule.level === 'amber'
                  ? 'var(--accent-amber)'
                  : 'var(--accent-jade)'
              }`,
              background:
                kneeRule.level === 'red'
                  ? 'var(--accent-crimson-dim)'
                  : kneeRule.level === 'amber'
                  ? 'var(--accent-amber-dim)'
                  : 'var(--accent-jade-dim)',
              fontSize: 12,
              color: 'var(--text-secondary)',
              lineHeight: 1.4,
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>{kneeRule.title} :</strong>{' '}
            {kneeRule.action}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Adhérence nutrition (%)
            </label>
            <select
              value={current.nutritionAdherence}
              onChange={(e) => onUpdateEntry(selectedIdx, { nutritionAdherence: e.target.value })}
              className="field-input mono"
            >
              <option value="">—</option>
              {['100', '95', '90', '85', '80', '75', '70'].map((pct) => (
                <option key={pct} value={pct}>
                  {pct}%
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onUpdateEntry(selectedIdx, { creatineWater: !current.creatineWater });
            }}
            className="btn-secondary"
            style={{
              minHeight: 42,
              background: current.creatineWater ? 'var(--accent-jade-dim)' : 'transparent',
              borderColor: current.creatineWater
                ? 'rgba(61, 158, 122, 0.45)'
                : 'var(--border-strong)',
              color: current.creatineWater ? 'var(--accent-jade-bright)' : 'var(--text-secondary)',
            }}
          >
            <Droplets size={15} />
            {current.creatineWater ? 'Créatine + eau : OK' : 'Créatine + eau'}
          </button>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
            Notes &amp; ressentis
          </label>
          <textarea
            rows={2}
            placeholder="Sommeil, énergie, sensations genou..."
            value={current.notes}
            onChange={(e) => onUpdateEntry(selectedIdx, { notes: e.target.value })}
            className="field-input"
            style={{ resize: 'vertical', minHeight: 68 }}
          />
        </div>

        {hasSyncConfigured && (
          <button
            type="button"
            onClick={() => {
              triggerHapticTap();
              onSyncNow();
            }}
            className="btn-primary"
          >
            <CloudUpload size={16} />
            Synchroniser vers Google Sheet
          </button>
        )}
      </section>
    </div>
  );
}
