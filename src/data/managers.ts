import type { CourseId } from './courses';

/** Managers : accélèrent un peu la salle (la récolte se fait en touchant la bulle de pièces). */
export interface ManagerDef {
  course: CourseId;
  /** Nom original. */
  name: string;
  /** Coût d'embauche = prix de la salle × factor + base. */
  speedBonus: number;
}

export const MANAGER_RULES = { priceFactor: 1.5, priceBase: 100, speedBonus: 0.05 };

export const MANAGERS: Record<CourseId, string> = {
  potions: 'Ermeline Brûlechaudron',
  botany: 'Fulbert Racinebelle',
  history: 'Grégoire Plumepoussière',
  charms: 'Iséa Tintelune',
  astronomy: 'Orion Ciel-de-Lin',
  flying: 'Rosalba Ventvif',
  divination: 'Madame Brumiel',
  transfiguration: 'Ambroise Changeforme',
  duel: 'Ondine Flamberge',
  defense: 'Capitaine Ysolde Fermeroc',
  runes: 'Bertrand Gravepierre',
  creatures: 'Lila Plumedouce',
  music: 'Archibald Doubles-Croches',
  starAlchemy: 'Séléna Fondétoile',
  illusions: 'Monsieur Nimbe',
  crystals: 'Opaline Clairverre',
  carnivorous: 'Gustave Mâchefleur',
  weather: 'Brise Nuageval',
  pyromancy: 'Flammèche Ardent',
};

/** Coffre de salle : Éclats non récoltés. Capacité = récompense × (base + perLevel × niveau). */
/**
 * Coffre d'une salle (en nombre de cours payés) : base + places × (perSeat + perLevel × niveau).
 * Une grande salle bien améliorée garde ~8 min de gains avant d'être pleine.
 */
export const STORAGE = { base: 10, perSeat: 4, perLevel: 0.8 };
