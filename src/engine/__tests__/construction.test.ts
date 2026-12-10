import { buyCourse, buyDorm, buyExam } from '../actions';
import {
  advanceBuilds,
  buildRemaining,
  buildSeconds,
  finishBuildCost,
  nextPriceDrop,
  finishBuildNow,
  isBuilding,
} from '../construction';
import { chooseCourse } from '../tick';
import type { GameEvent } from '../types';
import { addStudent, quietGame, run } from './helpers';

describe('chantiers des nouvelles salles', () => {
  it('durées croissantes : secondes, puis minutes, puis heures', () => {
    const b = buildSeconds({ kind: 'course', courseId: 'botany' });
    const late = buildSeconds({ kind: 'course', courseId: 'pyromancy' });
    expect(b).toBeLessThanOrEqual(10);
    expect(late).toBeGreaterThanOrEqual(3600);
  });

  it('une salle en chantier n’accueille personne, puis ouvre', () => {
    const g = quietGame();
    g.coins = 1e9;
    expect(buyCourse(g, 'history')).toBe(true);
    const st = g.stations['course-history'];
    expect(isBuilding(g, st)).toBe(true);
    const s = addStudent(g, { passedBy: { potions: 3 } });
    for (let i = 0; i < 20; i++) expect(chooseCourse(g, s)?.id).not.toBe(st.id);
    const events = run(g, buildRemaining(g, st) + 1);
    expect(isBuilding(g, st)).toBe(false);
    expect(events.some((e) => e.type === 'built' && e.stationId === st.id)).toBe(true);
  });

  it('prix en 💎 par paliers selon le temps restant', () => {
    expect(finishBuildCost(0)).toBe(0);
    expect(finishBuildCost(5)).toBe(1);
    expect(finishBuildCost(5 * 60)).toBe(1);
    expect(finishBuildCost(10 * 60)).toBe(5);
    expect(finishBuildCost(15 * 60)).toBe(5);
    expect(finishBuildCost(25 * 60)).toBe(15);
    expect(finishBuildCost(45 * 60)).toBe(50);
    expect(finishBuildCost(8 * 3600)).toBe(280);
    expect(finishBuildCost(20 * 3600)).toBe(280);
    expect(nextPriceDrop(25 * 60)).toBe(10 * 60);
    expect(nextPriceDrop(60)).toBe(0);
  });

  it('finir tout de suite avec des 💎', () => {
    const g = quietGame();
    g.coins = 1e9;
    buyExam(g);
    const cost = finishBuildCost(buildRemaining(g, g.stations.exam));
    g.gems = cost - 1;
    const ev: GameEvent[] = [];
    expect(finishBuildNow(g, 'exam', ev)).toBe(false);
    g.gems = cost;
    expect(finishBuildNow(g, 'exam', ev)).toBe(true);
    expect(g.gems).toBe(0);
    expect(isBuilding(g, g.stations.exam)).toBe(false);
  });

  it('les chantiers avancent aussi pendant une longue absence', () => {
    const g = quietGame();
    g.coins = 1e9;
    buyDorm(g);
    const st = Object.values(g.stations).find((x) => x.buildEnd !== undefined)!;
    advanceBuilds(g, 1e6);
    expect(isBuilding(g, st)).toBe(false);
  });
});
