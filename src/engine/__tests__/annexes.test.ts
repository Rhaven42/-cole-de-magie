import { annexCost, payShops, shopsIncomePerSec, upgradeAnnex, wingBonus } from '../annexes';
import { ANNEXES } from '../../data/annexes';
import { buyCourse } from '../actions';
import { arrivalInterval } from '../modifiers';
import { createGame } from '../state';
import { spawnStudent } from '../tick';

describe('annexes : boutiques et ailes', () => {
  it('se débloquent avec les salles, se construisent puis rapportent', () => {
    const g = createGame(1, 0);
    expect(annexCost(g, 'baguettes')).toBeNull(); // une seule salle
    g.coins = 1e9;
    buyCourse(g, 'botany');
    expect(annexCost(g, 'baguettes')).toBe(ANNEXES.find((a) => a.id === 'baguettes')!.cost);
    expect(upgradeAnnex(g, 'baguettes')).toBe(true);
    for (let i = 0; i < 10; i++) spawnStudent(g, []);
    expect(shopsIncomePerSec(g)).toBeGreaterThan(0);
    const before = g.coins;
    payShops(g, 60);
    expect(g.coins).toBeGreaterThan(before);
  });

  it('les ailes améliorent l’école', () => {
    const g = createGame(1, 0);
    g.coins = 1e12;
    for (const c of ['botany', 'history', 'charms', 'astronomy'] as const) buyCourse(g, c);
    const before = arrivalInterval(g);
    upgradeAnnex(g, 'observatoire');
    expect(wingBonus(g, 'arrivals')).toBeCloseTo(0.04);
    expect(arrivalInterval(g)).toBeLessThanOrEqual(before);
  });
});
