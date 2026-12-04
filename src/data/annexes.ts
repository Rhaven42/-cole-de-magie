/**
 * Annexes de l'école, autour du château :
 * - boutiques : les élèves y dépensent leur argent de poche → revenu continu ;
 * - ailes : bâtiments qui améliorent toute l'école.
 * Chaque annexe se construit (niveau 1) puis s'améliore jusqu'au niveau max.
 */
export type AnnexKind = 'shop' | 'wing';
export type WingEffect = 'courseTime' | 'fatigue' | 'arrivals' | 'coins';

export interface AnnexDef {
  id: string;
  kind: AnnexKind;
  name: string;
  icon: string;
  sprite: string;
  desc: string;
  /** Salles de cours nécessaires pour la construire. */
  unlockRooms: number;
  /** Prix de construction ; chaque niveau coûte × growth. */
  cost: number;
  growth: number;
  maxLevel: number;
  /** Boutique : Éclats par élève présent et par minute, par niveau. */
  perStudentMin?: number;
  /** Aile : effet et valeur par niveau. */
  effect?: WingEffect;
  perLevel?: number;
}

export const ANNEXES: AnnexDef[] = [
  {
    id: 'baguettes',
    kind: 'shop',
    name: 'Atelier des Baguettes',
    icon: '🪄',
    sprite: 'shopBaguettes',
    desc: 'Les élèves y choisissent leur baguette.',
    unlockRooms: 2,
    cost: 300,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 0.8,
  },
  {
    id: 'balais',
    kind: 'shop',
    name: 'Volerie des Balais',
    icon: '🧹',
    sprite: 'shopBalais',
    desc: 'Balais de course et de promenade.',
    unlockRooms: 3,
    cost: 1_500,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 2.5,
  },
  {
    id: 'bonbons',
    kind: 'shop',
    name: 'Confiserie Pétillante',
    icon: '🍬',
    sprite: 'shopBonbons',
    desc: 'Bonbons qui pétillent, chocolats qui sautent.',
    unlockRooms: 4,
    cost: 6_000,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 8,
  },
  {
    id: 'hiboux',
    kind: 'shop',
    name: 'Animalerie des Hiboux',
    icon: '🦉',
    sprite: 'shopHiboux',
    desc: 'Hiboux, chats et crapauds de compagnie.',
    unlockRooms: 5,
    cost: 25_000,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 25,
  },
  {
    id: 'livres',
    kind: 'shop',
    name: 'Librairie du Grimoire',
    icon: '📚',
    sprite: 'shopLivres',
    desc: 'Manuels, grimoires et cahiers qui s’écrivent seuls.',
    unlockRooms: 6,
    cost: 100_000,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 80,
  },
  {
    id: 'robes',
    kind: 'shop',
    name: 'Tailleur de Robes',
    icon: '🧥',
    sprite: 'shopRobes',
    desc: 'Robes aux couleurs des Maisons, sur mesure.',
    unlockRooms: 7,
    cost: 400_000,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 270,
  },
  {
    id: 'fournitures',
    kind: 'shop',
    name: 'Fournitures de Potions',
    icon: '⚗️',
    sprite: 'shopPotions',
    desc: 'Fioles, ingrédients rares et chaudrons neufs.',
    unlockRooms: 8,
    cost: 1_600_000,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 900,
  },
  {
    id: 'farces',
    kind: 'shop',
    name: 'Farces et Attrapes',
    icon: '🎆',
    sprite: 'shopFarces',
    desc: 'Feux d’artifice, plumes farceuses, pétards.',
    unlockRooms: 9,
    cost: 6_000_000,
    growth: 1.6,
    maxLevel: 20,
    perStudentMin: 3000,
  },
  {
    id: 'bibliotheque',
    kind: 'wing',
    name: 'Bibliothèque Interdite',
    icon: '📖',
    sprite: 'wingBibliotheque',
    desc: 'Les élèves révisent en secret : les cours durent moins longtemps.',
    unlockRooms: 3,
    cost: 3_000,
    growth: 1.9,
    maxLevel: 10,
    effect: 'courseTime',
    perLevel: 0.02,
  },
  {
    id: 'infirmerie',
    kind: 'wing',
    name: 'Infirmerie',
    icon: '🩹',
    sprite: 'wingInfirmerie',
    desc: 'Les élèves se fatiguent moins en cours.',
    unlockRooms: 4,
    cost: 12_000,
    growth: 1.9,
    maxLevel: 10,
    effect: 'fatigue',
    perLevel: 0.05,
  },
  {
    id: 'observatoire',
    kind: 'wing',
    name: 'Observatoire',
    icon: '🔭',
    sprite: 'wingObservatoire',
    desc: 'La renommée de l’école grandit : plus d’élèves arrivent.',
    unlockRooms: 5,
    cost: 50_000,
    growth: 1.9,
    maxLevel: 10,
    effect: 'arrivals',
    perLevel: 0.04,
  },
  {
    id: 'serre',
    kind: 'wing',
    name: 'Grande Serre',
    icon: '🌿',
    sprite: 'wingSerre',
    desc: 'Ingrédients magiques à volonté : plus d’Éclats partout.',
    unlockRooms: 6,
    cost: 250_000,
    growth: 1.9,
    maxLevel: 10,
    effect: 'coins',
    perLevel: 0.03,
  },
];

export const WING_EFFECT_TEXT: Record<WingEffect, (v: number) => string> = {
  courseTime: (v) => `Cours −${Math.round(v * 100)} %`,
  fatigue: (v) => `Fatigue −${Math.round(v * 100)} %`,
  arrivals: (v) => `Arrivées +${Math.round(v * 100)} %`,
  coins: (v) => `Éclats +${Math.round(v * 100)} %`,
};
