import type { CourseId } from './courses';

/** Années scolaires (§4). Cours à valider dans chaque année avant de passer à la suivante. */
export const YEARS = {
  max: 7,
  /** Index = année − 1. */
  coursesPerYear: [8, 10, 12, 14, 16, 18, 20],
  /** Bonus d'Éclats à la cérémonie de passage : base × année. */
  yearUpBonus: 25,
  /** Cours « Avancé » des 7e années : récompense ×2, durée ×1,5. */
  advanced: { rewardMult: 2, timeMult: 1.5 },
};

/** Diplôme : gros bonus, réputation, métier. */
/**
 * Grade obtenu à l'examen selon le nombre de matières différentes suivies
 * (au moins une fois). Plus l'élève a suivi de cours, plus son grade est haut.
 */
export const GRADES = [
  { min: 1, id: 'apprentice', label: 'Apprenti·e', coinMult: 0.5 },
  { min: 3, id: 'journeyman', label: 'Compagnon', coinMult: 1 },
  { min: 5, id: 'adept', label: 'Adepte', coinMult: 1.8 },
  { min: 7, id: 'master', label: 'Maître', coinMult: 3 },
  { min: 9, id: 'grandmaster', label: 'Grand·e Maître', coinMult: 5 },
] as const;

/** Pause repas des professeur·es : toutes les 20 min de jeu, les cours s'arrêtent un moment. */
/** Grand repas : toutes les 45 min de jeu, toute l'école (élèves et profs) va manger. */
export const MEAL_BREAK = { every: 45 * 60, duration: 120 };

/** Vrai pendant la pause repas (les profs mangent à la cantine). */
export function isMealBreak(time: number): boolean {
  const t = time % MEAL_BREAK.every;
  return t >= MEAL_BREAK.every - MEAL_BREAK.duration;
}

/** Prix d'ouverture de la Salle des Examens (la plus chère de l'école). */
export const EXAM_PRICE = 2_000_000;
/** Valeurs modifiables depuis l'interface d'administration. */
export const RULES = { examPrice: EXAM_PRICE, coursePatience: 150 };

/** Attente maximale dans la file d'une salle de cours avant de quitter l'école (s). */
export const COURSE_PATIENCE = 150;

/** Inscription : frais payés à l'Accueil par chaque nouvel élève. */
export const ENROLLMENT = { fee: 6, feePerLevel: 0.1, arrivalPerLevel: 0.12 };

/** Élève préféré : choisi par le joueur, il rapporte un peu plus et son diplôme est fêté. */
export const FAVORITE = { coinMult: 1.25, gradCoinMult: 2 };

export const GRADUATION = {
  coins: 600,
  reputation: 1,
  /** Probabilité de recevoir une relique. */
  relicChance: 0.3,
};

export type CareerId =
  | 'guardian'
  | 'alchemist'
  | 'herbalist'
  | 'archivist'
  | 'enchanter'
  | 'starCartographer'
  | 'skyCourier'
  | 'oracle'
  | 'shapeshifter'
  | 'duelist'
  | 'dragonTamer'
  | 'healer'
  | 'wandmaker'
  | 'astromancer'
  | 'curseBreaker'
  | 'magizoologist'
  | 'professor';

export interface CareerDef {
  id: CareerId;
  icon: string;
  /** Matière(s) qui orientent vers ce métier (et qu'il rend plus rentables). */
  courses: CourseId[];
  /** Métier « toutes matières » (Professeur·e) : bonus sur tous les cours. */
  all?: boolean;
  /** Dons envoyés à l'école par chaque ancien élève exerçant ce métier (Éclats/min). */
  donationPerMin: number;
}

/** Bonus permanent : chaque diplômé·e d'un métier rend ses matières plus rentables. */
export const CAREER_BONUS = {
  /** +2 % de pièces par ancien élève sur chaque matière liée… */
  perAlumnus: 0.02,
  /** … plafonné à +100 % par matière. */
  maxPerCourse: 1,
  /** Professeur·e : +1 % sur toutes les matières (plafond +50 %). */
  perProfessor: 0.01,
  maxProfessor: 0.5,
  /** Hybride : la 2e matière doit compter au moins ce ratio de la 1re. */
  hybridRatio: 0.5,
  /** Professeur·e : nombre de matières différentes suivies. */
  professorCourses: 9,
} as const;

/** Métiers originaux des diplômé·es. */
export const CAREERS: Record<CareerId, CareerDef> = {
  guardian: { id: 'guardian', icon: '🛡️', courses: ['defense'], donationPerMin: 6 },
  alchemist: { id: 'alchemist', icon: '⚗️', courses: ['potions'], donationPerMin: 2 },
  herbalist: { id: 'herbalist', icon: '🌿', courses: ['botany'], donationPerMin: 2 },
  archivist: { id: 'archivist', icon: '📚', courses: ['history'], donationPerMin: 2.5 },
  enchanter: { id: 'enchanter', icon: '✨', courses: ['charms'], donationPerMin: 3 },
  starCartographer: {
    id: 'starCartographer',
    icon: '🔭',
    courses: ['astronomy'],
    donationPerMin: 3.5,
  },
  skyCourier: { id: 'skyCourier', icon: '🧹', courses: ['flying'], donationPerMin: 4 },
  oracle: { id: 'oracle', icon: '🔮', courses: ['divination'], donationPerMin: 4.5 },
  shapeshifter: {
    id: 'shapeshifter',
    icon: '🐇',
    courses: ['transfiguration'],
    donationPerMin: 5,
  },
  duelist: { id: 'duelist', icon: '⚔️', courses: ['duel'], donationPerMin: 4.8 },
  // Métiers hybrides : les deux matières les plus suivies.
  dragonTamer: {
    id: 'dragonTamer',
    icon: '🐉',
    courses: ['flying', 'defense'],
    donationPerMin: 7,
  },
  healer: { id: 'healer', icon: '🧪', courses: ['potions', 'botany'], donationPerMin: 3 },
  wandmaker: { id: 'wandmaker', icon: '🪄', courses: ['charms', 'history'], donationPerMin: 4 },
  astromancer: {
    id: 'astromancer',
    icon: '🌙',
    courses: ['astronomy', 'divination'],
    donationPerMin: 5,
  },
  curseBreaker: {
    id: 'curseBreaker',
    icon: '🗝️',
    courses: ['duel', 'charms'],
    donationPerMin: 5.5,
  },
  magizoologist: {
    id: 'magizoologist',
    icon: '🦉',
    courses: ['transfiguration', 'botany'],
    donationPerMin: 5.5,
  },
  professor: { id: 'professor', icon: '🎓', courses: [], all: true, donationPerMin: 10 },
};

export const CAREER_IDS = Object.keys(CAREERS) as CareerId[];
