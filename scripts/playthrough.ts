/**
 * Partie complète jouée par un « joueur raisonnable » (bot), en accéléré.
 * Usage : npx tsx scripts/playthrough.ts [heures=60] [graine=1]
 *
 * Le bot récolte, récupère objectifs / succès / quêtes, attrape les bulles, cueille l'arbre,
 * apprend ses talents, puis achète : nouvelles salles, examen, zones (en économisant si
 * l'achat est proche), et sinon la meilleure amélioration disponible.
 * Il note l'heure de chaque étape et les « creux » (longues périodes sans rien d'important).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ANNEXES } from '../src/data/annexes';
import { COURSE_IDS, COURSES } from '../src/data/courses';
import { ACHIEVEMENTS } from '../src/data/goals';
import { COURSE_PROPS } from '../src/data/roomProps';
import { TALENTS } from '../src/data/talents';
import { CLUBS, ZONES } from '../src/data/zones';
import {
  annexCost,
  applyPurchase,
  buyCourse,
  buyExam,
  buyProp,
  canPrestige,
  catchSurprise,
  claimAchievement,
  claimGoal,
  claimProfQuest,
  clubCost,
  collectAll,
  courseCost,
  createGame,
  examCost,
  globalTarget,
  harvestTree,
  incomePerMinute,
  learnTalent,
  prestige,
  profUpgradeCost,
  propCost,
  specialtyCost,
  tick,
  unlockZone,
  upgradeAnnex,
  upgradeClub,
  upgradeProf,
  upgradeSpecialty,
  zoneRequirements,
  zoneUnlocked,
  shopsIncomePerSec,
  donationsPerMin,
  metaMult,
  careerCoinMult,
  courseReward,
  populationCap,
  arrivalInterval,
  addSeat,
  addSeatCost,
  buyDorm,
  dormCost,
  type GameState,
} from '../src/engine';

const hours = Number(process.argv[2] ?? 60);
const seed = Number(process.argv[3] ?? 1);
const doPrestige = process.argv.includes('--prestige');
const outDir = join(__dirname, '..', 'balance-out');
mkdirSync(outDir, { recursive: true });

let g: GameState = createGame(seed, 0);
const t0 = Date.UTC(2026, 0, 1);
const steps: { t: number; what: string }[] = [];
const hourly: string[] = [
  'heure,gainsReelsParMin,boutiquesParMin,donsParMin,metaMult,metiersPotions,eclats,eleves,diplomes,salles,zones',
];
let lastEarned = 0;
const mark = (sec: number, what: string) => steps.push({ t: sec, what });
const fmt = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h${String(m).padStart(2, '0')}`;
};

/** Gros achats « structurants » : le bot économise pour eux s'ils sont à portée. */
function bigTarget(): { cost: number; buy: () => boolean; what: string } | null {
  const course = COURSE_IDS.map((id) => ({ id, c: courseCost(g, id) }))
    .filter((x) => x.c !== null)
    .sort((a, b) => a.c! - b.c!)[0];
  const opts: { cost: number; buy: () => boolean; what: string }[] = [];
  if (course)
    opts.push({
      cost: course.c!,
      buy: () => buyCourse(g, course.id),
      what: `salle ${COURSES[course.id].id}`,
    });
  const ex = examCost(g);
  if (ex !== null) opts.push({ cost: ex, buy: () => buyExam(g), what: 'Salle des Examens' });
  for (const z of ZONES) {
    if (zoneUnlocked(g, z.id) || !zoneUnlocked(g, z.id - 1)) continue;
    const r = zoneRequirements(g, z.id);
    if (r.built >= r.total && r.grads >= r.needGrads)
      opts.push({ cost: r.price, buy: () => unlockZone(g, z.id), what: `zone ${z.id}` });
  }
  return opts.sort((a, b) => a.cost - b.cost)[0] ?? null;
}

/** Meilleure petite amélioration : la moins chère parmi conseiller, profs, objets, annexes… */
function smallBuys(): { cost: number; buy: () => boolean }[] {
  const out: { cost: number; buy: () => boolean }[] = [];
  const t = globalTarget(g);
  if (t) out.push({ cost: t.cost, buy: () => applyPurchase(g, t) });
  for (const id of COURSE_IDS) {
    const st = g.stations[`course-${id}`];
    if (!st) continue;
    const pc = profUpgradeCost(g, id);
    if (pc !== null) out.push({ cost: pc, buy: () => upgradeProf(g, id) });
    for (const p of COURSE_PROPS[id] ?? []) {
      const c = propCost(st, p.id);
      if (c !== null) out.push({ cost: c, buy: () => buyProp(g, st.id, p.id) });
    }
  }
  // École pleine : nouveaux dortoirs et lits.
  if (Object.keys(g.students).length >= populationCap(g) - 3) {
    const d = dormCost(g);
    if (d !== null) out.push({ cost: d, buy: () => buyDorm(g) });
    for (const st of Object.values(g.stations).filter((x) => x.kind === 'dorm')) {
      const c = addSeatCost(st);
      if (c !== null) out.push({ cost: c, buy: () => addSeat(g, st.id) });
    }
  }
  for (const a of ANNEXES) {
    const c = annexCost(g, a.id);
    if (c !== null) out.push({ cost: c, buy: () => upgradeAnnex(g, a.id) });
  }
  for (const z of ZONES) {
    const c = specialtyCost(g, z.id);
    if (c !== null) out.push({ cost: c, buy: () => upgradeSpecialty(g, z.id) });
  }
  for (const cl of CLUBS) {
    const c = clubCost(g, cl.id);
    if (c !== null) out.push({ cost: c, buy: () => upgradeClub(g, cl.id) });
  }
  return out.sort((a, b) => a.cost - b.cost);
}

const seen = new Set<string>();
const once = (sec: number, key: string, what = key) => {
  if (seen.has(key)) return;
  seen.add(key);
  mark(sec, what);
};
let lastBig = 0;
const earnLog: number[] = [];
let longestGap = { from: 0, to: 0 };
const total = hours * 3600;

for (let sec = 0; sec < total; sec++) {
  tick(g, 0.5);
  tick(g, 0.5);
  if (sec % 5 !== 0) continue; // le bot agit toutes les 5 s
  const now = t0 + sec * 1000;
  collectAll(g);
  catchSurprise(g);
  harvestTree(g, now, false);
  while (claimGoal(g));
  for (const a of ACHIEVEMENTS) while (claimAchievement(g, a.id));
  for (const id of COURSE_IDS) claimProfQuest(g, id);
  for (const tl of TALENTS) while (learnTalent(g, tl.id));

  // Gros achat d'abord ; on économise s'il coûte moins de 30 min de gains réels.
  earnLog.push(g.totals.coinsEarned);
  if (earnLog.length > 60) earnLog.shift(); // 60 × 5 s = 5 min
  const income = Math.max(
    1,
    ((earnLog[earnLog.length - 1] - earnLog[0]) / Math.max(1, (earnLog.length - 1) * 5)) * 60,
  );
  for (let n = 0; n < 20; n++) {
    const big = bigTarget();
    if (big && g.coins >= big.cost) {
      if (big.buy()) {
        once(sec, big.what);
        if (sec - lastBig > longestGap.to - longestGap.from)
          longestGap = { from: lastBig, to: sec };
        lastBig = sec;
        continue;
      }
    }
    const saving = big && big.cost <= income * 30;
    // En épargne : seuls les petits achats (< 2 % du gros) passent.
    const small = smallBuys().find(
      (x) => x.cost <= g.coins && (!saving || x.cost <= big!.cost * 0.02),
    );
    if (!small) break;
    if (!small.buy()) break;
  }

  if (g.totals.graduated >= 1) once(sec, 'grad1', '1er diplômé');
  for (const n of [20, 60, 100])
    if (g.totals.graduated >= n) once(sec, `grad${n}`, `${n} diplômés`);
  if (doPrestige && canPrestige(g)) {
    once(sec, 'prestige', `prestige (${g.totals.graduated} diplômés)`);
    const ng = prestige(g, seed + 1, now);
    if (ng) {
      g = ng;
    }
  }
  if ((sec + 1) % 3600 < 5 || sec % 3600 === 0) {
    const h = Math.round(sec / 3600);
    if (!hourly.some((r) => r.startsWith(`${h},`)))
      hourly.push(
        [
          h,
          Math.round((g.totals.coinsEarned - lastEarned) / 60),
          Math.round(shopsIncomePerSec(g) * 60),
          Math.round(donationsPerMin(g)),
          metaMult(g).toFixed(2),
          careerCoinMult(g, 'potions').toFixed(2),
          Math.round(g.coins),
          Object.keys(g.students).length,
          g.totals.graduated,
          Object.values(g.stations).filter((s) => s.kind === 'course').length,
          (g.zones?.unlocked ?? []).join('+') || '1',
        ].join(','),
      );
    if (process.argv.includes('--late') && [20, 40, 60].includes(h)) {
      const dorms = Object.values(g.stations).filter((x) => x.kind === 'dorm');
      console.log(
        `h${h} dortoirs=${dorms.length} lits=${dorms.reduce((a, d) => a + d.seats.length, 0)} cap=${populationCap(g)} eleves=${Object.keys(g.students).length} arrivées/min=${(60 / arrivalInterval(g)).toFixed(1)} files=${Object.values(
          g.stations,
        )
          .map((x) => x.id.replace('course-', '') + ':' + x.queue.length)
          .join(' ')}`,
      );
    }
    if (process.argv.includes('--rooms') && [2, 3].includes(h)) {
      for (const st of Object.values(g.stations).filter((x) => x.kind === 'course')) {
        const avg = st.seats.reduce((a, x) => a + x.level, 0) / Math.max(1, st.seats.length);
        console.log(
          `h${h} ${st.courseId} niv${st.level} places${st.seats.length} placeNiv${avg.toFixed(0)} prof${g.profLevels?.[st.courseId!] ?? 1} gainEleve=${courseReward(st, { house: null, mood: 100 }, g, 0)} servis=${st.stats.served} gagné=${Math.round(st.stats.earned)}`,
        );
      }
      console.log(
        `h${h} boost=${(g.boostUntil ?? 0) > g.time} eleves=${Object.keys(g.students).length} cap=${populationCap(g)} rep=${g.reputation.toFixed(0)}`,
      );
    }
    lastEarned = g.totals.coinsEarned;
  }
}

const big = bigTarget();
console.log(`\n=== Partie simulée : ${hours} h (graine ${seed}) ===`);
for (const s of steps) console.log(`${fmt(s.t).padStart(7)}  ${s.what}`);
console.log(
  `\nPlus long creux entre deux gros achats : ${fmt(longestGap.to - longestGap.from)} (de ${fmt(longestGap.from)} à ${fmt(longestGap.to)})`,
);
if (big)
  console.log(
    `Prochain gros achat non atteint : ${big.what} (${big.cost.toExponential(2)} Éclats, revenus ${Math.round(incomePerMinute(g))}/min → ~${fmt((big.cost / Math.max(1, incomePerMinute(g))) * 60)})`,
  );
console.log(
  '\n' +
    hourly
      .filter(
        (_, i) =>
          i === 0 ||
          [1, 2, 3, 4, 5, 6, 8, 10, 12, 18, 24, 36, 48, 60, 80, 100].includes(
            Number(hourly[i].split(',')[0]),
          ),
      )
      .join('\n'),
);
writeFileSync(
  join(outDir, 'playthrough-steps.txt'),
  steps.map((s) => `${fmt(s.t)}\t${s.what}`).join('\n'),
);
writeFileSync(join(outDir, 'playthrough-hourly.csv'), hourly.join('\n'));
