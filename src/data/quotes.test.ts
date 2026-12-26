import { describe, expect, it } from 'vitest';
import {
  ANIME_QUOTES,
  getCompletionQuote,
  getDailyReflectionQuote,
  getSessionQuote,
} from './quotes';

describe('Curated Anime Transformation Quotes (Corps · Mental · Esprit)', () => {
  it('contains 50+ non-empty French quotes balanced across all 4 contexts and 3 pillars', () => {
    expect(ANIME_QUOTES.length).toBeGreaterThanOrEqual(50);

    const contexts = ['forge', 'peak', 'deload', 'complete'] as const;
    for (const ctx of contexts) {
      const pool = ANIME_QUOTES.filter((q) => q.context === ctx);
      expect(pool.length).toBeGreaterThanOrEqual(4);
      for (const q of pool) {
        expect(q.text.trim().length).toBeGreaterThan(20);
        expect(q.character.trim().length).toBeGreaterThan(0);
        expect(q.anime.trim().length).toBeGreaterThan(0);
      }
    }

    const pillars = ['corps', 'mental', 'esprit'] as const;
    for (const pillar of pillars) {
      const pool = ANIME_QUOTES.filter((q) => q.pillar === pillar);
      expect(pool.length).toBeGreaterThanOrEqual(15);
    }

    expect(ANIME_QUOTES.filter((q) => q.anime === 'Vinland Saga').length).toBeGreaterThanOrEqual(5);
    expect(ANIME_QUOTES.filter((q) => q.anime === 'Parasyte').length).toBeGreaterThanOrEqual(5);
  });

  it('selects context-specific and pillar-filtered quotes and rotates cleanly on shuffleOffset', () => {
    const forge0 = getSessionQuote('S18', 0, false, false, 'all', 0);
    const forge1 = getSessionQuote('S18', 0, false, false, 'all', 1);
    expect(forge0.context).toBe('forge');
    expect(forge1.context).toBe('forge');
    expect(forge1.id).not.toBe(forge0.id);

    const corps = getSessionQuote('S18', 0, false, false, 'corps', 0);
    expect(corps.pillar).toBe('corps');
    expect(corps.context).toBe('forge');

    const mental = getSessionQuote('S18', 0, false, false, 'mental', 0);
    expect(mental.pillar).toBe('mental');
    expect(mental.context).toBe('forge');

    const esprit = getSessionQuote('S18', 0, false, false, 'esprit', 0);
    expect(esprit.pillar).toBe('esprit');
    expect(esprit.context).toBe('forge');

    const peak = getSessionQuote('S23', 1, true, false, 'all', 0);
    expect(peak.context).toBe('peak');

    const deload = getSessionQuote('S24', 0, false, true, 'all', 0);
    expect(deload.context).toBe('deload');

    const daily0 = getDailyReflectionQuote('2026-12-26', 0);
    const daily1 = getDailyReflectionQuote('2026-12-26', 1);
    expect(daily0.context).not.toBe('complete');
    expect(['mental', 'esprit']).toContain(daily0.pillar);
    expect(['mental', 'esprit']).toContain(daily1.pillar);
    expect(daily1.id).not.toBe(daily0.id);

    const done = getCompletionQuote('S17', 2);
    expect(done.context).toBe('complete');
  });
});

