/** Quêtes des profs : chaque prof demande des cours réussis dans sa salle. */
export const PROF_QUESTS = [
  { target: 20, gems: 2, line: 'Bon début. Continuez comme ça.' },
  { target: 100, gems: 4, line: 'Ma salle n’a jamais été aussi animée !' },
  { target: 500, gems: 8, line: 'Vos élèves m’impressionnent, directeur.' },
  { target: 2000, gems: 15, line: 'Une légende. On parlera de cette salle pendant des siècles.' },
] as const;

/** Inspection : toutes les N secondes de jeu, note de A à D. */
export const INSPECTION = {
  every: 40 * 60,
  firstAt: 15 * 60,
  gems: { A: 6, B: 3, C: 1, D: 0 } as Record<'A' | 'B' | 'C' | 'D', number>,
} as const;
