import { learnTalent, talentPointsFree } from '../talents';
import { offlineCap } from '../gemShop';
import { createGame } from '../state';

describe('talents du directeur', () => {
  it('les points viennent des diplômés et se dépensent un par niveau', () => {
    const g = createGame(1, 0);
    expect(learnTalent(g, 'gardien')).toBe(false);
    g.totals.graduated = 2;
    expect(talentPointsFree(g)).toBe(2);
    const cap = offlineCap(g);
    expect(learnTalent(g, 'gardien')).toBe(true);
    expect(offlineCap(g)).toBe(cap + 3600);
    expect(talentPointsFree(g)).toBe(1);
  });
});
