import { offlineCap } from './gemShop';
import { tick } from './tick';
import { collectAll } from './meta';
import type { GameState } from './types';

/** Durée max de base du rattrapage hors-ligne (s) ; voir `offlineCap`. */
export const OFFLINE_MAX_SECONDS = 2 * 3600;
/** Pas de simulation pendant le rattrapage (plus grossier que le tick temps réel). */
export const OFFLINE_STEP = 1;

export interface OfflineSummary {
  seconds: number;
  /** Plafond atteint (absence plus longue que le plafond). */
  capped?: boolean;
  cap?: number;
  coins: number;
  courses: number;
  arrived: number;
  left: number;
  /** Notes des inspections passées pendant l'absence. */
  inspections?: string[];
  /** Maisons gagnantes des saisons terminées pendant l'absence. */
  cups?: string[];
  /** Élèves stars arrivés pendant l'absence. */
  stars?: number;
}

/** Secondes écoulées depuis la dernière sauvegarde, protégées contre une horloge reculée. */
export function elapsedSince(state: GameState, nowMs: number): number {
  const delta = (nowMs - state.lastSavedAt) / 1000;
  if (!Number.isFinite(delta) || delta <= 0) return 0;
  return Math.min(delta, offlineCap(state));
}

export function catchUp(state: GameState, seconds: number): OfflineSummary {
  const before = { ...state.totals };
  const pendingOf = () => Object.values(state.stations).reduce((a, st) => a + st.pending, 0);
  const coinsBefore = state.totals.coinsEarned + pendingOf();
  let remaining = seconds;
  const inspections: string[] = [];
  const cups: string[] = [];
  let stars = 0;
  while (remaining > 0) {
    const dt = Math.min(OFFLINE_STEP, remaining);
    for (const e of tick(state, dt)) {
      if (e.type === 'inspection') inspections.push(e.report.grade);
      else if (e.type === 'cupWon') cups.push(e.house);
      else if (e.type === 'star') stars++;
    }
    remaining -= dt;
    // Absent·e : les gains ne sont pas perdus quand les coffres sont pleins,
    // ils sont versés au retour (fenêtre « Pendant votre absence »).
    collectAll(state);
  }
  return {
    seconds,
    coins: Math.round(state.totals.coinsEarned + pendingOf() - coinsBefore),
    courses: state.totals.coursesPassed - before.coursesPassed,
    arrived: state.totals.arrived - before.arrived,
    left: state.totals.left - before.left,
    inspections,
    cups,
    stars,
  };
}
