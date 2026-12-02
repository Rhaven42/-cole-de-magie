import { isMealBreak } from '../data/progression';
import { SURPRISE } from '../data/surprises';
import { incomePerMinute } from './gemShop';
import { bump } from './goals';
import { random } from './rng';
import { talent } from './talents';
import type { GameState } from './types';

/** Fait apparaître / expirer les événements en classe (appelé à chaque tick). */
export function updateSurprise(state: GameState): void {
  const cur = state.surprise;
  if (cur && cur.until <= state.time) {
    state.surprise = undefined;
    state.nextSurpriseAt = state.time + SURPRISE.everyMin;
    return;
  }
  if (cur) return;
  const at = state.nextSurpriseAt ?? state.time + SURPRISE.everyMin;
  if (state.nextSurpriseAt === undefined) state.nextSurpriseAt = at;
  if (state.time < at || isMealBreak(state.time)) return;
  const rooms = Object.values(state.stations).filter((s) => s.kind === 'course');
  if (!rooms.length) return;
  const st = rooms[Math.floor(random(state) * rooms.length)];
  state.surprise = { stationId: st.id, until: state.time + SURPRISE.lasts };
  state.nextSurpriseAt =
    state.time + SURPRISE.everyMin + random(state) * (SURPRISE.everyMax - SURPRISE.everyMin);
}

export function surpriseCoins(state: GameState): number {
  return Math.round(
    Math.max(SURPRISE.coinsMin, incomePerMinute(state) * SURPRISE.coinsMinutes) *
      (1 + talent(state, 'reflexes')),
  );
}

/** Bulle touchée à temps : bonus. Renvoie les Éclats gagnés (0 s'il n'y avait rien). */
export function catchSurprise(state: GameState): number {
  if (!state.surprise || state.surprise.until <= state.time) return 0;
  const n = surpriseCoins(state);
  state.coins += n;
  state.totals.coinsEarned += n;
  state.surprise = undefined;
  bump(state, 'eventsCaught');
  return n;
}
