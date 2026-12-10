import { FAVORITE } from '../../data/progression';
import { setFavorite } from '../actions';
import { courseReward } from '../modifiers';
import { graduate } from '../progression';
import type { GameEvent } from '../types';
import { addStudent, quietGame } from './helpers';

describe('élève préféré', () => {
  it('rapporte plus de gains en cours', () => {
    const g = quietGame();
    const s = addStudent(g, { mood: 100, house: null });
    const st = Object.values(g.stations).find((x) => x.kind === 'course')!;
    st.level = 30;
    const base = courseReward(st, s, g);
    expect(setFavorite(g, s.id)).toBe(true);
    expect(courseReward(st, s, g)).toBe(Math.round(base * FAVORITE.coinMult));
    expect(setFavorite(g, 99999)).toBe(false);
  });

  it('diplôme fêté : récompense doublée, puis plus de préféré', () => {
    const g = quietGame();
    const a = addStudent(g, { passedBy: { potions: 3 } });
    const b = addStudent(g, { passedBy: { potions: 3 } });
    const ev: GameEvent[] = [];
    graduate(g, a, ev);
    setFavorite(g, b.id);
    graduate(g, b, ev);
    const [ga, gb] = ev.filter((e) => e.type === 'graduated') as Extract<
      GameEvent,
      { type: 'graduated' }
    >[];
    expect(gb.favorite).toBe(true);
    expect(gb.coins).toBe(ga.coins * FAVORITE.gradCoinMult);
    expect(g.favorite).toBeNull();
  });
});
