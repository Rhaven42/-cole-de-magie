import { ANNEXES } from '../data/annexes';
import { courtyard, type Pt } from './iso';

/** Largeur à l'écran des bâtiments annexes (boutiques et ailes, façade vers leur rue). */
export const ANNEX_W = 116;

/** Rangées d'annexes : décalage (cases) depuis le devant de l'école, et pas entre bâtiments. */
export const ANNEX_ROWS = [4, 13];
export const ANNEX_STEP = 8;
/** Distance (cases) entre l'allée centrale et la première annexe. */
export const ANNEX_X0 = 24;

/**
 * Emplacement (grille absolue) de chaque annexe : rue marchande à droite de la cour
 * d'entrée (deux rangées de 4 boutiques, chacune bordée par sa rue, façades vers la rue),
 * ailes à gauche sur le même modèle.
 */
export function annexPoint(id: string): Pt | null {
  const { pathX, schoolFrontY } = courtyard();
  const shops = ANNEXES.filter((a) => a.kind === 'shop').map((a) => a.id);
  const wings = ANNEXES.filter((a) => a.kind === 'wing').map((a) => a.id);
  const si = shops.indexOf(id);
  if (si >= 0) {
    const row = Math.floor(si / 4);
    const col = si % 4;
    return { x: pathX + ANNEX_X0 + col * ANNEX_STEP, y: schoolFrontY + ANNEX_ROWS[row] };
  }
  const wi = wings.indexOf(id);
  if (wi >= 0) {
    const row = Math.floor(wi / 2);
    const col = wi % 2;
    return { x: pathX - ANNEX_X0 - col * ANNEX_STEP, y: schoolFrontY + ANNEX_ROWS[row] };
  }
  return null;
}
