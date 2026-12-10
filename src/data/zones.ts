import { COURSE_IDS, COURSES, type CourseId } from './courses';

/**
 * Zones du domaine : la Zone 1 (l'école de départ), puis de nouvelles ailes à l'est,
 * débloquées à un seuil (matières construites + diplômé·es) contre un prix.
 * Chaque zone a une « spécialité » à améliorer : un bonus de pièces sur ses matières.
 */
export interface ZoneDef {
  id: number;
  icon: string;
  name: string;
  desc: string;
  /** Prix pour ouvrir la zone (0 : ouverte d'office). */
  price: number;
  /** Toutes les matières de cette zone doivent être construites avant. */
  needZone?: number;
  /** Nombre de diplômé·es requis (total de la partie). */
  needGraduates: number;
  /** Spécialité : coût de base du niveau 1 (× growth par niveau). */
  specBase: number;
}

export const ZONES: ZoneDef[] = [
  {
    id: 1,
    icon: '🏰',
    name: 'Le Domaine',
    desc: 'L’école de départ et ses dix matières fondatrices.',
    price: 0,
    needGraduates: 0,
    specBase: 5_000_000,
  },
  {
    id: 2,
    icon: '🔯',
    name: 'Aile des Runes',
    desc: 'Une aile de pierre ancienne : runes, créatures, musique et alchimie des étoiles. Avec la Maison des Clubs et des logements pour 60 élèves de plus.',
    price: 30_000_000,
    needZone: 1,
    needGraduates: 150,
    specBase: 2_000_000_000,
  },
  {
    id: 3,
    icon: '🌙',
    name: 'Jardins Célestes',
    desc: 'Des serres suspendues sous les étoiles : illusions, cristaux, plantes carnivores, tempêtes et flammes. Logements pour 150 élèves de plus.',
    price: 8_000_000_000,
    needZone: 2,
    needGraduates: 1500,
    specBase: 400_000_000_000,
  },
];

export const SPECIALTY = {
  /** +15 % de pièces par niveau sur les matières de la zone. */
  coinPerLevel: 0.15,
  growth: 3,
  max: 20,
};

/** Clubs d'élèves (dans la Maison des Clubs, Zone 2). */
export interface ClubDef {
  id: string;
  icon: string;
  name: string;
  desc: string;
  /** Matières boostées (+coinPerLevel par niveau). Vide : bonus de patience. */
  courses: CourseId[];
  /** Coût du niveau 1. */
  base: number;
  /** Élèves présents nécessaires par niveau (le club recrute parmi eux). */
  membersPerLevel: number;
}

export const CLUB_RULES = { coinPerLevel: 0.08, growth: 2.6, max: 10, patiencePerLevel: 0.05 };

export const CLUBS: ClubDef[] = [
  {
    id: 'duel',
    icon: '⚔️',
    name: 'Club de duel',
    desc: 'Entraînements du soir : Duel et Défense plus rentables.',
    courses: ['duel', 'defense'],
    base: 50_000_000,
    membersPerLevel: 6,
  },
  {
    id: 'broom',
    icon: '🧹',
    name: 'Club de balais',
    desc: 'Courses dans le parc : Balais volants et Astronomie plus rentables.',
    courses: ['flying', 'astronomy'],
    base: 80_000_000,
    membersPerLevel: 6,
  },
  {
    id: 'chess',
    icon: '♟️',
    name: 'Échecs sorciers',
    desc: 'Stratégie et patience : Histoire, Sortilèges et Runes plus rentables.',
    courses: ['history', 'charms', 'runes'],
    base: 150_000_000,
    membersPerLevel: 8,
  },
  {
    id: 'choir',
    icon: '🎶',
    name: 'Chorale enchantée',
    desc: 'Les élèves chantent en attendant : ils patientent plus longtemps dans les files.',
    courses: [],
    base: 200_000_000,
    membersPerLevel: 8,
  },
  {
    id: 'creatures',
    icon: '🐾',
    name: 'Amis des créatures',
    desc: 'Promenades dans la forêt : Soins aux créatures, Botanique et Métamorphose plus rentables.',
    courses: ['creatures', 'botany', 'transfiguration'],
    base: 400_000_000,
    membersPerLevel: 10,
  },
];

export function zoneOf(course: CourseId): number {
  return COURSES[course].zone ?? 1;
}

export function zoneCourses(zone: number): CourseId[] {
  return COURSE_IDS.filter((c) => zoneOf(c) === zone);
}
