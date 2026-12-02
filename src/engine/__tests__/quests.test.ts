import { PROF_QUESTS } from '../../data/quests';
import { claimProfQuest, inspectionScore, profQuest, runInspection } from '../quests';
import { createGame } from '../state';

describe('quêtes des profs et inspection', () => {
  it('la quête du prof se récupère quand assez de cours sont faits', () => {
    const g = createGame(1, 0);
    expect(claimProfQuest(g, 'potions')).toBe(false);
    g.stations['course-potions'].stats.served = PROF_QUESTS[0].target;
    const gems = g.gems;
    expect(claimProfQuest(g, 'potions')).toBe(true);
    expect(g.gems).toBe(gems + PROF_QUESTS[0].gems);
    expect(profQuest(g, 'potions')?.index).toBe(1);
  });

  it('l’inspection note l’école et revient plus tard', () => {
    const g = createGame(1, 0);
    expect(['A', 'B', 'C', 'D']).toContain(inspectionScore(g).grade);
    g.time = 10_000;
    g.nextInspectionAt = 0;
    expect(runInspection(g)).not.toBeNull();
    expect(runInspection(g)).toBeNull();
  });
});
