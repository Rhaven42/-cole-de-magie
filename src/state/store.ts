import { GRADES } from '../data/progression';
import * as Haptics from 'expo-haptics';
import { play, type Sfx } from '../services/sound';
import { stationName } from '../ui/kit';
import { banner, burst, coinsToCounter } from '../services/fx';
import { create } from 'zustand';
import {
  applyPurchase,
  buyCourse,
  buyDorm,
  buyExam,
  upgradeProf,
  claimAd,
  claimGoal,
  claimDailyQuest,
  claimDailyBonus,
  setFavorite,
  finishBuildNow,
  advanceBuilds,
  refreshDailyQuests,
  unlockZone,
  upgradeSpecialty,
  upgradeClub,
  tutorialCollected,
  TUTORIAL_DONE,
  learnTalent,
  upgradeAnnex,
  claimProfQuest,
  type InspectionReport,
  catchSurprise,
  claimAchievement,
  harvestTree,
  buyGemItem,
  offlineCap,
  dismissAd,
  catchUp,
  createGame,
  elapsedSince,
  levelUp,
  addSeat,
  upgradeSeatMany,
  slowestSeat,
  seatTier,
  upgradeTrack,
  buyProp,
  setSortingBias,
  tick,
  collect,
  collectAll,
  hireManager,
  moveSeat,
  claimDaily,
  canClaimDaily,
  dayNumber,
  prestige,
  TICK_SECONDS,
  type GameEvent,
  type GameState,
  type OfflineSummary,
  type Purchase,
} from '../engine';
import type { CourseId } from '../data/courses';
import type { GemItemId } from '../data/gemShop';
import type { CareerId } from '../data/progression';
import type { TalentId } from '../data/talents';
import type { HouseId } from '../data/houses';
import { clearSave, loadDecor, loadSave, loadTuning, writeDecor, writeSave } from './persistence';
import { getDecorEdits, migrateDecorLayout, setDecorEdits } from '../data/decorEdits';
import { applyTuning } from '../data/tuning';
import { seatSpot } from '../ui/iso';
import { t } from '../i18n';
import { EVENTS } from '../data/events';
import { COURSE_PROPS } from '../data/roomProps';

export interface Floater {
  key: number;
  stationId: string;
  text: string;
  color: string;
  born: number;
}

export interface Toast {
  key: number;
  kind: 'sorted' | 'left' | 'cup' | 'graduated' | 'event' | 'relic';
  icon?: string;
  house?: HouseId;
  title: string;
  line?: number;
  born: number;
}

export interface EditorState {
  on: boolean;
  /** Objet sélectionné (« zone|clé » de DECOR_INDEX). */
  sel: string | null;
  /** Prochain toucher sur la carte : déplacer l'objet, ou poser un nouvel objet. */
  placing: null | { mode: 'move' } | { mode: 'add'; sprite: string };
  /** Un objet est en train d'être glissé au doigt. */
  dragging?: boolean;
}

interface Store {
  game: GameState;
  /** Incrémenté à chaque tick : les écrans s'y abonnent pour se redessiner. */
  rev: number;
  ready: boolean;
  speed: number;
  haptics: boolean;
  floaters: Floater[];
  toasts: Toast[];
  offline: OfflineSummary | null;
  /** Élève dont la fiche est ouverte. */
  student: number | null;
  selectStudent(id: number | null): void;
  /** Échantillons pour l'écran Rapport (toutes les 5 s, 1 min glissante). */
  history: { at: number; total: number; byStation: Record<string, number> }[];
  dailyOpen: boolean;
  /** Cadeau du jour disponible (calculé hors rendu). */
  dailyAvailable: boolean;
  setDailyOpen(v: boolean): void;
  questsOpen: boolean;
  setQuestsOpen(v: boolean): void;
  claimDailyQuest(i: number): boolean;
  claimDailyBonus(): boolean;
  setFavorite(id: number | null): boolean;
  finishBuild(id: string): boolean;
  collect(id: string): number;
  collectAll(): number;
  hireManager(id: string): boolean;
  moveSeat(id: string, seat: number, x: number, y: number): boolean;
  claimDaily(): boolean;
  prestige(): boolean;
  /** Lieu dont la fiche est ouverte. */
  selected: string | null;
  select(id: string | null): void;
  init(): Promise<void>;
  step(): void;
  save(): Promise<void>;
  resumeFromBackground(): void;
  dismissOffline(): void;
  setSpeed(n: number): void;
  setHaptics(v: boolean): void;
  reset(): Promise<void>;
  // achats
  buy(p: Purchase): boolean;
  levelUp(id: string): boolean;
  addSeat(id: string): boolean;
  upgradeSeat(id: string, seat: number, n?: number): boolean;
  upgradeTrack(id: string, track: string): boolean;
  buyProp(id: string, prop: string): boolean;
  buyCourse(id: CourseId): boolean;
  buyDorm(): boolean;
  buyExam(): boolean;
  upgradeProf(id: CourseId): boolean;
  upgradeSpeed(id: string): boolean;
  claimAd(): boolean;
  claimGoal(): boolean;
  setTutorial(step: number): void;
  /** Diplômé·es qui quittent l'école dans leur tenue de métier (visuel). */
  parade: { key: number; career: CareerId; variant: number; born: number }[];
  /** Cérémonie de fin de saison de la Coupe à afficher. */
  cupCeremony: { house: HouseId; coins: number; points: Record<HouseId, number> } | null;
  setCupCeremony(c: Store['cupCeremony']): void;
  learnTalent(id: TalentId): boolean;
  upgradeAnnex(id: string): boolean;
  /** Fiche d'annexe ouverte. */
  annexOpen: string | null;
  openAnnex(id: string | null): void;
  claimProfQuest(id: CourseId): boolean;
  /** Dernier rapport d'inspection à afficher. */
  inspection: InspectionReport | null;
  setInspection(r: InspectionReport | null): void;
  catchSurprise(): boolean;
  claimAchievement(id: string): boolean;
  dismissAd(): void;
  /** Arbre enchanté : cueillir le fruit (avec la pub : +Diamant). */
  harvestTree(withAd: boolean): boolean;
  buyGemItem(id: GemItemId): boolean;
  /** Fenêtres ouvertes : arbre, boutique de Diamants, administration. */
  panel: 'tree' | 'gems' | 'admin' | 'zones' | null;
  /** Heure réelle (ms) du dernier tick, pour les minuteurs en temps réel. */
  clock: number;
  openPanel(p: 'tree' | 'gems' | 'admin' | 'zones' | null): void;
  unlockZone(zone: number): boolean;
  upgradeSpecialty(zone: number): boolean;
  upgradeClub(id: string): boolean;
  /** Ré-applique les réglages administrateur et redessine. */
  refresh(): void;
  /** Éditeur de décor (administration). */
  editor: EditorState;
  setEditor(patch: Partial<EditorState>): void;
  /** Version du décor : incrémentée à chaque modification (redessine la carte). */
  decorRev: number;
  /** À appeler après une modification du décor : redessine et enregistre. */
  decorChanged(): void;
  setBias(h: HouseId | null): boolean;
}

let keySeq = 1;
/** Dernière annonce par type : le Chaporacle et les départs ne s'affichent pas à chaque fois. */
const lastToast: Record<string, number> = {};
const TOAST_GAP_MS = { sorted: 120_000, left: 300_000, graduated: 30_000 } as const;
function throttled(kind: keyof typeof TOAST_GAP_MS, now: number): boolean {
  if (now - (lastToast[kind] ?? -Infinity) < TOAST_GAP_MS[kind]) return true;
  lastToast[kind] = now;
  return false;
}
/** Indique si l'absence a dépassé le plafond hors-ligne (avant de remettre l'horloge). */
function markCap(summary: OfflineSummary, g: GameState) {
  const cap = offlineCap(g);
  summary.cap = cap;
  summary.capped = (Date.now() - g.lastSavedAt) / 1000 > cap;
}

const FLOATER_MS = 1200;
const TOAST_MS = 3500;

export const useGame = create<Store>((set, get) => {
  const purchased = (ok: boolean, sfx: Sfx = 'buy') => {
    play(ok ? sfx : 'nope');
    if (ok) {
      if (sfx === 'levelUp') {
        burst('level');
        banner('Niveau supérieur !');
      } else if (sfx === 'chest' || sfx === 'sparkle') burst('reward');
      else if (sfx === 'buy') burst('buy');
      if (get().haptics)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      set((s) => ({ rev: s.rev + 1 }));
    } else if (get().haptics) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
    return ok;
  };

  const handleEvents = (events: GameEvent[]) => {
    if (!events.length) return;
    const now = Date.now();
    const floaters = get().floaters.filter((f) => now - f.born < FLOATER_MS);
    let toasts = get().toasts.filter((t) => now - t.born < TOAST_MS);
    for (const e of events) {
      if (e.type === 'coins') {
        // « Coffre plein » : au plus une fois toutes les 5 s par salle.
        // Moins de textes à l'écran : un gain par salle toutes les 2 s, « coffre plein » toutes les 30 s.
        if (
          floaters.some(
            (f) =>
              f.stationId === e.stationId &&
              (e.amount <= 0
                ? f.text.startsWith('📦') && now - f.born < 30_000
                : now - f.born < 2000),
          )
        )
          continue;
        floaters.push({
          key: keySeq++,
          stationId: e.stationId,
          text: e.amount > 0 ? `+${e.amount} 💰` : '📦 Coffre plein !',
          color: e.amount > 0 ? '#FFD86B' : '#FFB3A7',
          born: now,
        });
      } else if (e.type === 'fail') {
        continue;
      } else if (e.type === 'sorted') {
        if (throttled('sorted', now)) continue;
        toasts.push({
          key: keySeq++,
          kind: 'sorted',
          house: e.house,
          title: e.name,
          line: e.line,
          born: now,
        });
      } else if (e.type === 'left') {
        // Départ normal (scolarité terminée) : pas d'annonce ; attente trop longue : de temps en temps.
        if (e.reason === 'done' || throttled('left', now)) continue;
        if (toasts.length) continue;
        toasts.push({
          key: keySeq++,
          kind: 'left',
          title: e.name,
          born: now,
        });
      } else if (e.type === 'inspection') {
        set({ inspection: e.report });
      } else if (e.type === 'star') {
        play('sparkle');
        toasts.push({
          key: keySeq++,
          kind: 'event',
          icon: '🌟',
          title: `Un élève doué arrive : ${e.name} ! (gains ×3)`,
          born: now,
        });
      } else if (e.type === 'cupWon') {
        play('chest');
        if (e.points) set({ cupCeremony: { house: e.house, coins: e.coins, points: e.points } });
      } else if (e.type === 'yearUp') {
        // Passage d'année : plus d'annonce (trop fréquent).
        continue;
      } else if (e.type === 'graduated') {
        play('graduate');
        if (e.favorite) {
          burst('tier', { x: globalThis.innerWidth / 2, y: globalThis.innerHeight / 2 });
          banner(`⭐ ${e.name} est diplômé·e !`, {
            x: globalThis.innerWidth / 2,
            y: globalThis.innerHeight / 2,
          });
          toasts.push({
            key: keySeq++,
            kind: 'event',
            icon: '⭐',
            title: `Ton élève préféré·e ${e.name} est diplômé·e ! Récompense doublée : +${e.coins} 💰`,
            born: now,
          });
        }
        set((s) => ({
          parade: [
            ...s.parade.filter((p) => now - p.born < 60_000).slice(-5),
            { key: keySeq++, career: e.career, variant: e.variant ?? 0, born: now },
          ],
        }));
        if (throttled('graduated', now)) continue;
        toasts.push({
          key: keySeq++,
          kind: 'graduated',
          house: e.house ?? undefined,
          icon: '🎓',
          title: t('event.graduated', {
            name: e.name,
            career: `${t(`career.${e.career}`)} (${GRADES.find((g) => g.id === e.grade)?.label ?? ''})`,
            coins: e.coins,
          }),
          born: now,
        });
      } else if (e.type === 'event') {
        if (e.id === 'broomFall' && e.stationId) {
          floaters.push({
            key: keySeq++,
            stationId: e.stationId,
            text: '🤕 Aïe !',
            color: '#FFB3A7',
            born: now,
          });
        } else {
          toasts.push({
            key: keySeq++,
            kind: 'event',
            icon: EVENTS[e.id].icon,
            title: t(`event.${e.id}`, { v: e.value ?? '' }),
            born: now,
          });
        }
      } else if (e.type === 'built') {
        play('levelUp');
        const st = get().game.stations[e.stationId];
        toasts.push({
          key: keySeq++,
          kind: 'event',
          icon: '🏗️',
          title: `Construction terminée : ${st ? stationName(st) : 'nouvelle salle'} ouvre ses portes !`,
          born: now,
        });
        floaters.push({
          key: keySeq++,
          stationId: e.stationId,
          text: '🎉 Ouverte !',
          color: '#8BE08F',
          born: now,
        });
      } else if (e.type === 'relic') {
        play('sparkle');
        toasts.push({
          key: keySeq++,
          kind: 'relic',
          icon: '🏺',
          title: t('event.relic', { name: t(`relic.${e.id}`) }),
          born: now,
        });
      }
    }
    toasts = toasts.slice(-2);
    set({ floaters: floaters.slice(-40), toasts });
  };

  return {
    game: createGame(Date.now() & 0x7fffffff, Date.now()),
    rev: 0,
    ready: false,
    speed: 1,
    haptics: true,
    floaters: [],
    toasts: [],
    offline: null,
    student: null,
    selectStudent: (id) => set({ student: id }),
    history: [],
    dailyOpen: false,
    dailyAvailable: false,
    setDailyOpen: (v) => set({ dailyOpen: v }),
    questsOpen: false,
    setQuestsOpen: (v) => {
      refreshDailyQuests(get().game, Date.now());
      set((s) => ({ questsOpen: v, rev: s.rev + 1 }));
    },
    claimDailyQuest: (i) => purchased(claimDailyQuest(get().game, i), 'chest'),
    claimDailyBonus: () => purchased(claimDailyBonus(get().game), 'chest'),
    finishBuild: (id) => {
      const events: GameEvent[] = [];
      const ok = finishBuildNow(get().game, id, events);
      handleEvents(events);
      return purchased(ok, 'levelUp');
    },
    setFavorite: (id) => {
      const ok = setFavorite(get().game, id);
      if (ok && id !== null) {
        play('sparkle');
        burst('reward');
      }
      if (ok) set((s) => ({ rev: s.rev + 1 }));
      return ok;
    },
    collect: (id) => {
      const n = collect(get().game, id);
      if (n > 0) {
        tutorialCollected(get().game);
        play('coin');
        coinsToCounter(t('currency.coins'), Math.min(8, 3 + Math.floor(Math.log10(n + 1))));
        if (get().haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        set((s) => ({
          floaters: [
            ...s.floaters,
            { key: keySeq++, stationId: id, text: `+${n} 💰`, color: '#FFD86B', born: Date.now() },
          ],
          rev: s.rev + 1,
        }));
      }
      return n;
    },
    collectAll: () => {
      const n = collectAll(get().game);
      if (n > 0) tutorialCollected(get().game);
      if (n > 0) play('coin');
      if (n > 0) coinsToCounter(t('currency.coins'), 10);
      if (n > 0) set((s) => ({ rev: s.rev + 1 }));
      return n;
    },
    hireManager: (id) => purchased(hireManager(get().game, id)),
    moveSeat: (id, seat, x, y) => {
      const st = get().game.stations[id];
      if (!st) return false;
      return purchased(moveSeat(get().game, id, seat, x, y, (i) => seatSpot(st.kind, i)));
    },
    claimDaily: () => {
      const events: GameEvent[] = [];
      const ok = claimDaily(get().game, dayNumber(Date.now()), events);
      handleEvents(events);
      set({ dailyAvailable: false });
      return purchased(ok, 'chest');
    },
    prestige: () => {
      const next = prestige(get().game, Date.now() & 0x7fffffff, Date.now());
      if (!next) return false;
      set({ game: next, floaters: [], toasts: [], history: [], selected: null, student: null });
      writeSave(next);
      return purchased(true);
    },
    selected: null,
    select: (id) => set({ selected: id }),

    async init() {
      // Réglages de l'administration, avant de charger la partie.
      applyTuning(await loadTuning());
      setDecorEdits(migrateDecorLayout(await loadDecor()));
      const saved = await loadSave();
      if (saved) {
        const seconds = elapsedSince(saved, Date.now());
        const real = Math.max(0, (Date.now() - saved.lastSavedAt) / 1000);
        const summary = seconds > 0 ? catchUp(saved, seconds) : null;
        // Les chantiers comptent le temps réel, même au-delà du rattrapage simulé.
        advanceBuilds(saved, real - seconds);
        if (summary) markCap(summary, saved);
        saved.lastSavedAt = Date.now();
        set({
          game: saved,
          ready: true,
          offline: summary && seconds > 30 ? summary : null,
          rev: get().rev + 1,
        });
      } else {
        set({ ready: true });
      }
      const g = get().game;
      refreshDailyQuests(g, Date.now());
      // Pendant le tutoriel, le cadeau attend (l'icône 🎁 reste visible).
      if (canClaimDaily(g, dayNumber(Date.now())))
        set({ dailyOpen: (g.tutorial ?? TUTORIAL_DONE) >= TUTORIAL_DONE, dailyAvailable: true });
    },

    step() {
      const { game, speed } = get();
      const all: GameEvent[] = [];
      for (let i = 0; i < speed; i++) all.push(...tick(game, TICK_SECONDS));
      handleEvents(all);
      // Purge des textes flottants et annonces expirés
      const now = Date.now();
      const { floaters, toasts, history } = get();
      // Échantillon pour le rapport (toutes les 5 s, 1 min glissante)
      if (!history.length || now - history[history.length - 1].at >= 5000) {
        const byStation: Record<string, number> = {};
        for (const st of Object.values(game.stations)) byStation[st.id] = st.stats.earned;
        const total =
          game.totals.coinsEarned +
          Object.values(game.stations).reduce((a, st) => a + st.pending, 0);
        set({
          history: [...history, { at: now, total, byStation }].slice(-13),
          dailyAvailable: canClaimDaily(game, dayNumber(now)),
        });
        refreshDailyQuests(game, now);
      }
      const f = floaters.filter((x) => now - x.born < FLOATER_MS);
      const tt = toasts.filter((x) => now - x.born < TOAST_MS);
      set((s) => ({
        rev: s.rev + 1,
        clock: now,
        ...(f.length !== floaters.length ? { floaters: f } : {}),
        ...(tt.length !== toasts.length ? { toasts: tt } : {}),
      }));
    },

    async save() {
      await writeSave(get().game);
    },

    resumeFromBackground() {
      const { game } = get();
      const seconds = elapsedSince(game, Date.now());
      if (seconds <= 30) return;
      const real = Math.max(0, (Date.now() - game.lastSavedAt) / 1000);
      const summary = catchUp(game, seconds);
      advanceBuilds(game, real - seconds);
      markCap(summary, game);
      game.lastSavedAt = Date.now();
      set({ offline: summary, rev: get().rev + 1 });
    },

    dismissOffline: () => set({ offline: null }),
    setSpeed: (n) => set({ speed: n }),
    setHaptics: (v) => set({ haptics: v }),

    async reset() {
      await clearSave();
      set({
        game: createGame(Date.now() & 0x7fffffff, Date.now()),
        floaters: [],
        toasts: [],
        offline: null,
        rev: get().rev + 1,
      });
    },

    buy: (p) => purchased(applyPurchase(get().game, p)),
    levelUp: (id) => purchased(levelUp(get().game, id), 'levelUp'),
    addSeat: (id) => purchased(addSeat(get().game, id)),
    upgradeSeat: (id, seat, n = 1) => {
      const st = get().game.stations[id];
      const before = st ? seatTier(st.seats[seat]?.level ?? 1) : 0;
      const ok = purchased(upgradeSeatMany(get().game, id, seat, n) > 0);
      if (ok && st && seatTier(st.seats[seat].level) > before) {
        play('tier');
        burst('tier');
        banner('Poste évolué ! ⚡');
        set((s) => ({
          floaters: [
            ...s.floaters,
            {
              key: keySeq++,
              stationId: id,
              text: '✨ Évolution !',
              color: '#E9C8FF',
              born: Date.now(),
            },
          ],
        }));
      }
      return ok;
    },
    upgradeTrack: (id, tr) => purchased(upgradeTrack(get().game, id, tr)),
    buyProp: (id, pr) => {
      const ok = purchased(buyProp(get().game, id, pr));
      const cid = get().game.stations[id]?.courseId;
      const def = cid ? COURSE_PROPS[cid]?.find((x) => x.id === pr) : undefined;
      if (ok && def)
        set((s) => ({
          floaters: [
            ...s.floaters,
            {
              key: keySeq++,
              stationId: id,
              text: `✨ ${def.name} installé !`,
              color: '#E9C8FF',
              born: Date.now(),
            },
          ],
        }));
      return ok;
    },
    buyCourse: (id) => purchased(buyCourse(get().game, id)),
    buyDorm: () => purchased(buyDorm(get().game)),
    buyExam: () => purchased(buyExam(get().game)),
    upgradeProf: (id) => purchased(upgradeProf(get().game, id)),
    upgradeSpeed: (id) => {
      const st = get().game.stations[id];
      if (!st || !st.seats.length) return purchased(false);
      // Même chemin que les postes (palier, effets) : la place la plus lente.
      return get().upgradeSeat(id, slowestSeat(st), 1);
    },
    claimAd: () => purchased(claimAd(get().game), 'chest'),
    claimGoal: () => purchased(claimGoal(get().game), 'chest'),
    setTutorial: (step) => {
      const g = get().game;
      g.tutorial = step;
      // Tutoriel fini : on montre le cadeau du jour s'il attend.
      const gift = step >= TUTORIAL_DONE && canClaimDaily(g, dayNumber(Date.now()));
      set((s) => ({ rev: s.rev + 1, ...(gift ? { dailyOpen: true } : {}) }));
    },
    parade: [],
    cupCeremony: null,
    setCupCeremony: (c) => set({ cupCeremony: c }),
    learnTalent: (id) => purchased(learnTalent(get().game, id)),
    upgradeAnnex: (id) => purchased(upgradeAnnex(get().game, id)),
    annexOpen: null,
    openAnnex: (id) => set({ annexOpen: id }),
    claimProfQuest: (id) => purchased(claimProfQuest(get().game, id), 'chest'),
    inspection: null,
    setInspection: (r) => set({ inspection: r }),
    catchSurprise: () => {
      const g = get().game;
      const id = g.surprise?.stationId;
      const n = catchSurprise(g);
      if (n > 0 && id)
        set((s) => ({
          floaters: [
            ...s.floaters,
            {
              key: keySeq++,
              stationId: id,
              text: `⚡ Bien joué ! +${n} 💰`,
              color: '#FFE36B',
              born: Date.now(),
            },
          ],
        }));
      return purchased(n > 0, 'pop');
    },
    claimAchievement: (id) => purchased(claimAchievement(get().game, id), 'chest'),
    harvestTree: (withAd) => purchased(harvestTree(get().game, Date.now(), withAd), 'sparkle'),
    buyGemItem: (id) => purchased(buyGemItem(get().game, id), 'chest'),
    panel: null,
    clock: Date.now(),
    openPanel: (p) => set({ panel: p }),
    unlockZone: (z) => purchased(unlockZone(get().game, z)),
    upgradeSpecialty: (z) => purchased(upgradeSpecialty(get().game, z)),
    upgradeClub: (id) => purchased(upgradeClub(get().game, id)),
    refresh: () => set((s) => ({ rev: s.rev + 1 })),
    editor: { on: false, sel: null, placing: null },
    setEditor: (patch) => set((s) => ({ editor: { ...s.editor, ...patch } })),
    decorRev: 0,
    decorChanged: () => {
      writeDecor(getDecorEdits());
      set((s) => ({ decorRev: s.decorRev + 1 }));
    },
    dismissAd: () => {
      dismissAd(get().game);
      set((s) => ({ rev: s.rev + 1 }));
    },
    setBias: (h) => purchased(setSortingBias(get().game, h)),
  };
});

/** Abonnement au rythme de la simulation (re-rendu à chaque tick). */
export function useTick(): number {
  return useGame((s) => s.rev);
}
