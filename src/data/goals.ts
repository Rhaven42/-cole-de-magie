/**
 * Objectifs guidés (une chaîne, un à la fois) et succès (paliers bronze / argent / or).
 * Les deux reposent sur des « mesures » de la partie (voir engine/goals.ts).
 */
export type Metric =
  | 'rooms'
  | 'maxRoomLevel'
  | 'totalSeats'
  | 'maxSeatLevel'
  | 'coursesPassed'
  | 'graduated'
  | 'coinsEarned'
  | 'props'
  | 'maxProfLevel'
  | 'dorms'
  | 'managers'
  | 'treeHarvests'
  | 'eventsCaught'
  | 'starStudents'
  | 'inspectionsTop'
  | 'annexLevels'
  | 'talents'
  | 'profQuests';

export interface Reward {
  coins?: number;
  gems?: number;
}

export interface Goal {
  text: string;
  metric: Metric;
  target: number;
  reward: Reward;
}

/** Chaîne d'objectifs : guide le début de partie, puis des buts de plus en plus longs. */
export const GOALS: Goal[] = [
  { text: 'Faire réussir 5 cours', metric: 'coursesPassed', target: 5, reward: { coins: 60 } },
  { text: 'Acheter une 2e place de cours', metric: 'totalSeats', target: 2, reward: { coins: 80 } },
  { text: 'Construire la salle de Botanique', metric: 'rooms', target: 2, reward: { coins: 150 } },
  { text: 'Monter une salle au niveau 3', metric: 'maxRoomLevel', target: 3, reward: { gems: 2 } },
  {
    text: 'Cueillir un fruit de l’Arbre enchanté',
    metric: 'treeHarvests',
    target: 1,
    reward: { coins: 200 },
  },
  {
    text: 'Améliorer un objet au niveau 10',
    metric: 'maxSeatLevel',
    target: 10,
    reward: { coins: 400 },
  },
  { text: 'Construire 3 salles de cours', metric: 'rooms', target: 3, reward: { gems: 3 } },
  { text: 'Installer un objet spécial', metric: 'props', target: 1, reward: { coins: 600 } },
  { text: 'Faire réussir 100 cours', metric: 'coursesPassed', target: 100, reward: { gems: 3 } },
  { text: 'Engager un manager', metric: 'managers', target: 1, reward: { coins: 1500 } },
  { text: 'Améliorer un prof au niveau 3', metric: 'maxProfLevel', target: 3, reward: { gems: 4 } },
  {
    text: 'Attraper 3 événements en classe',
    metric: 'eventsCaught',
    target: 3,
    reward: { gems: 3 },
  },
  { text: 'Construire 4 salles de cours', metric: 'rooms', target: 4, reward: { gems: 5 } },
  { text: 'Avoir 20 places de cours', metric: 'totalSeats', target: 20, reward: { coins: 8000 } },
  { text: 'Diplômer 1 élève', metric: 'graduated', target: 1, reward: { gems: 5 } },
  {
    text: 'Faire monter une annexe au niveau 3',
    metric: 'annexLevels',
    target: 3,
    reward: { gems: 4 },
  },
  {
    text: 'Améliorer un objet au niveau 20 (nouveau look)',
    metric: 'maxSeatLevel',
    target: 20,
    reward: { gems: 5 },
  },
  { text: 'Construire 5 salles de cours', metric: 'rooms', target: 5, reward: { gems: 6 } },
  {
    text: 'Obtenir la note A à une inspection',
    metric: 'inspectionsTop',
    target: 1,
    reward: { gems: 6 },
  },
  {
    text: 'Gagner 1 M d’Éclats au total',
    metric: 'coinsEarned',
    target: 1_000_000,
    reward: { gems: 8 },
  },
  { text: 'Diplômer 10 élèves', metric: 'graduated', target: 10, reward: { gems: 8 } },
  { text: 'Construire 7 salles de cours', metric: 'rooms', target: 7, reward: { gems: 10 } },
  {
    text: 'Améliorer un objet au niveau 40 (légendaire)',
    metric: 'maxSeatLevel',
    target: 40,
    reward: { gems: 10 },
  },
  { text: 'Construire les 10 salles de cours', metric: 'rooms', target: 10, reward: { gems: 20 } },
];

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  metric: Metric;
  /** Paliers bronze, argent, or. */
  tiers: [number, number, number];
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'courses',
    icon: '📚',
    name: 'Maître des cours',
    metric: 'coursesPassed',
    tiers: [100, 2_000, 25_000],
  },
  { id: 'grads', icon: '🎓', name: 'Diplômes en série', metric: 'graduated', tiers: [5, 50, 300] },
  {
    id: 'coins',
    icon: '💰',
    name: 'Trésor de l’école',
    metric: 'coinsEarned',
    tiers: [10_000, 1_000_000, 100_000_000],
  },
  { id: 'rooms', icon: '🏰', name: 'Bâtisseur', metric: 'rooms', tiers: [3, 6, 10] },
  { id: 'seats', icon: '🪑', name: 'Salles pleines', metric: 'totalSeats', tiers: [15, 50, 110] },
  { id: 'objects', icon: '✨', name: 'Artisan', metric: 'maxSeatLevel', tiers: [10, 25, 50] },
  { id: 'props', icon: '🧪', name: 'Collectionneur', metric: 'props', tiers: [3, 10, 20] },
  { id: 'profs', icon: '👩‍🏫', name: 'Corps enseignant', metric: 'maxProfLevel', tiers: [3, 6, 10] },
  {
    id: 'tree',
    icon: '🍏',
    name: 'Jardinier enchanté',
    metric: 'treeHarvests',
    tiers: [5, 30, 150],
  },
  {
    id: 'events',
    icon: '⚡',
    name: 'Réflexes de sorcier',
    metric: 'eventsCaught',
    tiers: [15, 150, 750],
  },
  {
    id: 'stars',
    icon: '🌟',
    name: 'Chasseur de talents',
    metric: 'starStudents',
    tiers: [3, 30, 150],
  },
  { id: 'inspect', icon: '📋', name: 'École modèle', metric: 'inspectionsTop', tiers: [1, 5, 20] },
  { id: 'quests', icon: '📜', name: 'Ami des profs', metric: 'profQuests', tiers: [3, 15, 40] },
];

/** Diamants par palier de succès (bronze, argent, or). */
export const ACHIEVEMENT_GEMS: [number, number, number] = [1, 2, 4];
export const TIER_NAMES = ['Bronze', 'Argent', 'Or'] as const;
