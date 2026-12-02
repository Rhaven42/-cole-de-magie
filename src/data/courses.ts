/** Les 9 matières (§5). Valeurs calées avec `npm run simulate` (docs/BALANCE.md). */
export type CourseId =
  | 'potions'
  | 'botany'
  | 'history'
  | 'charms'
  | 'astronomy'
  | 'flying'
  | 'divination'
  | 'duel'
  | 'transfiguration'
  | 'defense';

export interface CourseDef {
  id: CourseId;
  icon: string;
  /** Nom de la « place » (chaudron, pupitre…) pour l'i18n. */
  seatKey: string;
  seats: number;
  /** Durée de base d'un cours, en secondes. */
  duration: number;
  reward: number;
  yearMin: number;
  /** Prix d'achat de la salle. */
  price: number;
  /** Prix de base des améliorations de niveau (× 1.55^niveau). */
  upgradeBase: number;
  /** Probabilité d'échec (0 pièce, XP réduite). */
  failRate: number;
  fatigue: number;
  hunger: number;
  xp: number;
  /** Couleur de fond de la salle dans la vue en coupe. */
  wall: string;
}

export const COURSES: Record<CourseId, CourseDef> = {
  potions: {
    id: 'potions',
    icon: '⚗️',
    seatKey: 'cauldron',
    seats: 4,
    duration: 20,
    reward: 10,
    yearMin: 1,
    price: 0,
    upgradeBase: 40,
    failRate: 0.12,
    fatigue: 14,
    hunger: 15,
    xp: 10,
    wall: '#5B4A6B',
  },
  botany: {
    id: 'botany',
    icon: '🌱',
    seatKey: 'plant',
    seats: 5,
    duration: 25,
    reward: 22,
    yearMin: 1,
    price: 100,
    upgradeBase: 90,
    failRate: 0.05,
    fatigue: 12,
    hunger: 18,
    xp: 12,
    wall: '#4F6B3F',
  },
  history: {
    id: 'history',
    icon: '📜',
    seatKey: 'desk',
    seats: 8,
    duration: 30,
    reward: 45,
    yearMin: 1,
    price: 400,
    upgradeBase: 200,
    failRate: 0.04,
    fatigue: 22,
    hunger: 12,
    xp: 14,
    wall: '#7A5C3E',
  },
  charms: {
    id: 'charms',
    icon: '✨',
    seatKey: 'stage',
    seats: 5,
    duration: 35,
    reward: 100,
    yearMin: 2,
    price: 2_500,
    upgradeBase: 450,
    failRate: 0.08,
    fatigue: 16,
    hunger: 15,
    xp: 18,
    wall: '#3E5C7A',
  },
  astronomy: {
    id: 'astronomy',
    icon: '🔭',
    seatKey: 'telescope',
    seats: 4,
    duration: 40,
    reward: 220,
    yearMin: 2,
    price: 10_000,
    upgradeBase: 1_000,
    failRate: 0.06,
    fatigue: 18,
    hunger: 15,
    xp: 20,
    wall: '#262B4F',
  },
  flying: {
    id: 'flying',
    icon: '🧹',
    seatKey: 'broom',
    seats: 3,
    duration: 45,
    reward: 480,
    yearMin: 3,
    price: 40_000,
    upgradeBase: 2_200,
    failRate: 0.1,
    fatigue: 26,
    hunger: 22,
    xp: 22,
    wall: '#6B8FB0',
  },
  divination: {
    id: 'divination',
    icon: '🔮',
    seatKey: 'crystal',
    seats: 4,
    duration: 50,
    reward: 1_050,
    yearMin: 4,
    price: 160_000,
    upgradeBase: 5_000,
    failRate: 0.08,
    fatigue: 16,
    hunger: 14,
    xp: 26,
    wall: '#6B3E6B',
  },
  duel: {
    id: 'duel',
    icon: '⚔️',
    seatKey: 'arena',
    seats: 3,
    duration: 55,
    reward: 2_300,
    yearMin: 5,
    price: 650_000,
    upgradeBase: 11_000,
    failRate: 0.1,
    fatigue: 24,
    hunger: 18,
    xp: 30,
    wall: '#5A3030',
  },
  transfiguration: {
    id: 'transfiguration',
    icon: '🐇',
    seatKey: 'podium',
    seats: 3,
    duration: 60,
    reward: 5_000,
    yearMin: 5,
    price: 2_600_000,
    upgradeBase: 24_000,
    failRate: 0.1,
    fatigue: 20,
    hunger: 18,
    xp: 32,
    wall: '#4A5A5A',
  },
  defense: {
    id: 'defense',
    icon: '🛡️',
    seatKey: 'circle',
    seats: 3,
    duration: 75,
    reward: 11_000,
    yearMin: 6,
    price: 10_000_000,
    upgradeBase: 52_000,
    failRate: 0.12,
    fatigue: 30,
    hunger: 20,
    xp: 40,
    wall: '#3B2A2A',
  },
};

export const COURSE_IDS = Object.keys(COURSES) as CourseId[];
