import { createGame } from '../state';
import { spawnStudent, tick } from '../tick';
import type { GameState, Student } from '../types';

/** Partie sans arrivées automatiques (intervalle infini). */
export function quietGame(seed = 42): GameState {
  const g = createGame(seed);
  g.arrivalTimer = -1e9;
  // Pas d'inspection ni d'événement surprise pendant les tests ciblés.
  g.nextInspectionAt = Infinity;
  g.nextSurpriseAt = Infinity;
  return g;
}

export function addStudent(g: GameState, patch: Partial<Student> = {}): Student {
  const s = spawnStudent(g, []);
  Object.assign(s, patch);
  return s;
}

export function run(g: GameState, seconds: number, dt = 0.25) {
  const events = [];
  for (let t = 0; t < seconds; t += dt) events.push(...tick(g, dt));
  return events;
}

/** Termine tous les chantiers (salles achetées utilisables tout de suite). */
export function finishBuilds(g: GameState): void {
  for (const st of Object.values(g.stations)) {
    if (st.buildEnd === undefined) continue;
    delete st.buildEnd;
    delete st.buildTotal;
    st.closedUntil = 0;
  }
}
