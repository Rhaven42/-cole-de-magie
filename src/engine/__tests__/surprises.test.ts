import { SURPRISE } from '../../data/surprises';
import { courseReward } from '../modifiers';
import { createGame } from '../state';
import { catchSurprise, updateSurprise } from '../surprises';

describe('événements en classe et élèves stars', () => {
  it('une bulle apparaît, se touche une fois, puis expire', () => {
    const g = createGame(1, 0);
    g.time = 500;
    g.nextSurpriseAt = 0;
    updateSurprise(g);
    expect(g.surprise).toBeDefined();
    const coins = g.coins;
    expect(catchSurprise(g)).toBeGreaterThanOrEqual(SURPRISE.coinsMin);
    expect(g.coins).toBeGreaterThan(coins);
    expect(catchSurprise(g)).toBe(0);
    expect(g.counters?.eventsCaught).toBe(1);
  });

  it('un élève star rapporte ×3', () => {
    const g = createGame(1, 0);
    const st = Object.values(g.stations).find((s) => s.kind === 'course')!;
    const base = courseReward(st, { house: null, mood: 100 }, g);
    expect(courseReward(st, { house: null, mood: 100, star: true }, g)).toBe(base * 3);
  });
});
