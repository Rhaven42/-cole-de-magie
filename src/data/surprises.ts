import type { CourseId } from './courses';

/** Événements surprises en classe : une bulle à toucher à temps pour un bonus. */
export const SURPRISE = {
  /** Délai entre deux événements (s de jeu), tiré entre min et max. */
  everyMin: 70,
  everyMax: 150,
  /** Temps pour toucher la bulle (s de jeu). */
  lasts: 20,
  /** Bonus : N minutes de gains de l'école (minimum `coinsMin`). */
  coinsMinutes: 3,
  coinsMin: 50,
} as const;

export const SURPRISES: Record<CourseId, { icon: string; text: string }> = {
  potions: { icon: '🫧', text: 'Un chaudron déborde !' },
  botany: { icon: '🌱', text: 'Une plante s’échappe !' },
  history: { icon: '📜', text: 'Un parchemin s’envole !' },
  charms: { icon: '✨', text: 'Un sort ricoche !' },
  astronomy: { icon: '☄️', text: 'Une étoile filante !' },
  flying: { icon: '🧹', text: 'Un balai s’emballe !' },
  divination: { icon: '🔮', text: 'Une vision soudaine !' },
  duel: { icon: '⚔️', text: 'Un duel improvisé !' },
  transfiguration: { icon: '🐸', text: 'Un crapaud s’échappe !' },
  defense: { icon: '👻', text: 'Un épouvantard surgit !' },
};

/** Élèves stars : rares, ils rapportent bien plus. */
export const STAR = { chance: 0.015, coinMult: 3 } as const;
