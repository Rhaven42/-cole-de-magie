import { COURSE_PROPS } from '../data/roomProps';
import { INSPECTION, PROF_QUESTS } from '../data/quests';
import type { CourseId } from '../data/courses';
import { bump } from './goals';
import { reputationStars } from './modifiers';
import type { GameState } from './types';

// ── Quêtes des profs ────────────────────────────────────────────────────────

export function profQuest(state: GameState, courseId: CourseId) {
  const st = state.stations[`course-${courseId}`];
  const i = state.profQuests?.[courseId] ?? 0;
  const q = PROF_QUESTS[i];
  if (!st || !q) return null;
  const value = st.stats.served;
  return { index: i, quest: q, value: Math.min(value, q.target), done: value >= q.target };
}

export function claimProfQuest(state: GameState, courseId: CourseId): boolean {
  const q = profQuest(state, courseId);
  if (!q?.done) return false;
  state.gems += q.quest.gems;
  state.profQuests = { ...state.profQuests, [courseId]: q.index + 1 };
  bump(state, 'profQuests');
  return true;
}

// ── Inspection ──────────────────────────────────────────────────────────────

export type Grade = 'A' | 'B' | 'C' | 'D';

export interface InspectionReport {
  grade: Grade;
  score: number;
  parts: { label: string; score: number; max: number }[];
  gems: number;
}

export function inspectionScore(state: GameState): InspectionReport {
  const courses = Object.values(state.stations).filter((s) => s.kind === 'course');
  const rep = (reputationStars(state.reputation) / 5) * 30;
  const waits = courses.map((s) => s.stats.avgWait || 0);
  const avgWait = waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : 0;
  const wait = 30 * Math.max(0, 1 - avgWait / 120);
  const studs = Object.values(state.students);
  const mood = studs.length ? studs.reduce((a, s) => a + s.mood, 0) / studs.length : 70;
  const moodScore = (mood / 100) * 20;
  const possible = courses.reduce(
    (a, s) => a + (COURSE_PROPS[s.courseId as CourseId] ?? []).filter((p) => p.cost).length,
    0,
  );
  const owned = courses.reduce((a, s) => a + (s.props?.length ?? 0), 0);
  const decor = possible ? (owned / possible) * 20 : 0;
  const score = Math.round(rep + wait + moodScore + decor);
  const grade: Grade = score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'D';
  return {
    grade,
    score,
    gems: INSPECTION.gems[grade],
    parts: [
      { label: 'Réputation', score: Math.round(rep), max: 30 },
      { label: 'Attente devant les cours', score: Math.round(wait), max: 30 },
      { label: 'Humeur des élèves', score: Math.round(moodScore), max: 20 },
      { label: 'Objets spéciaux installés', score: Math.round(decor), max: 20 },
    ],
  };
}

/** Inspection due ? Renvoie le rapport (et donne la récompense) ou null. */
export function runInspection(state: GameState): InspectionReport | null {
  const at = state.nextInspectionAt ?? INSPECTION.firstAt;
  if (state.nextInspectionAt === undefined) state.nextInspectionAt = at;
  if (state.time < at) return null;
  state.nextInspectionAt = state.time + INSPECTION.every;
  const r = inspectionScore(state);
  state.gems += r.gems;
  if (r.grade === 'A') bump(state, 'inspectionsTop');
  return r;
}
