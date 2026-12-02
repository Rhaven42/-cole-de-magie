import { ANNEXES } from '../data/annexes';
import { courtyard, type Pt } from './iso';

/** Largeur à l'écran des bâtiments annexes. */
export const ANNEX_W = 92;

/**
 * Emplacement (grille absolue) de chaque annexe : allée marchande à droite de la cour
 * d'entrée (boutiques, deux rangées), ailes à gauche.
 */
export function annexPoint(id: string): Pt | null {
  const { pathX, schoolFrontY } = courtyard();
  const shops = ANNEXES.filter((a) => a.kind === 'shop').map((a) => a.id);
  const wings = ANNEXES.filter((a) => a.kind === 'wing').map((a) => a.id);
  const si = shops.indexOf(id);
  if (si >= 0) {
    const row = Math.floor(si / 4);
    const col = si % 4;
    return { x: pathX + 25 + col * 7 + row * 2, y: schoolFrontY + 4 + row * 9 };
  }
  const wi = wings.indexOf(id);
  if (wi >= 0) {
    const row = Math.floor(wi / 2);
    const col = wi % 2;
    return { x: pathX - 27 - col * 8 - row * 2, y: schoolFrontY + 6 + row * 9 };
  }
  return null;
}
