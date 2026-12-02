import { TALENT_POINTS, TALENTS, type TalentId } from '../data/talents';
import type { GameState } from './types';

export function talentLevel(state: GameState, id: TalentId): number {
  return state.talents?.[id] ?? 0;
}

/** Bonus d'un talent (perLevel × niveau). */
export function talent(state: GameState, id: TalentId): number {
  const t = TALENTS.find((x) => x.id === id)!;
  return t.perLevel * talentLevel(state, id);
}

export function talentPointsEarned(state: GameState): number {
  const tiers = Object.values(state.achievements ?? {}).reduce((a: number, v) => a + (v ?? 0), 0);
  return (
    state.totals.graduated * TALENT_POINTS.perGraduate +
    Math.floor(tiers / TALENT_POINTS.achievementTiersPerPoint)
  );
}

export function talentPointsFree(state: GameState): number {
  const spent = Object.values(state.talents ?? {}).reduce((a: number, v) => a + (v ?? 0), 0);
  return talentPointsEarned(state) - spent;
}

export function learnTalent(state: GameState, id: TalentId): boolean {
  const t = TALENTS.find((x) => x.id === id);
  if (!t || talentLevel(state, id) >= t.maxLevel || talentPointsFree(state) < 1) return false;
  state.talents = { ...state.talents, [id]: talentLevel(state, id) + 1 };
  return true;
}
