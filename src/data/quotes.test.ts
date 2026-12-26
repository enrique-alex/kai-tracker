import { describe, expect, it } from 'vitest';
import { ANIME_QUOTES, getCompletionQuote, getSessionQuote } from './quotes';

describe('Curated Anime Transformation Quotes', () => {
  it('contains rich non-empty French quotes across all 4 contexts', () => {
    const contexts = ['forge', 'peak', 'deload', 'complete'] as const;
    for (const ctx of contexts) {
      const pool = ANIME_QUOTES.filter((q) => q.context === ctx);
      expect(pool.length).toBeGreaterThanOrEqual(3);
      for (const q of pool) {
        expect(q.text.trim().length).toBeGreaterThan(20);
        expect(q.character.trim().length).toBeGreaterThan(0);
        expect(q.anime.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('selects context-specific quotes and rotates cleanly on shuffleOffset', () => {
    const forge0 = getSessionQuote('S18', 0, false, false, 0);
    const forge1 = getSessionQuote('S18', 0, false, false, 1);
    expect(forge0.context).toBe('forge');
    expect(forge1.context).toBe('forge');
    expect(forge1.id).not.toBe(forge0.id);

    const peak = getSessionQuote('S23', 1, true, false, 0);
    expect(peak.context).toBe('peak');

    const deload = getSessionQuote('S24', 0, false, true, 0);
    expect(deload.context).toBe('deload');

    const done = getCompletionQuote('S17', 2);
    expect(done.context).toBe('complete');
  });
});
