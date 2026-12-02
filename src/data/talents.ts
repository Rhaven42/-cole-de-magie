/** Talents du directeur : bonus permanents achetés avec des points de talent. */
export type TalentId =
  | 'pedagogue'
  | 'mecene'
  | 'accueil'
  | 'recruteur'
  | 'gardien'
  | 'negociant'
  | 'chasseur'
  | 'reflexes';

export interface TalentDef {
  id: TalentId;
  icon: string;
  name: string;
  /** Texte de l'effet pour un niveau donné. */
  text: (lvl: number) => string;
  perLevel: number;
  maxLevel: number;
}

export const TALENTS: TalentDef[] = [
  {
    id: 'pedagogue',
    icon: '📖',
    name: 'Pédagogue',
    perLevel: 0.03,
    maxLevel: 5,
    text: (l) => `Cours −${l * 3} %`,
  },
  {
    id: 'mecene',
    icon: '💰',
    name: 'Mécène',
    perLevel: 0.05,
    maxLevel: 5,
    text: (l) => `Éclats +${l * 5} %`,
  },
  {
    id: 'accueil',
    icon: '🤝',
    name: 'Accueillant',
    perLevel: 0.1,
    maxLevel: 5,
    text: (l) => `Patience à l’Accueil +${l * 10} %`,
  },
  {
    id: 'recruteur',
    icon: '📣',
    name: 'Recruteur',
    perLevel: 0.05,
    maxLevel: 5,
    text: (l) => `Arrivées +${l * 5} %`,
  },
  {
    id: 'gardien',
    icon: '🌙',
    name: 'Gardien de nuit',
    perLevel: 3600,
    maxLevel: 5,
    text: (l) => `+${l} h de gains hors-ligne`,
  },
  {
    id: 'negociant',
    icon: '🏪',
    name: 'Négociant',
    perLevel: 0.1,
    maxLevel: 5,
    text: (l) => `Boutiques +${l * 10} %`,
  },
  {
    id: 'chasseur',
    icon: '🌟',
    name: 'Chasseur de talents',
    perLevel: 0.01,
    maxLevel: 5,
    text: (l) => `Élèves stars +${l} %`,
  },
  {
    id: 'reflexes',
    icon: '⚡',
    name: 'Réflexes',
    perLevel: 0.2,
    maxLevel: 5,
    text: (l) => `Événements en classe +${l * 20} %`,
  },
];

/** Points de talent : 1 par élève diplômé, 1 tous les 3 paliers de succès récupérés. */
export const TALENT_POINTS = { perGraduate: 1, achievementTiersPerPoint: 3 } as const;
