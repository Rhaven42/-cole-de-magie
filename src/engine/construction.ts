import { CONSTRUCTION } from '../data/construction';
import { COURSE_IDS, COURSES, type CourseId } from '../data/courses';
import type { GameEvent, GameState, Station } from './types';

/** Rang d'une matière dans l'ordre de prix (0 = la moins chère). */
function courseRank(id: CourseId): number {
  return [...COURSE_IDS].sort((a, b) => COURSES[a].price - COURSES[b].price).indexOf(id);
}

/** Durée de construction (s) d'une nouvelle salle. */
export function buildSeconds(st: Pick<Station, 'kind' | 'courseId' | 'index'>): number {
  if (st.kind === 'course' && st.courseId) {
    const t = CONSTRUCTION.courseSeconds;
    return t[Math.min(courseRank(st.courseId), t.length - 1)];
  }
  if (st.kind === 'exam') return CONSTRUCTION.examSeconds;
  if (st.kind === 'dorm') {
    const t = CONSTRUCTION.dormSeconds;
    return t[Math.min(Math.max(0, (st.index ?? 1) - 1), t.length - 1)];
  }
  return 0;
}

/** Lance le chantier d'une salle qui vient d'être achetée. */
export function startBuild(state: GameState, st: Station): void {
  const sec = buildSeconds(st);
  if (sec <= 0) return;
  st.buildEnd = state.time + sec;
  st.buildTotal = sec;
  st.closedUntil = Math.max(st.closedUntil, st.buildEnd);
}

export function isBuilding(state: GameState, st: Station): boolean {
  return (st.buildEnd ?? 0) > state.time;
}

/** Secondes restantes avant la fin du chantier (0 si fini). */
export function buildRemaining(state: GameState, st: Station): number {
  return Math.max(0, (st.buildEnd ?? 0) - state.time);
}

/** Avancement du chantier (0 → 1). */
export function buildProgress(state: GameState, st: Station): number {
  if (!st.buildTotal) return 1;
  return 1 - buildRemaining(state, st) / st.buildTotal;
}

/** Palier de prix correspondant au temps restant. */
function priceStep(remainingSec: number): number {
  const steps = CONSTRUCTION.priceSteps;
  const k = steps.findIndex(([max]) => remainingSec <= max);
  return k < 0 ? steps.length - 1 : k;
}

/** 💎 pour finir tout de suite : prix par paliers, de plus en plus cher avec le temps restant. */
export function finishBuildCost(remainingSec: number): number {
  if (remainingSec <= 0) return 0;
  return CONSTRUCTION.priceSteps[priceStep(remainingSec)][1];
}

/** Secondes avant la prochaine baisse du prix (0 si déjà au prix minimum). */
export function nextPriceDrop(remainingSec: number): number {
  if (remainingSec <= 0) return 0;
  const k = priceStep(remainingSec);
  if (k === 0) return 0;
  return remainingSec - CONSTRUCTION.priceSteps[k - 1][0];
}

function done(state: GameState, st: Station, events: GameEvent[]): void {
  delete st.buildEnd;
  delete st.buildTotal;
  if (st.closedUntil > state.time) st.closedUntil = state.time;
  events.push({ type: 'built', stationId: st.id });
}

/** Termine le chantier en payant des 💎. */
export function finishBuildNow(state: GameState, id: string, events: GameEvent[]): boolean {
  const st = state.stations[id];
  if (!st || !isBuilding(state, st)) return false;
  const cost = finishBuildCost(buildRemaining(state, st));
  if (state.gems < cost) return false;
  state.gems -= cost;
  done(state, st, events);
  return true;
}

/** À chaque tick : les chantiers arrivés à terme ouvrent leur salle. */
export function updateBuilds(state: GameState, events: GameEvent[]): void {
  for (const st of Object.values(state.stations)) {
    if (st.buildEnd !== undefined && st.buildEnd <= state.time) done(state, st, events);
  }
}

/**
 * Absence plus longue que le rattrapage simulé : les chantiers continuent quand même
 * (le temps réel compte), on avance donc leur fin du temps non simulé.
 */
export function advanceBuilds(state: GameState, seconds: number): void {
  if (seconds <= 0) return;
  for (const st of Object.values(state.stations)) {
    if (st.buildEnd === undefined) continue;
    st.buildEnd -= seconds;
    if (st.closedUntil > state.time)
      st.closedUntil = Math.max(state.time, st.closedUntil - seconds);
  }
}
