/**
 * Formules centrales (§5, §6 ter, §7). Fonctions pures, sans état.
 * Plancher progressif : sous 25 % du temps de base, chaque amélioration compte encore,
 * mais de moins en moins (le temps ne cesse jamais de baisser, il ralentit seulement).
 */
export const TIME_FLOOR = 0.25;
/** Sous le plancher, le gain restant est atténué (exposant < 1 = rendements décroissants). */
export const TIME_FLOOR_SOFTNESS = 0.4;

/** Réduction de Confort : min(confort × 0,02 ; 0,5). */
export function comfortReduction(comfort: number): number {
  return Math.min(Math.max(comfort, 0) * 0.02, 0.5);
}

/** Applique une liste de multiplicateurs à un temps de base, avec plancher progressif. */
export function applyTime(base: number, mults: number[]): number {
  const raw = mults.reduce((acc, m) => acc * m, base);
  const floor = base * TIME_FLOOR;
  if (raw >= floor || floor <= 0) return raw;
  return floor * Math.pow(raw / floor, TIME_FLOOR_SOFTNESS);
}

/** Coût exponentiel générique : base × growth^n. */
export function expCost(base: number, growth: number, n: number): number {
  return Math.round(base * Math.pow(growth, n));
}
