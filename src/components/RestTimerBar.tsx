import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';

interface RestTimerBarProps {
  label: string;
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTogglePause: () => void;
  onAdjust: (delta: number) => void;
  onReset: () => void;
  onClose: () => void;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RestTimerBar({
  label,
  remainingSeconds,
  totalSeconds,
  isRunning,
  soundEnabled,
  onToggleSound,
  onTogglePause,
  onAdjust,
  onReset,
  onClose,
}: RestTimerBarProps) {
  const isFinished = remainingSeconds <= 0;
  const pct =
    totalSeconds > 0 ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100)) : 0;

  return (
    <div
      className={`rest-timer-bar ${isFinished ? 'finished' : ''}`}
      role="region"
      aria-label="Chronomètre de repos"
    >
      <div className="rest-timer-progress">
        <div className="rest-timer-progress-fill" style={{ width: `${isFinished ? 100 : pct}%` }} />
      </div>

      <div style={{ padding: '10px 12px 11px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              color: isFinished ? 'var(--accent-jade-bright)' : 'var(--text-secondary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              minWidth: 0,
              flex: 1,
            }}
          >
            {isFinished ? `Repos terminé · ${label}` : label}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Couper le son du chrono' : 'Activer le son du chrono'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'transparent',
                color: soundEnabled ? 'var(--text-secondary)' : 'var(--accent-vermilion-bright)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le chronomètre"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'transparent',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span
            className="mono"
            style={{
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: isFinished ? 'var(--accent-jade-bright)' : 'var(--text-primary)',
            }}
          >
            {isFinished ? 'Prêt' : formatClock(remainingSeconds)}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => onAdjust(-15)}
              aria-label="Retirer 15 secondes"
              className="timer-chip mono"
              style={{ minHeight: 34, padding: '0 9px' }}
            >
              −15s
            </button>
            <button
              type="button"
              onClick={() => onAdjust(15)}
              aria-label="Ajouter 15 secondes"
              className="timer-chip mono"
              style={{ minHeight: 34, padding: '0 9px' }}
            >
              +15s
            </button>
            <button
              type="button"
              onClick={isFinished ? onReset : onTogglePause}
              aria-label={isFinished ? 'Relancer le chrono' : isRunning ? 'Pause' : 'Reprendre'}
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: isFinished ? 'var(--accent-jade)' : 'var(--text-primary)',
                color: 'var(--bg-canvas)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isFinished ? <RotateCcw size={16} /> : isRunning ? <Pause size={16} /> : <Play size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
