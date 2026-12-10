import { createGame } from '../state';
import {
  claimDailyBonus,
  claimDailyQuest,
  dailyDone,
  dailyPending,
  refreshDailyQuests,
  rollDailyQuests,
} from '../dailyQuests';

const DAY = 86_400_000;

describe('quêtes du jour', () => {
  it('tire 3 quêtes, identiques pour un même jour', () => {
    const s = createGame(1);
    const a = rollDailyQuests(s, 100);
    const b = rollDailyQuests(s, 100);
    expect(a.quests).toHaveLength(3);
    expect(a).toEqual(b);
    const kinds = new Set(a.quests.map((q) => q.kind));
    expect(kinds.size).toBe(3);
  });

  it('change de quêtes le jour suivant seulement', () => {
    const s = createGame(1);
    expect(refreshDailyQuests(s, 50 * DAY)).toBe(true);
    expect(refreshDailyQuests(s, 50 * DAY + 1000)).toBe(false);
    expect(refreshDailyQuests(s, 51 * DAY + 1000)).toBe(true);
  });

  it('compte depuis le tirage, récompense une fois, puis le coffre', () => {
    const s = createGame(1);
    refreshDailyQuests(s, 10 * DAY);
    const d = s.dailyQuests!;
    expect(dailyPending(s)).toBe(0);
    // On force la réussite : on avance chaque compteur au-delà de l'objectif.
    s.totals.coursesPassed += 1e6;
    s.totals.graduated += 1e6;
    s.totals.coinsEarned += 1e12;
    s.counters = Object.fromEntries(
      ['seatUpgrades', 'levelUps', 'eventsCaught', 'treeHarvests']
        .concat(
          d.quests
            .filter((q) => q.param)
            .map((q) => (q.kind === 'houseGrads' ? 'grad_' : 'course_') + q.param),
        )
        .map((k) => [k, 1e6]),
    );
    expect(d.quests.every((q) => dailyDone(s, q))).toBe(true);
    const gems = s.gems;
    for (let i = 0; i < 3; i++) expect(claimDailyQuest(s, i)).toBe(true);
    expect(claimDailyQuest(s, 0)).toBe(false);
    expect(s.gems).toBeGreaterThan(gems);
    expect(claimDailyBonus(s)).toBe(true);
    expect(claimDailyBonus(s)).toBe(false);
    expect(dailyPending(s)).toBe(0);
  });
});
