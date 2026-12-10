import {
  CAREER_BONUS,
  CAREER_IDS,
  CAREERS,
  GRADES,
  FAVORITE,
  GRADUATION,
  YEARS,
  type CareerId,
} from '../data/progression';
import { COURSE_IDS, type CourseId } from '../data/courses';
import { POPULATION } from '../data/economy';
import { grantRelic } from './meta';
import { bumpKey } from './goals';
import { random } from './rng';
import type { GameEvent, GameState, Student } from './types';

/** Cours à valider pour terminer l'année en cours. */
export function coursesForYear(year: number): number {
  return YEARS.coursesPerYear[Math.min(year, YEARS.max) - 1];
}

/**
 * Métier :
 * - Professeur·e si l'élève a suivi presque toutes les matières ;
 * - métier hybride si ses deux matières favorites forment une paire connue ;
 * - sinon le métier de sa matière la plus validée (égalité → la plus prestigieuse).
 */
export function chooseCareer(s: Student): CareerId {
  if (distinctCourses(s) >= CAREER_BONUS.professorCourses) return 'professor';
  const ranked = (Object.entries(s.passedBy) as [CourseId, number | undefined][])
    .map(([c, n]) => [c, n ?? 0] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || COURSE_IDS.indexOf(b[0]) - COURSE_IDS.indexOf(a[0]));
  if (ranked.length >= 2 && ranked[1][1] >= ranked[0][1] * CAREER_BONUS.hybridRatio) {
    const pair = [ranked[0][0], ranked[1][0]];
    const hybrid = CAREER_IDS.find(
      (id) =>
        CAREERS[id].courses.length === 2 && pair.every((c) => CAREERS[id].courses.includes(c)),
    );
    if (hybrid) return hybrid;
  }
  // Matière favorite qui mène à un métier (les matières des nouvelles zones n'en ont pas toutes).
  for (const [c] of ranked) {
    const id = CAREER_IDS.find(
      (k) => CAREERS[k].courses.length === 1 && CAREERS[k].courses[0] === c,
    );
    if (id) return id;
  }
  return 'alchemist';
}

/** Après un cours validé : passage d'année ou diplôme. Renvoie true si l'élève a quitté l'école. */
export function advanceYear(state: GameState, s: Student, events: GameEvent[]): boolean {
  s.yearPassed++;
  if (s.yearPassed < coursesForYear(s.year)) return false;
  if (s.year < YEARS.max) {
    s.year++;
    s.yearPassed = 0;
    const coins = YEARS.yearUpBonus * s.year;
    state.coins += coins;
    state.totals.coinsEarned += coins;
    state.totals.yearUps++;
    events.push({ type: 'yearUp', studentId: s.id, name: s.name, year: s.year, coins });
    return false;
  }
  // 7e année terminée : direction la Salle des Examens (le métier se décide à l'examen).
  s.graduating = true;
  return false;
}

/** Nombre de matières différentes suivies au moins une fois. */
export function distinctCourses(s: Student): number {
  return Object.values(s.passedBy).filter((n) => (n ?? 0) > 0).length;
}

/** Grade selon le nombre de matières suivies. */
export function gradeOf(s: Student) {
  const n = distinctCourses(s);
  let g: (typeof GRADES)[number] = GRADES[0];
  for (const x of GRADES) if (n >= x.min) g = x;
  return g;
}

export function graduate(state: GameState, s: Student, events: GameEvent[]): void {
  const career = chooseCareer(s);
  const grade = gradeOf(s);
  const fav = state.favorite === s.id;
  const coins = Math.round(GRADUATION.coins * grade.coinMult * (fav ? FAVORITE.gradCoinMult : 1));
  if (fav) state.favorite = null;
  state.coins += coins;
  state.totals.coinsEarned += coins;
  state.reputation += GRADUATION.reputation;
  state.totals.graduated++;
  if (s.house) bumpKey(state, `grad_${s.house}`);
  state.meta.lifetimeGraduates++;
  state.careers[career] = (state.careers[career] ?? 0) + 1;
  state.alumni.unshift({ name: s.name, house: s.house, career, at: state.time, variant: s.id % 2 });
  state.alumni = state.alumni.slice(0, 20);
  const relic = random(state) < GRADUATION.relicChance ? grantRelic(state, events) : null;
  events.push({
    type: 'graduated',
    name: s.name,
    house: s.house,
    career,
    grade: grade.id,
    coins,
    relic,
    variant: s.id % 2,
    ...(fav ? { favorite: true } : {}),
  });
  delete state.students[s.id];
}

/** Dons réguliers des anciens élèves (Éclats/min selon le métier). */
export function donationsPerMin(state: GameState): number {
  return CAREER_IDS.reduce(
    (sum, id) => sum + (state.careers[id] ?? 0) * CAREERS[id].donationPerMin,
    0,
  );
}

export function handleDonations(state: GameState, dt: number): void {
  state.donationAcc += (donationsPerMin(state) / 60) * dt;
  if (state.donationAcc >= 1) {
    const n = Math.floor(state.donationAcc);
    state.donationAcc -= n;
    state.coins += n;
    state.totals.coinsEarned += n;
  }
}

export { POPULATION };
