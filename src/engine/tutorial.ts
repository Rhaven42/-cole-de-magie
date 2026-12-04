import type { GameState } from './types';

/** Valeur de `tutorial` une fois le tutoriel terminé ou passé. */
export const TUTORIAL_DONE = 99;

/** Vrai quand l'action demandée par l'étape (récolter, améliorer, construire) est faite. */
export function tutorialStepDone(state: GameState, step: number): boolean {
  const potions = state.stations['course-potions'];
  switch (step) {
    case 3:
      return !!potions && (potions.level > 1 || potions.seats.length > 1);
    case 4:
      return Object.values(state.stations).filter((s) => s.kind === 'course').length >= 2;
    default:
      return false;
  }
}

/** Le joueur a récolté une bulle 💰 : l'étape « récolter » est validée. */
export function tutorialCollected(state: GameState): void {
  if (state.tutorial === 2) state.tutorial = 3;
}
