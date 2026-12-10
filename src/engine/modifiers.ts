import { PROF_UPGRADE } from '../data/professors';
import type { CourseId } from '../data/courses';
import { propDef } from '../data/roomProps';
import {
  CAREER_BONUS,
  CAREER_IDS,
  CAREERS,
  ENROLLMENT,
  FAVORITE,
  RULES,
  YEARS,
} from '../data/progression';
import { COURSES } from '../data/courses';
import { ECONOMY, NEEDS, POPULATION } from '../data/economy';
import { applyTime, comfortReduction } from '../data/formulas';
import { HOUSES } from '../data/houses';
import { SERVICES, type UpgradeEffect } from '../data/stations';
import { TRAITS } from '../data/traits';
import { EVENT_RULES } from '../data/events';
import { RELIC_BONUS, RELIC_SETS, RELICS } from '../data/collection';
import { PRESTIGE } from '../data/environments';
import { GEM_BONUS } from '../data/gemShop';
import { STAR } from '../data/surprises';
import { wingBonus } from './annexes';
import { clubPatienceMult, zoneCoinMult } from './zones';
import { talent } from './talents';
import type { GameState, Station, Student } from './types';

/** Durée de base du service d'un lieu. */
export function baseDuration(st: Station): number {
  return st.kind === 'course' ? COURSES[st.courseId!].duration : SERVICES[st.kind].duration;
}

/** Somme des effets d'un type donné sur les pistes d'aménagement du lieu. */
export function trackSum(st: Station, type: UpgradeEffect['type']): number {
  if (st.kind === 'course') return 0;
  let sum = 0;
  for (const tr of SERVICES[st.kind].tracks) {
    const lvl = st.tracks[tr.id] ?? 0;
    if (tr.effect.type === type) sum += tr.effect.perLevel * lvl;
  }
  return sum;
}

export function comfortOf(st: Station): number {
  return trackSum(st, 'comfort');
}

export function levelTimeMult(level: number): number {
  return Math.pow(1 - ECONOMY.level.timePerLevel, level - 1);
}

export function levelCoinMult(level: number): number {
  return 1 + ECONOMY.level.coinPerLevel * (level - 1);
}

export function seatTimeMult(seatLevel: number): number {
  return Math.pow(1 - ECONOMY.seatUpgrade.timePerLevel, seatLevel - 1);
}

/** Multiplicateurs liés à l'élève (Maison, trait, faim). */
export function studentTimeMult(st: Station, s: Student | undefined): number {
  if (!s) return 1;
  let m = 1;
  if (st.kind === 'course') {
    const houseMods = s.house ? HOUSES[s.house].bonus.courseTimeMult : undefined;
    m *= houseMods?.[st.courseId!] ?? 1;
    m *= TRAITS[s.trait]?.courseTimeMult ?? 1;
    if (s.hunger >= NEEDS.starvingHunger) m *= NEEDS.starvingTimeMult;
    if (s.year >= YEARS.max) m *= YEARS.advanced.timeMult;
  }
  return m;
}

/** Effets globaux liés à l'état (événements, managers). */
function stateTimeMult(state: GameState | undefined, st: Station): number {
  if (!state) return 1;
  let m = state.managers[st.id] ? 0.95 : 1;
  if (st.kind === 'hall' && state.events.some((e) => e.id === 'banquet' && e.until > state.time)) {
    m *= EVENT_RULES.banquetHallTimeMult;
  }
  return m;
}

/**
 * Temps de traitement réel :
 * base × niveauSalle × place × confort × aménagements × élève, plancher 25 %.
 */
/** Niveau d'un·e professeur·e. */
export function profLevel(state: GameState, courseId: CourseId): number {
  return state.profLevels?.[courseId] ?? 1;
}

export function serviceTime(
  st: Station,
  seatIndex: number,
  s?: Student,
  state?: GameState,
): number {
  const base = baseDuration(st);
  const seat = st.seats[seatIndex];
  const mults = [
    levelTimeMult(st.level),
    seatTimeMult(seat ? seat.level : 1),
    1 - comfortReduction(comfortOf(st)),
    Math.max(1 - trackSum(st, 'time'), 0),
    studentTimeMult(st, s),
    stateTimeMult(state, st),
    state && st.courseId ? 1 - PROF_UPGRADE.timePerLevel * (profLevel(state, st.courseId) - 1) : 1,
    state && st.kind === 'course' ? gemTimeMult(state) : 1,
    state && st.kind === 'course' ? Math.max(0.5, 1 - wingBonus(state, 'courseTime')) : 1,
    state && st.kind === 'course' ? 1 - talent(state, 'pedagogue') : 1,
  ];
  return applyTime(base, mults);
}

export function receptionPatience(state: GameState): number {
  return (
    (POPULATION.receptionPatience + trackSum(state.stations.reception, 'patience')) *
    (1 + talent(state, 'accueil'))
  );
}

/** Patience (s) dans la file d'un lieu, ou null si on n'y perd pas patience. */
export function queuePatience(state: GameState, st: Station): number | null {
  if (st.kind === 'reception') return receptionPatience(state);
  if (st.kind === 'course') return RULES.coursePatience * clubPatienceMult(state);
  if (st.kind === 'sorting') return POPULATION.sortingPatience + trackSum(st, 'patience');
  return null;
}

/** Humeur affichée au-dessus d'un élève qui attend (selon la part de patience écoulée). */
export function waitMood(ratio: number): string | null {
  if (ratio >= 0.85) return '😡';
  if (ratio >= 0.65) return '😠';
  if (ratio >= 0.45) return '😒';
  return null;
}

/** Gain d'Éclats pour un cours validé. */
/** Palier visuel d'un objet (0 = de base, 1 = amélioré, 2 = légendaire). */
export function seatTier(level: number): 0 | 1 | 2 {
  if (level >= ECONOMY.seatTiers.legendary) return 2;
  if (level >= ECONOMY.seatTiers.improved) return 1;
  return 0;
}

export function seatCoinMult(seatLevel: number): number {
  return 1 + ECONOMY.seatUpgrade.coinPerLevel * (seatLevel - 1);
}

/** Bonus d'Éclats du mobilier spécial débloqué dans la salle. */
export function propCoinMult(st: Station): number {
  if (!st.courseId || !st.props?.length) return 1;
  return 1 + st.props.reduce((a, id) => a + (propDef(st.courseId!, id)?.coinBonus ?? 0), 0);
}

/** Bonus permanent des métiers sur une matière (multiplicateur de pièces). */
export function careerCoinMult(state: GameState, course: CourseId): number {
  let linked = 0;
  for (const id of CAREER_IDS)
    if (CAREERS[id].courses.includes(course)) linked += state.careers[id] ?? 0;
  const prof = (state.careers.professor ?? 0) * CAREER_BONUS.perProfessor;
  return (
    1 +
    Math.min(CAREER_BONUS.maxPerCourse, linked * CAREER_BONUS.perAlumnus) +
    Math.min(CAREER_BONUS.maxProfessor, prof)
  );
}

export function courseReward(
  st: Station,
  s: Pick<Student, 'house' | 'mood'> & { year?: number; star?: boolean; id?: number },
  state?: GameState,
  seatIndex?: number,
): number {
  const def = COURSES[st.courseId!];
  let r = def.reward * levelCoinMult(st.level);
  if (seatIndex !== undefined && st.seats[seatIndex]) r *= seatCoinMult(st.seats[seatIndex].level);
  r *= propCoinMult(st);
  if (state && (state.boostUntil ?? 0) > state.time) r *= 2;
  if (state && st.courseId)
    r *= 1 + PROF_UPGRADE.coinPerLevel * (profLevel(state, st.courseId) - 1);
  if ((s.year ?? 1) >= YEARS.max) r *= YEARS.advanced.rewardMult;
  if (state) {
    r *= metaMult(state);
    if (st.courseId) r *= careerCoinMult(state, st.courseId) * zoneCoinMult(state, st.courseId);
    const stars = state.events.some((e) => e.id === 'shootingStars' && e.until > state.time);
    if (stars && (st.courseId === 'astronomy' || st.courseId === 'divination'))
      r *= EVENT_RULES.shootingStarsMult;
  }
  if (s.house) r *= HOUSES[s.house].bonus.coinMult ?? 1;
  if (s.star) r *= STAR.coinMult;
  if (state && s.id !== undefined && state.favorite === s.id) r *= FAVORITE.coinMult;
  if (s.mood < NEEDS.lowMood) r *= NEEDS.lowMoodCoinMult;
  return Math.max(1, Math.round(r));
}

export function failChance(st: Station, seatIndex: number): number {
  const def = COURSES[st.courseId!];
  const seat = st.seats[seatIndex];
  return Math.max(0, def.failRate - ECONOMY.seatUpgrade.failPerLevel * ((seat?.level ?? 1) - 1));
}

export function populationCap(state: GameState): number {
  let beds = 0;
  let courseSeats = 0;
  for (const st of Object.values(state.stations)) {
    if ((st.buildEnd ?? 0) > state.time) continue;
    if (st.kind === 'dorm') beds += st.seats.length;
    if (st.kind === 'course') courseSeats += st.seats.length;
  }
  const housing = (state.zones?.unlocked ?? []).reduce(
    (a, z) => a + (POPULATION.zoneHousing[z] ?? 0),
    0,
  );
  return Math.floor(
    POPULATION.baseCap +
      beds * POPULATION.perBed +
      courseSeats * POPULATION.perCourseSeat +
      housing,
  );
}

export function arrivalInterval(state: GameState): number {
  return Math.max(
    POPULATION.minArrivalInterval,
    POPULATION.arrivalInterval /
      (1 + state.reputation * POPULATION.arrivalPerRep) /
      // Un Accueil amélioré fait venir plus d'élèves.
      (1 + ENROLLMENT.arrivalPerLevel * ((state.stations.reception?.level ?? 1) - 1)) /
      (1 + wingBonus(state, 'arrivals')) /
      (1 + talent(state, 'recruteur')),
  );
}

export function reputationStars(rep: number): number {
  let stars = 0;
  POPULATION.starThresholds.forEach((th, i) => {
    if (rep >= th) stars = i;
  });
  return stars;
}

/** Attente estimée pour un nouvel arrivant dans la file (s). */
export function estimatedWait(st: Station): number {
  const busy = st.seats.filter((x) => x.occupant !== null).length;
  const free = st.seats.length - busy;
  const ahead = st.queue.length - free + 1;
  if (ahead <= 0) return 0;
  const svc = st.stats.avgService || serviceTime(st, 0);
  return (ahead / Math.max(st.seats.length, 1)) * svc;
}

/** Bonus permanent d'Éclats : reliques + prestige. */
export function metaMult(state: GameState): number {
  const owned = (id: string) => (state.meta.relics[id] ?? 0) > 0;
  const relics = RELICS.filter((r) => owned(r.id)).length;
  const sets = RELIC_SETS.filter((set) =>
    RELICS.filter((r) => r.set === set).every((r) => owned(r.id)),
  ).length;
  return (
    (1 + relics * RELIC_BONUS.perRelic + sets * RELIC_BONUS.perSet) *
    (1 + state.meta.prestige * PRESTIGE.coinBonusPerLevel) *
    gemCoinMult(state) *
    (1 + wingBonus(state, 'coins')) *
    (1 + talent(state, 'mecene'))
  );
}

/** Multiplicateur d'Éclats de la Pierre philosophale (boutique de Diamants). */
export function gemCoinMult(state: GameState): number {
  return 1 + GEM_BONUS.philosopherCoin * (state.gemShop?.philosopher ?? 0);
}

/** Multiplicateur de durée des cours du Sablier de Chronos (boutique de Diamants). */
export function gemTimeMult(state: GameState): number {
  return Math.max(0.2, 1 - GEM_BONUS.chronoTime * (state.gemShop?.chrono ?? 0));
}
