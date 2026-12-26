import type { QuoteFilter, QuotePillar, WeekId } from '../types/workout';

export type QuoteContext = 'forge' | 'peak' | 'deload' | 'complete';

export interface AnimeQuote {
  id: string;
  text: string;
  character: string;
  anime: string;
  pillar: QuotePillar;
  context: QuoteContext;
}

export const PILLAR_LABELS: Record<QuoteFilter, string> = {
  all: 'Tous',
  corps: 'Corps',
  mental: 'Mental',
  esprit: 'Esprit',
};

export const ANIME_QUOTES: AnimeQuote[] = [
  // =========================================================
  // CORPS (16) — Forge physique, charge, constance, intensité
  // =========================================================
  {
    id: 'co1',
    text: 'La force n’est pas un don. Elle se forge dans les séries que les autres arrêtent trop tôt.',
    character: 'Baki Hanma',
    anime: 'Baki',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co2',
    text: 'Personne n’est né fort. C’est en encaissant la charge jour après jour qu’on change de corps.',
    character: 'Ippo Makunouchi',
    anime: 'Hajime no Ippo',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co3',
    text: 'Le talent est quelque chose qu’on fait éclore. L’instinct est quelque chose qu’on polit.',
    character: 'Tooru Oikawa',
    anime: 'Haikyuu!!',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co4',
    text: 'Le travail acharné bat le talent quand le talent refuse de souffrir sous la barre.',
    character: 'Rock Lee',
    anime: 'Naruto',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co5',
    text: 'Brûle ton cœur, garde le dos droit, et termine chaque série sans tricher.',
    character: 'Kyojuro Rengoku',
    anime: 'Demon Slayer',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co6',
    text: 'Ce ne sont pas des gestes spectaculaires qui sculptent un corps : ce sont des milliers de répétitions honnêtes.',
    character: 'Retsu Kaioh',
    anime: 'Baki',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co7',
    text: 'Continue jusqu’à ce que ton corps n’hésite plus à faire exactement ce que tu décides.',
    character: 'Saitama',
    anime: 'One Punch Man',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co8',
    text: 'On ne progresse pas par fierté, on progresse en faisant mieux que son dernier entraînement.',
    character: 'Musashi Gōda',
    anime: 'Mob Psycho 100',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co9',
    text: 'Cherche l’angle qui construit vraiment le muscle, jamais l’élan qui flatte ton ego.',
    character: 'Kamogawa Genji',
    anime: 'Hajime no Ippo',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co10',
    text: 'Chaque centimètre gagné en silence pèse plus lourd que cent promesses devant le miroir.',
    character: 'Shoyo Hinata',
    anime: 'Haikyuu!!',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co11',
    text: 'La vraie puissance naît quand on maîtrise sa faiblesse au lieu de la fuir.',
    character: 'Yujiro Hanma',
    anime: 'Baki',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co12',
    text: 'Construis une charpente si solide que le temps et la fatigue glissent dessus.',
    character: 'Sung Jin-Woo',
    anime: 'Solo Leveling',
    pillar: 'corps',
    context: 'forge',
  },
  {
    id: 'co13',
    text: 'Dépasse la limite que tu pensais infranchissable. Tout ce que tu as bâti mène à cette semaine.',
    character: 'Might Guy',
    anime: 'Naruto Shippuden',
    pillar: 'corps',
    context: 'peak',
  },
  {
    id: 'co14',
    text: 'Ne te retiens plus. Quand la technique est propre, laisse parler toute la puissance accumulée.',
    character: 'Baki Hanma',
    anime: 'Baki',
    pillar: 'corps',
    context: 'peak',
  },
  {
    id: 'co15',
    text: 'À l’instant où tu veux lâcher la barre, c’est exactement là que la vraie transformation commence.',
    character: 'Mamoru Takamura',
    anime: 'Hajime no Ippo',
    pillar: 'corps',
    context: 'peak',
  },
  {
    id: 'co16',
    text: 'Respecte ton tendon et ton repos : la récupération est la moitié invisible du muscle.',
    character: 'Kamogawa Genji',
    anime: 'Hajime no Ippo',
    pillar: 'corps',
    context: 'deload',
  },

  // =========================================================
  // MENTAL (16) — Lucidité, adaptation, discipline, sang-froid
  // =========================================================
  {
    id: 'me1',
    text: 'S’adapter à ce qui change sans paniquer : voilà comment un être fragile devient indomptable.',
    character: 'Migi',
    anime: 'Parasyte',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me2',
    text: 'Ce n’est pas la peur qui décide de ta chute, mais le moment où tu cesses de réfléchir à froid.',
    character: 'Migi',
    anime: 'Parasyte',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me3',
    text: 'J’ai changé, et je ne reviendrai pas en arrière. Alors autant devenir plus lucide et plus fort qu’avant.',
    character: 'Shinichi Izumi',
    anime: 'Parasyte',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me4',
    text: 'Observe tes propres failles sans détourner le regard. C’est là que commence la véritable évolution.',
    character: 'Reiko Tamura',
    anime: 'Parasyte',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me5',
    text: 'Tout ce qui est vivant évolue sous la pression. Accepte la tension et deviens capable de l’encaisser.',
    character: 'Shinichi Izumi',
    anime: 'Parasyte',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me6',
    text: 'Même quand tout résiste, la rigueur quotidienne décide de la personne que tu seras dans un an.',
    character: 'Guts',
    anime: 'Berserk',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me7',
    text: 'Regarde où tu poses les pieds aujourd’hui : c’est comme ça qu’on traverse l’obscurité sans se perdre.',
    character: 'Guts',
    anime: 'Berserk',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me8',
    text: 'Fais ce qui est juste avec constance, même quand personne ne regarde et que la route est longue.',
    character: 'Dr Kenzo Tenma',
    anime: 'Monster',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me9',
    text: 'Détruis celui que tu étais hier. Une seule décision nette, répétée chaque matin.',
    character: 'Yoichi Isagi',
    anime: 'Blue Lock',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me10',
    text: 'La motivation est capricieuse ; la discipline exécute quand même ce qui a été décidé.',
    character: 'Kento Nanami',
    anime: 'Jujutsu Kaisen',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me11',
    text: 'Fais le choix que tu regretteras le moins une fois la fatigue passée.',
    character: 'Levi Ackerman',
    anime: 'Attack on Titan',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me12',
    text: 'L’ego utile n’est pas l’arrogance : c’est refuser d’abandonner la version de toi que tu veux bâtir.',
    character: 'Jinpachi Ego',
    anime: 'Blue Lock',
    pillar: 'mental',
    context: 'forge',
  },
  {
    id: 'me13',
    text: 'N’attends pas que la peur disparaisse. Avance et réécris tes limites pendant l’effort.',
    character: 'Erwin Smith',
    anime: 'Attack on Titan',
    pillar: 'mental',
    context: 'peak',
  },
  {
    id: 'me14',
    text: 'L’applaudissement vient du cœur, jamais des bras. Garde la tête haute et fonce.',
    character: 'Aoi Todo',
    anime: 'Jujutsu Kaisen',
    pillar: 'mental',
    context: 'peak',
  },
  {
    id: 'me15',
    text: 'Un esprit capable de rester immobile au cœur de l’effort trouve toujours la sortie.',
    character: 'Isaac Netero',
    anime: 'Hunter x Hunter',
    pillar: 'mental',
    context: 'peak',
  },
  {
    id: 'me16',
    text: 'Se reposer au bon moment n’est pas une faiblesse : c’est un calcul lucide pour durer des années.',
    character: 'Judeau',
    anime: 'Berserk',
    pillar: 'mental',
    context: 'deload',
  },

  // =========================================================
  // ESPRIT (16) — Paix intérieure, maîtrise, métamorphose durable
  // =========================================================
  {
    id: 'es1',
    text: 'Un vrai guerrier n’a besoin ni de haine ni d’orgueil pour être fort. Sa maîtrise suffit.',
    character: 'Thors',
    anime: 'Vinland Saga',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es2',
    text: 'Tu n’as aucun ennemi. Ton seul véritable combat est de dépasser ce qui t’enferme encore.',
    character: 'Thorfinn',
    anime: 'Vinland Saga',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es3',
    text: 'Détruire est facile. Construire quelque chose qui dure demande un calme et une force immenses.',
    character: 'Einar',
    anime: 'Vinland Saga',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es4',
    text: 'N’essaie plus de prouver ta valeur aux autres. Deviens l’homme droit que tu respecterais en silence.',
    character: 'Thorfinn',
    anime: 'Vinland Saga',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es5',
    text: 'Chaque homme est esclave de quelque chose. Choisis avec soin ce à quoi tu consacres tes jours.',
    character: 'Askeladd',
    anime: 'Vinland Saga',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es6',
    text: 'Un seul objectif, répété chaque jour jusqu’à ce que le corps et l’esprit ne fassent plus qu’un.',
    character: 'Miyamoto Musashi',
    anime: 'Vagabond',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es7',
    text: 'Ne reste pas figé sur la victoire d’hier ni sur l’erreur d’avant. Garde l’esprit fluide comme l’eau.',
    character: 'Takuan Sōhō',
    anime: 'Vagabond',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es8',
    text: 'Quand on cesse de forcer contre la réalité, chaque geste devient juste, léger et redoutable.',
    character: 'In’ei Hōzōin',
    anime: 'Vagabond',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es9',
    text: 'Obsédé par la perfection, on s’agite ; ancré dans le présent, on devient vraiment libre.',
    character: 'Miyamoto Musashi',
    anime: 'Vagabond',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es10',
    text: 'Tu es le seul capitaine de ta vie. Si tu veux une nouvelle direction, prends-la aujourd’hui.',
    character: 'Arataka Reigen',
    anime: 'Mob Psycho 100',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es11',
    text: 'Ce qui compte n’est pas le don reçu à la naissance, mais le chemin choisi pour grandir chaque jour.',
    character: 'Shigeo Kageyama',
    anime: 'Mob Psycho 100',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es12',
    text: 'Protéger son équilibre intérieur, c’est durer plus longtemps que tous ceux qui se consument en un mois.',
    character: 'Zangetsu',
    anime: 'Bleach',
    pillar: 'esprit',
    context: 'forge',
  },
  {
    id: 'es13',
    text: 'Le silence avant l’effort vaut toutes les paroles. Respire, ancre-toi, et exécute.',
    character: 'Miyamoto Musashi',
    anime: 'Vagabond',
    pillar: 'esprit',
    context: 'peak',
  },
  {
    id: 'es14',
    text: 'Le sabre qui ne repose jamais finit par se fendre. Récupère avec autant de discipline que tu forces.',
    character: 'Takuan Sōhō',
    anime: 'Vagabond',
    pillar: 'esprit',
    context: 'deload',
  },
  {
    id: 'es15',
    text: 'Un vrai guerrier ne confond jamais la fatigue et le progrès. Laisse le travail accompli se révéler.',
    character: 'Thors',
    anime: 'Vinland Saga',
    pillar: 'esprit',
    context: 'deload',
  },
  {
    id: 'es16',
    text: 'Baisse la charge, nettoie chaque geste. C’est dans le calme qu’apparaît ce que tu as forgé.',
    character: 'Kisuke Urahara',
    anime: 'Bleach',
    pillar: 'esprit',
    context: 'deload',
  },

  // =========================================================
  // COMPLÉTION 7/7 (6) — 2 Corps · 2 Mental · 2 Esprit
  // =========================================================
  {
    id: 'cp1',
    text: 'Ce n’est jamais un grand miracle qui transforme un corps : c’est la somme de séances comme celle-ci.',
    character: 'Kamogawa Genji',
    anime: 'Hajime no Ippo',
    pillar: 'corps',
    context: 'complete',
  },
  {
    id: 'cp2',
    text: 'Un pas de plus loin de l’ancien toi. Hydrate-toi, mange tes protéines, dors profondément.',
    character: 'Sung Jin-Woo',
    anime: 'Solo Leveling',
    pillar: 'corps',
    context: 'complete',
  },
  {
    id: 'cp3',
    text: 'Évolution enregistrée. Tu as gardé le cap là où beaucoup auraient cherché une excuse.',
    character: 'Migi',
    anime: 'Parasyte',
    pillar: 'mental',
    context: 'complete',
  },
  {
    id: 'cp4',
    text: 'La fatigue passe. La discipline mentale que tu viens d’honorer reste gravée en toi.',
    character: 'Guts',
    anime: 'Berserk',
    pillar: 'mental',
    context: 'complete',
  },
  {
    id: 'cp5',
    text: 'Séance gravée dans le calme. Ceux qui durent reviennent demain sans faire de bruit.',
    character: 'Miyamoto Musashi',
    anime: 'Vagabond',
    pillar: 'esprit',
    context: 'complete',
  },
  {
    id: 'cp6',
    text: 'Chaque journée construite dans la droiture te rapproche un peu plus de ta propre terre promise.',
    character: 'Thorfinn',
    anime: 'Vinland Saga',
    pillar: 'esprit',
    context: 'complete',
  },
];

function weekSeed(weekId: WeekId): number {
  const n = Number(weekId.replace(/\D/g, ''));
  return Number.isFinite(n) ? n : 17;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getSessionQuote(
  weekId: WeekId,
  workoutIdx: number,
  isPeak: boolean,
  isDeload: boolean,
  pillarFilter: QuoteFilter = 'all',
  shuffleOffset = 0
): AnimeQuote {
  const ctx: QuoteContext = isDeload ? 'deload' : isPeak ? 'peak' : 'forge';
  const nonComplete = ANIME_QUOTES.filter((q) => q.context !== 'complete');
  const byPillar =
    pillarFilter === 'all' ? nonComplete : nonComplete.filter((q) => q.pillar === pillarFilter);
  const byContext = byPillar.filter((q) => q.context === ctx);
  const pool = byContext.length > 0 ? byContext : byPillar.length > 0 ? byPillar : nonComplete;
  const idx = Math.abs(weekSeed(weekId) * 5 + workoutIdx * 3 + shuffleOffset) % pool.length;
  return pool[idx];
}

export function getDailyReflectionQuote(dateKey: string, shuffleOffset = 0): AnimeQuote {
  const pool = ANIME_QUOTES.filter(
    (q) => q.context !== 'complete' && (q.pillar === 'esprit' || q.pillar === 'mental')
  );
  const idx = Math.abs(hashString(dateKey) + shuffleOffset) % pool.length;
  return pool[idx];
}

export function getCompletionQuote(weekId: WeekId, workoutIdx: number): AnimeQuote {
  const pool = ANIME_QUOTES.filter((q) => q.context === 'complete');
  const idx = Math.abs(weekSeed(weekId) * 2 + workoutIdx) % pool.length;
  return pool[idx];
}
