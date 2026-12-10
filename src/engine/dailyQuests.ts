import { COURSES, type CourseId } from '../data/courses';
import { ECONOMY } from '../data/economy';
import { HOUSE_IDS } from '../data/houses';
import { incomePerMinute } from './gemShop';
import { dayNumber } from './meta';
import type { GameState } from './types';

/**
 * Quêtes du jour : 3 quêtes tirées au sort chaque jour (même tirage pour une même
 * journée), objectifs adaptés à l'avancement de l'école, récompense par quête et
 * coffre bonus quand les trois sont faites.
 */
export type DailyKind =
  | 'courses'
  | 'graduates'
  | 'seatUpgrades'
  | 'levelUps'
  | 'coins'
  | 'bubbles'
  | 'tree'
  | 'houseGrads'
  | 'courseX';

export interface DailyQuest {
  kind: DailyKind;
  /** Maison ou matière visée (quêtes houseGrads / courseX). */
  param?: string;
  target: number;
  /** Valeur de la mesure au moment du tirage (la quête compte à partir de là). */
  start: number;
  coins: number;
  gems: number;
  claimed: boolean;
}

export interface DailyQuestsState {
  day: number;
  quests: DailyQuest[];
  bonusClaimed: boolean;
}

export const DAILY_QUESTS = { perDay: 3, bonusGems: 5, coinMinutes: 10, minCoins: 100 };

/** Valeur actuelle de la mesure suivie par une quête. */
function measure(state: GameState, kind: DailyKind, param?: string): number {
  const c = state.counters ?? {};
  switch (kind) {
    case 'courses':
      return state.totals.coursesPassed;
    case 'graduates':
      return state.totals.graduated;
    case 'coins':
      return state.totals.coinsEarned;
    case 'seatUpgrades':
      return c.seatUpgrades ?? 0;
    case 'levelUps':
      return c.levelUps ?? 0;
    case 'bubbles':
      return c.eventsCaught ?? 0;
    case 'tree':
      return c.treeHarvests ?? 0;
    case 'houseGrads':
      return c[`grad_${param}`] ?? 0;
    case 'courseX':
      return c[`course_${param}`] ?? 0;
  }
}

/** Arrondi « joli » (2 chiffres significatifs). */
function nice(n: number): number {
  if (n < 100) return Math.max(1, Math.round(n));
  const p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}

/** Petit générateur déterministe par jour (n'altère pas l'aléa de la partie). */
function dayRng(day: number) {
  let a = (day * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tire les quêtes d'un jour selon l'état de l'école. */
export function rollDailyQuests(state: GameState, day: number): DailyQuestsState {
  const rnd = dayRng(day);
  const courses = Object.values(state.stations).filter((s) => s.kind === 'course');
  const rooms = courses.length;
  const exam = !!state.stations.exam;
  const canLevel = Object.values(state.stations).some((s) => s.level < ECONOMY.maxLevel);
  const coins = nice(
    Math.max(DAILY_QUESTS.minCoins, incomePerMinute(state) * DAILY_QUESTS.coinMinutes),
  );
  // Matières les plus fréquentées : les plus récentes (les élèves y vont en priorité).
  const recent = courses
    .map((s) => s.courseId as CourseId)
    .sort((a, b) => COURSES[b].price - COURSES[a].price)
    .slice(0, 3);
  const pool: Omit<DailyQuest, 'start' | 'claimed' | 'coins' | 'gems'>[] = [
    { kind: 'courses', target: nice(10 + 10 * rooms) },
    { kind: 'seatUpgrades', target: 10 + 2 * rooms },
    { kind: 'coins', target: nice(Math.max(300, incomePerMinute(state) * 20)) },
    { kind: 'bubbles', target: 3 },
    { kind: 'tree', target: 2 },
  ];
  if (canLevel) pool.push({ kind: 'levelUps', target: 3 });
  if (exam) {
    pool.push({ kind: 'graduates', target: 20 + 2 * rooms });
    pool.push({ kind: 'houseGrads', param: HOUSE_IDS[Math.floor(rnd() * 4)], target: 8 });
  }
  if (recent.length)
    pool.push({
      kind: 'courseX',
      param: recent[Math.floor(rnd() * recent.length)],
      target: nice(10 + rooms),
    });
  const quests: DailyQuest[] = [];
  while (quests.length < DAILY_QUESTS.perDay && pool.length) {
    const q = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    const big = q.kind === 'graduates' || q.kind === 'houseGrads';
    quests.push({
      ...q,
      start: measure(state, q.kind, q.param),
      coins,
      gems: big ? 2 : 1,
      claimed: false,
    });
  }
  return { day, quests, bonusClaimed: false };
}

/** Nouveau jour : nouvelles quêtes. Renvoie true si elles viennent d'être tirées. */
export function refreshDailyQuests(state: GameState, nowMs: number): boolean {
  const day = dayNumber(nowMs);
  if (state.dailyQuests?.day === day) return false;
  state.dailyQuests = rollDailyQuests(state, day);
  return true;
}

export function dailyProgress(state: GameState, q: DailyQuest): number {
  return Math.min(q.target, Math.max(0, measure(state, q.kind, q.param) - q.start));
}

export function dailyDone(state: GameState, q: DailyQuest): boolean {
  return dailyProgress(state, q) >= q.target;
}

export function claimDailyQuest(state: GameState, index: number): boolean {
  const q = state.dailyQuests?.quests[index];
  if (!q || q.claimed || !dailyDone(state, q)) return false;
  q.claimed = true;
  state.coins += q.coins;
  state.totals.coinsEarned += q.coins;
  state.gems += q.gems;
  return true;
}

export function dailyBonusReady(state: GameState): boolean {
  const d = state.dailyQuests;
  return !!d && !d.bonusClaimed && d.quests.length > 0 && d.quests.every((q) => q.claimed);
}

export function claimDailyBonus(state: GameState): boolean {
  if (!dailyBonusReady(state)) return false;
  state.dailyQuests!.bonusClaimed = true;
  state.gems += DAILY_QUESTS.bonusGems;
  return true;
}

/** Récompenses du jour à récupérer (pour la pastille). */
export function dailyPending(state: GameState): number {
  const d = state.dailyQuests;
  if (!d) return 0;
  const n = d.quests.filter((q) => !q.claimed && dailyDone(state, q)).length;
  return n + (dailyBonusReady(state) ? 1 : 0);
}
