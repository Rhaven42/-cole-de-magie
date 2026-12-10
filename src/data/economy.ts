/** Économie globale (§9). Tout rééquilibrage passe par ce dossier. */
export const ECONOMY = {
  startCoins: 30,
  startGems: 5,
  /** Croissance du coût des niveaux de salle : base × growth^niveau. */
  levelGrowth: 1.55,
  maxLevel: 10,
  /** Croissance du prix des places supplémentaires. */
  seatGrowth: 1.45,
  /** Amélioration place par place (niveaux 1→5) : coût = prixUnitaire × base × growth^(niveau−1). */
  seatUpgrade: {
    maxLevel: 50,
    base: 2,
    growth: 1.17,
    /** Chaque niveau retire 1,5 % de la durée actuelle de la place (jamais zéro). */
    timePerLevel: 0.015,
    failPerLevel: 0.002,
    /** Bonus d'Éclats par niveau de place (places de cours uniquement). */
    coinPerLevel: 0.03,
  },
  /** Évolution visuelle des objets : niveau à partir duquel l'objet change d'aspect. */
  seatTiers: { improved: 20, legendary: 40 },
  /** Effets d'un niveau de salle. */
  level: { timePerLevel: 0.04, coinPerLevel: 0.06, seatEveryLevels: 2 },
  /** Places maximum dans une salle de cours (plafond absolu). */
  courseMaxSeats: 12,
  /** Places max d'une salle de cours = base + niveau de la salle (4 au niv. 1, 12 au niv. 9). */
  courseSeatsBase: 3,
  /** Prix d'une place supplémentaire de salle de cours = reward × ce facteur. */
  courseSeatPriceFactor: 9,
};

/** Flux d'élèves et Réputation. */
export const POPULATION = {
  /** Intervalle de base entre deux arrivées (s). */
  arrivalInterval: 7,
  /** Accélération des arrivées par point de réputation. */
  arrivalPerRep: 0.04,
  minArrivalInterval: 1.5,
  /** Population maximale = baseCap + lits × perBed + places de cours × perCourseSeat. */
  baseCap: 4,
  perBed: 2,
  perCourseSeat: 0.5,
  /** Logements apportés par chaque zone ouverte (index = n° de zone). */
  zoneHousing: [0, 0, 60, 150] as number[],
  /** Patience à la file de l'Accueil (s). */
  receptionPatience: 45,
  /** Au Salon des Destinées, au-delà de cette attente l'humeur baisse (s). */
  sortingPatience: 30,
  sortingMoodLossPerSec: 0.5,
  /** Réputation. */
  repOnEnroll: 0.05,
  repOnLeave: -0.6,
  repOnCourse: 0.01,
  /** Paliers d'étoiles de Réputation. */
  starThresholds: [0, 5, 20, 60, 150, 400],
};

/** Besoins des élèves. */
export const NEEDS = {
  fatigueThreshold: 70,
  hungerThreshold: 60,
  /** Au-delà, l'élève apprend plus lentement et perd de l'humeur. */
  starvingHunger: 100,
  starvingTimeMult: 1.25,
  starvingMoodLoss: 4,
  startMood: 70,
  moodOnMeal: 10,
  moodOnSleep: 5,
  /** Sous ce seuil d'humeur, les gains sont réduits. */
  lowMood: 30,
  lowMoodCoinMult: 0.85,
};

/** IA de choix de cours : score = gain / (durée + attente estimée), ± aléa. */
export const COURSE_AI = { randomness: 0.15 };
