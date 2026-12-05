/**
 * Plan isométrique de l'école (vue de dessus 3/4).
 * Organisation : à l'avant, seul, le grand Accueil (3 parcelles, porche) entre deux jardins,
 * relié au portail par une allée droite. Derrière lui : le Salon des Destinées (dans l'axe),
 * les cours rangés par année de l'avant vers le fond, la Grande Salle et l'aile des dortoirs
 * à droite. Tout en haut, la grande Salle des Examens au bout de son couloir.
 * Grille de « parcelles » : chaque lieu occupe une parcelle carrée.
 * px/py = coordonnées de parcelle ; (4,3) est le coin avant (entrée).
 */
export const ISO = {
  /** Largeur / hauteur d'une tuile losange (px). */
  tileW: 40,
  tileH: 20,
  /** Hauteur des murs (px). */
  wallH: 52,
};

/** front : profondeur de la cour d'entrée devant l'école (portail, allée, jardin). */
/** gap : largeur des couloirs (larges, avec tapis). */
export const PLOT = { size: 10, gap: 4, cols: 5, rows: 7, margin: 20, front: 22, top: 18 };

/**
 * Rangées de parcelles de chaque zone. Les nouvelles zones s'ouvrent au fond du domaine
 * (derrière l'école, vu depuis le portail) : Zone 1 = rangées 2 à 6, Zone 2 = rangée 1,
 * Zone 3 = rangée 0 (tout au fond, devant la Salle des Examens).
 */
export const ZONE_ROWS: Record<number, number[]> = { 1: [2, 3, 4, 5, 6], 2: [1], 3: [0] };
/** Première rangée de la Zone 1 (le bâtiment d'origine). */
export const ZONE1_ROW = 2;

/** Échelle des aménagements intérieurs (conçus pour une salle de 8 cases). */
export const ROOM_SCALE = PLOT.size / 8;

export interface PlotDef {
  px: number;
  py: number;
  /** Nombre de parcelles occupées le long de x (grande salle sur 2 parcelles). */
  spanX?: number;
  /** Nombre de parcelles occupées le long de y (la cantine, sur 2 × 2 parcelles). */
  spanY?: number;
  /** Décalage (cases) de la salle par rapport à sa parcelle. */
  shiftX?: number;
  shiftY?: number;
  /**
   * Côté de la porte : 'x' = face avant droite (défaut), 'y' = face avant gauche (entrée),
   * 'back' = mur du fond (côté y minimal).
   */
  door?: 'x' | 'y' | 'back';
  /** Lieu situé à l'intérieur d'une autre salle (le Chaporacle dans l'Accueil). */
  hostedIn?: string;
  /** Terrain en plein air (pas de murs) : le terrain de Balais volants. */
  outdoor?: boolean;
  /** Couleur du sol (tapis / dalles). */
  floor: string;
  floorAlt: string;
}

/** Emplacement de chaque lieu (id de Station) ou décor. */
export const PLOTS: Record<string, PlotDef> = {
  reception: { px: 1, py: 6, spanX: 3, door: 'y', floor: '#C9A27A', floorAlt: '#BD946B' },
  // Le Chaporacle trône dans la partie droite du grand Accueil ; sortie par une porte au fond.
  sorting: {
    px: 3,
    py: 6,
    hostedIn: 'reception',
    door: 'back',
    floor: '#5B4A86',
    floorAlt: '#52417A',
  },
  // Cantine : grande salle sur 2 parcelles, juste derrière l'Accueil.
  // Grande Salle (cantine) : en haut à gauche, sur 2 × 2 parcelles.
  hall: { px: 0, py: 3, spanX: 2, spanY: 2, floor: '#A2553C', floorAlt: '#954C35' },
  // Salle des professeurs (amélioration des profs).
  staff: { px: 2, py: 2, floor: '#6B4E3A', floorAlt: '#5F4433' },
  'course-potions': { px: 1, py: 5, floor: '#4E7F6A', floorAlt: '#46735F' },
  'course-botany': { px: 0, py: 5, door: 'y', floor: '#6E9A4B', floorAlt: '#638C43' },
  'course-history': { px: 4, py: 5, door: 'y', floor: '#9C6B44', floorAlt: '#8F613D' },
  'course-charms': { px: 0, py: 2, floor: '#4D78A8', floorAlt: '#456D99' },
  'course-astronomy': { px: 1, py: 2, floor: '#33406E', floorAlt: '#2C3862' },
  // Balais volants : grand terrain en plein air, au fond de l'école (à droite des Examens).
  'course-flying': {
    px: 3,
    py: -1,
    shiftY: -6,
    spanX: 2,
    door: 'y',
    outdoor: true,
    floor: '#7FB069',
    floorAlt: '#75A35F',
  },
  'course-divination': { px: 3, py: 3, floor: '#7E4A86', floorAlt: '#72427A' },
  'course-transfiguration': { px: 3, py: 4, floor: '#5E7C82', floorAlt: '#557177' },
  'course-defense': { px: 2, py: 3, floor: '#6B3A3A', floorAlt: '#603434' },
  'course-duel': { px: 2, py: 4, floor: '#7A4B3A', floorAlt: '#6C4233' },
  // Tout en haut : la Salle des Examens, au bout d'un long couloir (centrée sur un axe de couloir).
  exam: { px: 1, py: -1, shiftY: -6, spanX: 2, door: 'y', floor: '#6E6250', floorAlt: '#625746' },
  // Zone 2 — Aile des Runes : rangée juste derrière le bâtiment d'origine.
  'course-runes': { px: 0, py: 1, floor: '#5A5A62', floorAlt: '#505058' },
  'course-creatures': { px: 1, py: 1, floor: '#6B7A45', floorAlt: '#606E3E' },
  'course-music': { px: 2, py: 1, floor: '#7A3A48', floorAlt: '#6E3341' },
  'course-starAlchemy': { px: 3, py: 1, floor: '#2E365E', floorAlt: '#283054' },
  // Cour des Clubs : jardin en plein air au bout de l'aile.
  clubs: { px: 4, py: 1, door: 'y', outdoor: true, floor: '#7FB069', floorAlt: '#75A35F' },
  // Zone 3 — Jardins Célestes : tout au fond, devant la Salle des Examens.
  'course-illusions': { px: 0, py: 0, floor: '#5E3A72', floorAlt: '#553468' },
  'course-crystals': { px: 1, py: 0, floor: '#3A6478', floorAlt: '#345A6C' },
  'course-carnivorous': { px: 2, py: 0, floor: '#3E5E3A', floorAlt: '#375434' },
  'course-weather': { px: 3, py: 0, floor: '#4A5666', floorAlt: '#424D5C' },
  'course-pyromancy': { px: 4, py: 0, door: 'y', floor: '#74361F', floorAlt: '#69301B' },
  // Aile des dortoirs (colonne de droite : portes côté intérieur de l'école).
  'dorm-0': { px: 4, py: 4, door: 'y', floor: '#4A5A8C', floorAlt: '#42517F' },
  'dorm-1': { px: 4, py: 3, door: 'y', floor: '#4A5A8C', floorAlt: '#42517F' },
  'dorm-2': { px: 4, py: 2, door: 'y', floor: '#4A5A8C', floorAlt: '#42517F' },
  'dorm-3': { px: 3, py: 2, floor: '#4A5A8C', floorAlt: '#42517F' },
};

/** Cantine : lignes des 4 tables de Maison (y, en cases), début des tables, table des profs. */
export const HALL_ROWS = [4.5, 9.5, 14.5, 19.5];
export const HALL_X0 = 5.0;
/** Longueur des tables des Maisons (cases). */
export const HALL_TABLE_LEN = 15;
/** Table des profs : en travers, au fond (côté mur de gauche), face aux élèves. */
export const HALL_PROF_X = 2.0;
/** Table des profs : début (y) et espace par prof. */
export const PROF_TABLE_Y = 2.5;
export const PROF_SEAT_GAP = 1.9;

/** Parcelles de jardin (décor). */
/** Jardins : petits jardins de chaque côté de l'Accueil, grand jardin au fond (2 parcelles). */
export const GARDENS: { px: number; py: number; spanX?: number }[] = [
  { px: 0, py: 6 },
  { px: 4, py: 6 },
  // Cour-jardin intérieure, juste derrière l'Accueil.
  { px: 2, py: 5, spanX: 2 },
];

/** Décor d'une salle : sprite posé à une position de grille relative à la salle. */
export interface DecorItem {
  sprite: string;
  x: number;
  y: number;
  width: number;
  mirror?: boolean;
}

/** Objet placé en cases réelles (converties dans l'unité des décors, ÷ ROOM_SCALE). */
function at(sprite: string, x: number, y: number, width: number): DecorItem {
  return { sprite, x: x / ROOM_SCALE, y: y / ROOM_SCALE, width };
}

const COURSE_COMMON: DecorItem[] = [
  { sprite: 'candelabra', x: 0.8, y: 7.3, width: 22 },
  { sprite: 'books', x: 4.6, y: 7.55, width: 24 },
  { sprite: 'planterTree', x: 7.45, y: 6.1, width: 24 },
  { sprite: 'chest', x: 2.6, y: 7.55, width: 24 },
  // contre les murs : horloge, coin lecture, chandelier, plante
  { sprite: 'clock', x: 0.45, y: 6.0, width: 20 },
  { sprite: 'candelabra', x: 7.5, y: 0.5, width: 20 },
  { sprite: 'roseBush', x: 7.4, y: 7.35, width: 22 },
  { sprite: 'books', x: 0.6, y: 5.0, width: 18 },
];

/** Décorations par type de salle (matière ou lieu). Positions hors des places. */
export const ROOM_DECOR: Record<string, DecorItem[]> = {
  potions: COURSE_COMMON,
  botany: COURSE_COMMON,
  history: COURSE_COMMON,
  charms: COURSE_COMMON,
  astronomy: COURSE_COMMON,
  flying: [
    { sprite: 'lamp', x: 0.6, y: 7.4, width: 18 },
    { sprite: 'haystack', x: 16.8, y: 1.4, width: 36 },
    { sprite: 'barrel', x: 0.7, y: 3.2, width: 20 },
  ],
  divination: COURSE_COMMON,
  transfiguration: COURSE_COMMON,
  defense: COURSE_COMMON,
  duel: COURSE_COMMON,
  runes: COURSE_COMMON,
  creatures: COURSE_COMMON,
  music: COURSE_COMMON,
  starAlchemy: COURSE_COMMON,
  illusions: COURSE_COMMON,
  crystals: COURSE_COMMON,
  carnivorous: COURSE_COMMON,
  weather: COURSE_COMMON,
  pyromancy: COURSE_COMMON,
  dorm: [
    { sprite: 'coatStand', x: 7.4, y: 0.7, width: 24 },
    { sprite: 'planterTree', x: 0.8, y: 7.3, width: 28 },
    { sprite: 'chest', x: 7.4, y: 7.3, width: 26 },
    { sprite: 'candelabra', x: 0.6, y: 0.7, width: 20 },
    { sprite: 'armchair', x: 4.0, y: 0.75, width: 28 },
    { sprite: 'books', x: 0.7, y: 4.0, width: 22 },
    // Chambre douillette : tapis, chevets, coiffeuse, tableau, torches, coussins, bureau.
    at('tapisRouge', 5.6, 4.6, 74),
    at('tableChevet', 2.7, 2.2, 20),
    at('tableChevet', 2.7, 5.7, 20),
    at('coiffeuse', 7.3, 0.7, 28),
    at('tableauChateauFond', 5.0, 0.15, 34),
    at('torcheFond', 2.8, 0.15, 16),
    at('torcheFond', 8.2, 0.15, 16),
    at('torcheGauche', 0.15, 7.5, 16),
    at('coussinsHibou', 7.6, 6.4, 34),
    at('bureauDevoirs', 6.4, 8.6, 34),
    at('lampadaire', 8.6, 8.5, 14),
  ],
  // Positions en cases réelles converties (÷ ROOM_SCALE) : voir `at`.
  hall: [
    // Grande cheminée au centre du mur du fond, bougies flottantes, bannières.
    at('candelabra', 0.6, 0.6, 22),
    at('jarShelf', 4.0, 0.5, 30),
    at('jarShelf', 19.6, 0.5, 30),
    at('clock', 23.3, 0.6, 22),
    at('planterTree', 23.3, 23.2, 28),
    at('planterTree', 0.7, 23.2, 28),
    at('candelabra', 23.4, 17.5, 22),
    at('candelabra', 23.4, 6.5, 22),
    at('cageFees', 23.4, 12.0, 30),
    at('torcheFond', 7.5, 0.15, 22),
    at('torcheFond', 17.5, 0.15, 22),
    at('torcheGauche', 0.15, 8.0, 22),
    at('torcheGauche', 0.15, 16.0, 22),
    at('tableauMageFond', 21.5, 0.15, 40),
    at('fontaineInterieure', 23.0, 21.0, 52),
  ],
  // Accueil : guichets à gauche, coin d'attente, le Chaporacle à droite (zone violette).
  // Accueil : guichets face à l'entrée ; casiers à courrier et archives au fond,
  // coin d'attente à gauche, bagages près de la porte ; le Chaporacle à droite.
  reception: [
    at('letterRack', 4.0, 0.6, 34),
    at('recordShelf', 7.2, 0.6, 34),
    at('palm', 10.0, 0.9, 32),
    at('clock', 12.4, 0.6, 22),
    at('letterRack', 15.0, 0.6, 34),
    at('recordShelf', 18.2, 0.6, 34),
    at('palm', 21.2, 0.9, 32),
    at('bannerStand', 24.5, 1.0, 36),
    at('waitBench', 1.2, 4.0, 52),
    at('sideTable', 1.0, 6.6, 26),
    at('waitBench', 1.2, 8.6, 52),
    at('caneStand', 6.4, 9.3, 18),
    at('luggageCart', 13.0, 9.0, 38),
    at('palm', 25.6, 9.1, 30),
    // le Salon du Chaporacle : piliers runiques de part et d'autre de la porte du fond,
    // braseros bleus et bannières des Maisons autour de l'estrade.
    at('violetCandelabra', 29.0, 1.0, 26),
    at('runePillar', 31.0, 0.8, 26),
    at('runePillar', 35.0, 0.8, 26),
    at('violetCandelabra', 37.2, 1.0, 26),
    at('brasero', 37.3, 2.7, 22),
    at('bannerStand', 37.4, 5.0, 38),
    at('brasero', 37.3, 7.3, 22),
    at('violetCandelabra', 29.0, 8.8, 26),
    at('violetCandelabra', 37.2, 8.8, 26),
  ],
  // Salle des professeurs : coin cheminée, fauteuils, bibliothèques.
  staff: [
    // Coin cheminée au fond, fauteuils de part et d'autre, bibliothèques sur le mur de gauche.
    at('fireplace', 5.0, 0.8, 52),
    at('armchair', 2.6, 1.0, 32),
    at('armchair', 7.6, 1.0, 32),
    at('stool', 5.0, 3.2, 18),
    at('bookshelf', 0.6, 3.4, 30),
    at('bookshelf', 0.6, 6.0, 30),
    at('clock', 9.3, 0.6, 22),
    at('globe', 8.8, 3.6, 26),
    at('tableEchecs', 6.5, 6.4, 56),
    at('tableauMageFond', 2.6, 0.15, 30),
    at('tableThe', 2.8, 6.6, 40),
    at('perchoirPhenix', 9.2, 6.2, 34),
    at('candelabra', 9.2, 9.1, 22),
    at('coatStand', 0.7, 9.0, 24),
    at('planterTree', 0.7, 0.8, 28),
    at('books', 4.0, 9.2, 24),
    at('floatCandles', 4.0, 5.6, 22),
  ],
  exam: [
    at('clock', 0.7, 1.0, 22),
    at('bookshelf', 0.7, 8.8, 30),
    at('candelabra', 6.0, 0.6, 22),
    at('owl', 9.0, 0.6, 20),
    at('statue', 12.0, 0.9, 34),
    at('candelabra', 16.0, 0.6, 22),
    at('noticeBoard', 19.5, 0.7, 30),
    at('candelabra', 23.2, 4.5, 22),
    at('books', 23.0, 9.1, 26),
    at('chest', 2.0, 9.2, 26),
    at('craneDragon', 20.5, 9.0, 40),
    at('tableauDragonFond', 14.0, 0.15, 36),
    at('torcheFond', 3.5, 0.15, 20),
    at('torcheFond', 21.5, 0.15, 20),
    at('livresVolants', 4.5, 0.9, 30),
  ],
  sorting: [
    { sprite: 'candelabra', x: 1.0, y: 1.0, width: 22 },
    { sprite: 'candelabra', x: 1.0, y: 7.0, width: 22 },
    { sprite: 'candelabra', x: 7.0, y: 1.0, width: 22 },
    { sprite: 'books', x: 6.9, y: 6.9, width: 26 },
    { sprite: 'cat', x: 2.4, y: 6.4, width: 18 },
  ],
};

/** Texture de sol par type de lieu (taille d'une tuile de texture, en cases). */
export const FLOOR_TEXTURE: Record<string, { tex: 'wood' | 'stone' | 'carpet'; tile: number }> = {
  course: { tex: 'wood', tile: 3 },
  dorm: { tex: 'wood', tile: 3 },
  hall: { tex: 'stone', tile: 4 },
  reception: { tex: 'stone', tile: 4 },
  sorting: { tex: 'carpet', tile: 3 },
  exam: { tex: 'stone', tile: 4 },
};
