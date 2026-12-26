import type { WeekId } from '../types/workout';

export type QuoteContext = 'forge' | 'peak' | 'deload' | 'complete';

export interface AnimeQuote {
  id: string;
  text: string;
  character: string;
  anime: string;
  context: QuoteContext;
}

export const ANIME_QUOTES: AnimeQuote[] = [
  // Forge (12 quotes) — discipline, repetition, physical transformation
  {
    id: 'f1',
    text: 'Un seul objectif, répété chaque jour jusqu’à ce que le corps et l’esprit ne fassent plus qu’un.',
    character: 'Miyamoto Musashi',
    anime: 'Vagabond',
    context: 'forge',
  },
  {
    id: 'f2',
    text: 'La force n’est pas un don. Elle se forge dans les séries que les autres arrêtent trop tôt.',
    character: 'Baki Hanma',
    anime: 'Baki',
    context: 'forge',
  },
  {
    id: 'f3',
    text: 'Personne n’est né fort. C’est en encaissant la charge jour après jour qu’on change de corps.',
    character: 'Ippo Makunouchi',
    anime: 'Hajime no Ippo',
    context: 'forge',
  },
  {
    id: 'f4',
    text: 'Le talent est quelque chose qu’on fait éclore. L’instinct est quelque chose qu’on polit.',
    character: 'Tooru Oikawa',
    anime: 'Haikyuu!!',
    context: 'forge',
  },
  {
    id: 'f5',
    text: 'Si tu refuses d’écouter tes excuses, ton corps finira par suivre la direction que tu lui imposes.',
    character: 'Sung Jin-Woo',
    anime: 'Solo Leveling',
    context: 'forge',
  },
  {
    id: 'f6',
    text: 'Le travail acharné bat le talent quand le talent refuse de souffrir sous la barre.',
    character: 'Rock Lee',
    anime: 'Naruto',
    context: 'forge',
  },
  {
    id: 'f7',
    text: 'Détruis celui que tu étais hier. Une seule répétition propre à la fois.',
    character: 'Yoichi Isagi',
    anime: 'Blue Lock',
    context: 'forge',
  },
  {
    id: 'f8',
    text: 'Même quand le genou tire ou que le souffle manque, la rigueur décide de la forme que tu auras dans huit semaines.',
    character: 'Guts',
    anime: 'Berserk',
    context: 'forge',
  },
  {
    id: 'f9',
    text: 'Brûle ton cœur, reste droit dans ta posture, et termine chaque série sans tricher.',
    character: 'Kyojuro Rengoku',
    anime: 'Demon Slayer',
    context: 'forge',
  },
  {
    id: 'f10',
    text: 'Il n’existe aucun raccourci. Seulement la sueur, la patience, et la constance.',
    character: 'Thorfinn',
    anime: 'Vinland Saga',
    context: 'forge',
  },
  {
    id: 'f11',
    text: 'Ne cherche pas la facilité. Cherche le contrôle parfait à chaque millimètre de la descente.',
    character: 'Satoru Gojo',
    anime: 'Jujutsu Kaisen',
    context: 'forge',
  },
  {
    id: 'f12',
    text: 'Protéger son corps, c’est durer plus longtemps que tous ceux qui se brûlent en une semaine.',
    character: 'Ichigo Kurosaki',
    anime: 'Bleach',
    context: 'forge',
  },

  // Peak (4 quotes) — S23 high intensity
  {
    id: 'p1',
    text: 'Dépasse la limite que tu pensais infranchissable. Tout ce que tu as bâti mène à cette semaine.',
    character: 'Might Guy',
    anime: 'Naruto Shippuden',
    context: 'peak',
  },
  {
    id: 'p2',
    text: 'Ne te retiens plus. Quand la technique est propre, laisse parler toute la puissance accumulée.',
    character: 'Baki Hanma',
    anime: 'Baki',
    context: 'peak',
  },
  {
    id: 'p3',
    text: 'À l’instant où tu veux lâcher la barre, c’est exactement là que la vraie transformation commence.',
    character: 'Mamoru Takamura',
    anime: 'Hajime no Ippo',
    context: 'peak',
  },
  {
    id: 'p4',
    text: 'Monte encore d’un niveau. Personne ne viendra faire cette dernière série à ta place.',
    character: 'Sung Jin-Woo',
    anime: 'Solo Leveling',
    context: 'peak',
  },

  // Deload (3 quotes) — S24 recovery & reveal
  {
    id: 'd1',
    text: 'Le sabre qui ne repose jamais finit par se fendre. Récupère avec autant de discipline que tu forces.',
    character: 'Takuan Sōhō',
    anime: 'Vagabond',
    context: 'deload',
  },
  {
    id: 'd2',
    text: 'Un vrai guerrier ne confond jamais la fatigue et le progrès. Laisse le travail accompli se révéler.',
    character: 'Thors',
    anime: 'Vinland Saga',
    context: 'deload',
  },
  {
    id: 'd3',
    text: 'Baisse la charge, nettoie chaque geste. C’est dans le calme qu’apparaît le physique forgé.',
    character: 'Kisuke Urahara',
    anime: 'Bleach',
    context: 'deload',
  },

  // Complete (5 quotes) — 7/7 session done
  {
    id: 'c1',
    text: 'Séance gravée dans la roche. Ceux qui réussissent reviennent demain sans faire de bruit.',
    character: 'Miyamoto Musashi',
    anime: 'Vagabond',
    context: 'complete',
  },
  {
    id: 'c2',
    text: 'Un pas de plus loin de l’ancien toi. Hydrate-toi, mange tes protéines, dors profondément.',
    character: 'Sung Jin-Woo',
    anime: 'Solo Leveling',
    context: 'complete',
  },
  {
    id: 'c3',
    text: 'La douleur passe. La discipline que tu viens d’honorer reste sur toi.',
    character: 'Guts',
    anime: 'Berserk',
    context: 'complete',
  },
  {
    id: 'c4',
    text: 'Ce n’est jamais un grand miracle qui transforme un corps : c’est la somme de séances comme celle-ci.',
    character: 'Kamogawa Genji',
    anime: 'Hajime no Ippo',
    context: 'complete',
  },
  {
    id: 'c5',
    text: 'Contrat rempli. Tu peux sortir la tête haute — la progression est déjà actée.',
    character: 'Kento Nanami',
    anime: 'Jujutsu Kaisen',
    context: 'complete',
  },
];

function weekSeed(weekId: WeekId): number {
  const n = Number(weekId.replace(/\D/g, ''));
  return Number.isFinite(n) ? n : 17;
}

export function getSessionQuote(
  weekId: WeekId,
  workoutIdx: number,
  isPeak: boolean,
  isDeload: boolean,
  shuffleOffset = 0
): AnimeQuote {
  const ctx: QuoteContext = isDeload ? 'deload' : isPeak ? 'peak' : 'forge';
  const pool = ANIME_QUOTES.filter((q) => q.context === ctx);
  const idx = Math.abs(weekSeed(weekId) * 3 + workoutIdx + shuffleOffset) % pool.length;
  return pool[idx];
}

export function getCompletionQuote(weekId: WeekId, workoutIdx: number): AnimeQuote {
  const pool = ANIME_QUOTES.filter((q) => q.context === 'complete');
  const idx = Math.abs(weekSeed(weekId) * 2 + workoutIdx) % pool.length;
  return pool[idx];
}
