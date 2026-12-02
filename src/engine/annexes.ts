import { ANNEXES, type AnnexDef, type WingEffect } from '../data/annexes';
import { expCost } from '../data/formulas';
import { talent } from './talents';
import type { GameState } from './types';

export function annexLevel(state: GameState, id: string): number {
  return state.annexes?.[id] ?? 0;
}

function roomsBuilt(state: GameState): number {
  return Object.values(state.stations).filter((s) => s.kind === 'course').length;
}

export function annexUnlocked(state: GameState, a: AnnexDef): boolean {
  return roomsBuilt(state) >= a.unlockRooms;
}

/** Prix du prochain niveau (construction = niveau 1), null si max ou verrouillée. */
export function annexCost(state: GameState, id: string): number | null {
  const a = ANNEXES.find((x) => x.id === id);
  if (!a || !annexUnlocked(state, a)) return null;
  const lvl = annexLevel(state, id);
  if (lvl >= a.maxLevel) return null;
  return expCost(a.cost, a.growth, lvl);
}

export function upgradeAnnex(state: GameState, id: string): boolean {
  const c = annexCost(state, id);
  if (c === null || state.coins < c) return false;
  state.coins -= c;
  state.annexes = { ...state.annexes, [id]: annexLevel(state, id) + 1 };
  return true;
}

/** Revenu d'une boutique (Éclats par minute) au niveau donné. */
export function shopIncomePerMin(
  state: GameState,
  a: AnnexDef,
  level = annexLevel(state, a.id),
): number {
  if (a.kind !== 'shop' || level <= 0) return 0;
  const students = Object.keys(state.students).length;
  return (a.perStudentMin ?? 0) * students * level;
}

/** Revenu total des boutiques (Éclats par seconde). */
export function shopsIncomePerSec(state: GameState): number {
  return (
    (ANNEXES.reduce((t, a) => t + shopIncomePerMin(state, a), 0) / 60) *
    (1 + talent(state, 'negociant'))
  );
}

/** Bonus cumulé des ailes pour un effet (0,1 = 10 %). */
export function wingBonus(state: GameState, effect: WingEffect): number {
  return ANNEXES.filter((a) => a.effect === effect).reduce(
    (t, a) => t + (a.perLevel ?? 0) * annexLevel(state, a.id),
    0,
  );
}

/** Revenu des boutiques pendant dt secondes (accumulé, versé par Éclat entier). */
export function payShops(state: GameState, dt: number): void {
  const acc = (state.shopAcc ?? 0) + shopsIncomePerSec(state) * dt;
  const whole = Math.floor(acc);
  state.shopAcc = acc - whole;
  if (whole > 0) {
    state.coins += whole;
    state.totals.coinsEarned += whole;
  }
}
