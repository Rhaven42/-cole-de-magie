import { ACHIEVEMENT_GEMS, GOALS } from '../../data/goals';
import { achievementState, claimAchievement, claimGoal, currentGoal, bump } from '../goals';
import { createGame } from '../state';

describe('objectifs et succès', () => {
  it('un objectif se récupère une fois atteint, puis passe au suivant', () => {
    const g = createGame(1, 0);
    expect(currentGoal(g)?.index).toBe(0);
    expect(claimGoal(g)).toBe(false);
    g.totals.coursesPassed = GOALS[0].target;
    const coins = g.coins;
    expect(claimGoal(g)).toBe(true);
    expect(g.coins).toBe(coins + (GOALS[0].reward.coins ?? 0));
    expect(currentGoal(g)?.index).toBe(1);
  });

  it('les paliers de succès se récupèrent dans l’ordre', () => {
    const g = createGame(1, 0);
    bump(g, 'treeHarvests', 30);
    expect(achievementState(g, 'tree').reached).toBe(2);
    const gems = g.gems;
    expect(claimAchievement(g, 'tree')).toBe(true);
    expect(claimAchievement(g, 'tree')).toBe(true);
    expect(claimAchievement(g, 'tree')).toBe(false);
    expect(g.gems).toBe(gems + ACHIEVEMENT_GEMS[0] + ACHIEVEMENT_GEMS[1]);
  });
});

describe('tutoriel', () => {
  it('avance quand on récolte, améliore puis construit', () => {
    const { createGame, tutorialCollected, tutorialStepDone } = jest.requireActual('../index');
    const g = createGame(1);
    expect(g.tutorial).toBe(0);
    g.tutorial = 2;
    tutorialCollected(g);
    expect(g.tutorial).toBe(3);
    expect(tutorialStepDone(g, 3)).toBe(false);
    g.stations['course-potions'].level = 2;
    expect(tutorialStepDone(g, 3)).toBe(true);
    expect(tutorialStepDone(g, 4)).toBe(false);
  });
});
