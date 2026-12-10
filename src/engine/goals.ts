import { ACHIEVEMENT_GEMS, ACHIEVEMENTS, GOALS, type Metric, type Reward } from '../data/goals';
import type { GameState } from './types';

/** Compteurs d'actions (événements attrapés, fruits cueillis…). */
export type Counter =
  | 'treeHarvests'
  | 'eventsCaught'
  | 'starStudents'
  | 'inspectionsTop'
  | 'profQuests'
  | 'seatUpgrades'
  | 'levelUps';

export function bump(state: GameState, c: Counter, n = 1): void {
  state.counters = { ...state.counters, [c]: (state.counters?.[c] ?? 0) + n };
}

/** Compteur libre (par Maison, par matière…). */
export function bumpKey(state: GameState, key: string, n = 1): void {
  state.counters = { ...state.counters, [key]: (state.counters?.[key] ?? 0) + n };
}

export function metric(state: GameState, m: Metric): number {
  const st = Object.values(state.stations);
  const courses = st.filter((s) => s.kind === 'course');
  switch (m) {
    case 'rooms':
      return courses.length;
    case 'maxRoomLevel':
      return Math.max(1, ...courses.map((s) => s.level));
    case 'totalSeats':
      return courses.reduce((a, s) => a + s.seats.length, 0);
    case 'maxSeatLevel':
      return Math.max(1, ...courses.flatMap((s) => s.seats.map((x) => x.level)));
    case 'coursesPassed':
      return state.totals.coursesPassed;
    case 'graduated':
      return state.totals.graduated;
    case 'coinsEarned':
      return state.totals.coinsEarned;
    case 'props':
      return courses.reduce((a, s) => a + (s.props?.length ?? 0), 0);
    case 'maxProfLevel':
      return Math.max(1, ...Object.values(state.profLevels ?? {}).map((v) => v ?? 1));
    case 'dorms':
      return st.filter((s) => s.kind === 'dorm').length;
    case 'managers':
      return Object.values(state.managers).filter(Boolean).length;
    case 'annexLevels':
      return Math.max(0, ...Object.values(state.annexes ?? {}).map((v) => v ?? 0));
    case 'talents':
      return Object.values(state.talents ?? {}).reduce((a: number, v) => a + (v ?? 0), 0);
    default:
      return state.counters?.[m as Counter] ?? 0;
  }
}

function give(state: GameState, r: Reward): void {
  if (r.coins) {
    state.coins += r.coins;
    state.totals.coinsEarned += r.coins;
  }
  if (r.gems) state.gems += r.gems;
}

// ── Objectifs guidés ────────────────────────────────────────────────────────

/** Objectif en cours (null : tous accomplis). */
export function currentGoal(state: GameState) {
  const i = state.goalIndex ?? 0;
  const g = GOALS[i];
  if (!g) return null;
  const value = metric(state, g.metric);
  return { index: i, goal: g, value: Math.min(value, g.target), done: value >= g.target };
}

export function claimGoal(state: GameState): boolean {
  const c = currentGoal(state);
  if (!c?.done) return false;
  give(state, c.goal.reward);
  state.goalIndex = c.index + 1;
  return true;
}

// ── Succès ──────────────────────────────────────────────────────────────────

/** Paliers déjà récupérés (0 à 3) et paliers atteints. */
export function achievementState(state: GameState, id: string) {
  const a = ACHIEVEMENTS.find((x) => x.id === id)!;
  const value = metric(state, a.metric);
  const reached = a.tiers.filter((t) => value >= t).length;
  const claimed = state.achievements?.[id] ?? 0;
  return { a, value, reached, claimed, next: a.tiers[Math.min(claimed, 2)] };
}

export function claimAchievement(state: GameState, id: string): boolean {
  const s = achievementState(state, id);
  if (s.claimed >= s.reached) return false;
  state.gems += ACHIEVEMENT_GEMS[s.claimed];
  state.achievements = { ...state.achievements, [id]: s.claimed + 1 };
  return true;
}

/** Nombre de récompenses à récupérer (objectif + succès), pour les pastilles. */
export function pendingRewards(state: GameState): number {
  const g = currentGoal(state)?.done ? 1 : 0;
  return (
    g +
    ACHIEVEMENTS.reduce((n, a) => {
      const s = achievementState(state, a.id);
      return n + (s.reached > s.claimed ? 1 : 0);
    }, 0)
  );
}
