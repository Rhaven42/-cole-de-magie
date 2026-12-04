import { COURSES, type CourseId } from '../data/courses';
import { expCost } from '../data/formulas';
import { CLUB_RULES, CLUBS, SPECIALTY, ZONES, zoneCourses, zoneOf } from '../data/zones';
import type { GameState } from './types';

/** Zones ouvertes (la Zone 1 l'est toujours). */
export function zoneUnlocked(state: GameState, zone: number): boolean {
  return zone <= 1 || (state.zones?.unlocked ?? []).includes(zone);
}

/** Toutes les matières d'une zone sont construites. */
export function zoneComplete(state: GameState, zone: number): boolean {
  return zoneCourses(zone).every((c) => !!state.stations[`course-${c}`]);
}

/** Conditions d'ouverture d'une zone (pour l'affichage) et si elles sont remplies. */
export function zoneRequirements(state: GameState, zone: number) {
  const def = ZONES.find((z) => z.id === zone)!;
  const built = def.needZone
    ? zoneCourses(def.needZone).filter((c) => state.stations[`course-${c}`]).length
    : 0;
  const total = def.needZone ? zoneCourses(def.needZone).length : 0;
  const grads = state.meta.lifetimeGraduates;
  return {
    built,
    total,
    grads,
    needGrads: def.needGraduates,
    ok: built >= total && grads >= def.needGraduates,
    price: def.price,
  };
}

export function canUnlockZone(state: GameState, zone: number): boolean {
  if (zoneUnlocked(state, zone)) return false;
  // On ouvre les zones dans l'ordre.
  if (!zoneUnlocked(state, zone - 1)) return false;
  const r = zoneRequirements(state, zone);
  return r.ok && state.coins >= r.price;
}

export function unlockZone(state: GameState, zone: number): boolean {
  if (!canUnlockZone(state, zone)) return false;
  state.coins -= zoneRequirements(state, zone).price;
  state.zones = {
    unlocked: [...(state.zones?.unlocked ?? []), zone],
    spec: state.zones?.spec ?? {},
  };
  return true;
}

// ─── Spécialité de zone ──────────────────────────────────────────────────────

export function specialtyLevel(state: GameState, zone: number): number {
  return state.zones?.spec?.[zone] ?? 0;
}

export function specialtyCost(state: GameState, zone: number): number | null {
  if (!zoneUnlocked(state, zone)) return null;
  const lvl = specialtyLevel(state, zone);
  if (lvl >= SPECIALTY.max) return null;
  const def = ZONES.find((z) => z.id === zone)!;
  return expCost(def.specBase, SPECIALTY.growth, lvl);
}

export function upgradeSpecialty(state: GameState, zone: number): boolean {
  const cost = specialtyCost(state, zone);
  if (cost === null || state.coins < cost) return false;
  state.coins -= cost;
  state.zones = {
    unlocked: state.zones?.unlocked ?? [],
    spec: { ...(state.zones?.spec ?? {}), [zone]: specialtyLevel(state, zone) + 1 },
  };
  return true;
}

// ─── Clubs ───────────────────────────────────────────────────────────────────

export function clubLevel(state: GameState, id: string): number {
  return state.clubs?.[id] ?? 0;
}

/** Les clubs se trouvent dans la Maison des Clubs (Zone 2). */
export function clubsOpen(state: GameState): boolean {
  return zoneUnlocked(state, 2);
}

export function clubCost(state: GameState, id: string): number | null {
  const def = CLUBS.find((c) => c.id === id);
  if (!def || !clubsOpen(state)) return null;
  const lvl = clubLevel(state, id);
  if (lvl >= CLUB_RULES.max) return null;
  return expCost(def.base, CLUB_RULES.growth, lvl);
}

/** Élèves nécessaires pour le prochain niveau du club. */
export function clubMembersNeeded(id: string, level: number): number {
  const def = CLUBS.find((c) => c.id === id)!;
  return def.membersPerLevel * level;
}

export function upgradeClub(state: GameState, id: string): boolean {
  const cost = clubCost(state, id);
  if (cost === null || state.coins < cost) return false;
  const lvl = clubLevel(state, id);
  if (Object.keys(state.students).length < clubMembersNeeded(id, lvl + 1)) return false;
  state.coins -= cost;
  state.clubs = { ...(state.clubs ?? {}), [id]: lvl + 1 };
  return true;
}

// ─── Bonus ───────────────────────────────────────────────────────────────────

/** Multiplicateur de pièces d'une matière : spécialité de sa zone + clubs. */
export function zoneCoinMult(state: GameState, course: CourseId): number {
  let m = 1 + SPECIALTY.coinPerLevel * specialtyLevel(state, zoneOf(course));
  for (const c of CLUBS)
    if (c.courses.includes(course)) m *= 1 + CLUB_RULES.coinPerLevel * clubLevel(state, c.id);
  return m;
}

/** Bonus de patience dans les files (Chorale). */
export function clubPatienceMult(state: GameState): number {
  return 1 + CLUB_RULES.patiencePerLevel * clubLevel(state, 'choir');
}

/** La matière est-elle constructible (zone ouverte) ? */
export function courseAvailable(state: GameState, course: CourseId): boolean {
  return zoneUnlocked(state, COURSES[course].zone ?? 1);
}
