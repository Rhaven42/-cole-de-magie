/**
 * Temps de construction des salles : quelques secondes au début, puis des minutes,
 * puis des heures en fin de partie. On peut finir tout de suite avec des 💎,
 * d'autant moins chers qu'il reste peu de temps.
 */
export const CONSTRUCTION = {
  /** Durée (s) par rang de salle de cours (rang = ordre de prix ; 0 = Potions, offerte). */
  courseSeconds: [
    0, 5, 15, 45, 120, 300, 600, 1200, 1800, 2700, 3600, 5400, 7200, 10800, 14400, 18000, 21600,
    25200, 28800,
  ],
  /** Salle des Examens. */
  examSeconds: 180,
  /** Dortoirs supplémentaires (1er acheté, 2e, …). */
  dormSeconds: [30, 120, 600, 1800],
  /**
   * Prix pour finir tout de suite, selon le temps restant (paliers) :
   * [temps restant max (s), 💎]. Au-delà du dernier palier, le dernier prix.
   */
  priceSteps: [
    [5 * 60, 1],
    [15 * 60, 5],
    [30 * 60, 15],
    [50 * 60, 50],
    [60 * 60, 60],
    [90 * 60, 80],
    [2 * 3600, 100],
    [3 * 3600, 130],
    [4 * 3600, 160],
    [6 * 3600, 220],
    [8 * 3600, 280],
  ] as [number, number][],
};
